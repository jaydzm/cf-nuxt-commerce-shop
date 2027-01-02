<!--app/pages/product/[id].vue-->
<script setup>
const { isOpenImageSliderModal } = useComponents();

// 派生图（thumb/detail）缺失时回退原图，避免破图
function imgFallback(ev, fallback) {
  const el = ev.currentTarget;
  if (fallback && el.getAttribute('src') !== fallback) el.src = fallback;
}

const route = useRoute();
const id = computed(() => route.params.id);

// 主产品在服务端直出（SSR），保证搜索引擎爬虫可直接抓到标题/描述/正文；相关列表仍客户端加载
const event = useRequestEvent();
const { data: mainData, error: mainError } = await useAsyncData(
  `product-${id.value}`,
  () => $fetch('/api/product', { query: { id: id.value } })
);
if (mainError.value?.statusCode === 404) setResponseStatus(event, 404);
const productResult = ref(mainData.value?.product || {});

// 相关产品：放弃分类，按发布顺序环形无限加载（更早 → 最早 → 回到最新）
// 数据随主产品接口一次返回，不再二次拉取，与主产品同时加载
const allProducts = ref([]);
const relatedList = ref([]);
const relatedCursor = ref(0);
const relatedTail = ref(null);
const relatedLoading = ref(false);
const RELATED_BATCH = 6;

function pushRelatedBatch() {
  const total = allProducts.value.length;
  if (!total) return;
  const selfId = Number(id.value);
  const out = [];
  let guard = 0;
  while (out.length < RELATED_BATCH && guard < total) {
    const p = allProducts.value[relatedCursor.value];
    relatedCursor.value = (relatedCursor.value + 1) % total;
    guard++;
    if (p && p.databaseId !== selfId) out.push(p);
  }
  relatedList.value.push(...out);
}

function initRelated(nodes) {
  allProducts.value = nodes || [];
  relatedList.value = [];
  const total = allProducts.value.length;
  const selfId = Number(id.value);
  const idx = allProducts.value.findIndex(p => p.databaseId === selfId);
  relatedCursor.value = idx >= 0 ? (idx + 1) % total : 0;
  pushRelatedBatch();
}

async function loadMain() {
  const data = await $fetch('/api/product', { query: { id: id.value } });
  productResult.value = data.product;
}

// 相关列表：在 setup 阶段就发起（与主产品 payload 并行），不再等组件挂载后才请求。
// 之前放在 onMounted 里，必须等主产品数据回来、渲染完成后才发 all=1，硬生生多等一整轮 RTT。
// 同时用 useState 在会话内共享这份全量列表：从商品 A 切到商品 B 不再重复请求（0 往返）。
const relatedCache = useState('related-all-products', () => []);
const relatedPromise = import.meta.client
  ? (relatedCache.value.length
      ? Promise.resolve(relatedCache.value)
      : $fetch('/api/products', { query: { all: '1', order: 'DESC' } })
          .then(res => {
            const nodes = res.products?.nodes || [];
            if (nodes.length) relatedCache.value = nodes;
            return nodes;
          })
          .catch(() => []))
  : null;

async function loadRelated() {
  if (relatedLoading.value) return;
  relatedLoading.value = true;
  try {
    const nodes = relatedPromise
      ? await relatedPromise
      : (await $fetch('/api/products', { query: { all: '1', order: 'DESC' } })).products?.nodes || [];
    if (nodes.length) initRelated(nodes);
  } finally {
    relatedLoading.value = false;
  }
}

onMounted(() => {
  loadRelated();
});

useIntervalFn(() => {
  if (!relatedTail.value || relatedLoading.value || !allProducts.value.length) return;
  const { top } = relatedTail.value.getBoundingClientRect();
  if (top - window.innerHeight < 400) {
    relatedLoading.value = true;
    pushRelatedBatch();
    relatedLoading.value = false;
  }
}, 500);

watch(() => id.value, () => {
  allProducts.value = [];
  relatedList.value = [];
  relatedCursor.value = 0;
  loadMain();
  loadRelated();
});

const product = computed(() => productResult.value);

// 主图横向滚动（原生 scroll-snap 替代 swiper，省掉整个轮播库）
const trackEl = ref(null);
const activeIndex = ref(0);
const slideCount = computed(() => 1 + (product.value?.galleryImages?.nodes?.length || 0));

function stepWidth() {
  const el = trackEl.value;
  const first = el?.firstElementChild;
  if (!el || !first) return 0;
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  return first.getBoundingClientRect().width + gap;
}

function onTrackScroll() {
  const el = trackEl.value;
  if (!el) return;
  const step = stepWidth();
  if (!step) return;
  activeIndex.value = Math.min(slideCount.value - 1, Math.max(0, Math.round(el.scrollLeft / step)));
}

function goToSlide(i) {
  const el = trackEl.value;
  if (!el) return;
  el.scrollTo({ left: i * stepWidth(), behavior: 'smooth' });
}

const isDescriptionOpen = ref(false);

// 右上角“为何提供免费包邮茶样”：点击弹出原因
const showFreeReason = ref(false);

// 首次进入购物袋引导气泡
const cartHintShown = useState('cart-hint-shown', () => false);
const showCartHint = ref(false);
let cartHintTimer = null;

const dismissCartHint = () => {
  showCartHint.value = false;
  if (cartHintTimer) {
    clearTimeout(cartHintTimer);
    cartHintTimer = null;
  }
};

onMounted(() => {
  if (cartHintShown.value) return;
  showCartHint.value = true;
  cartHintShown.value = true;
  cartHintTimer = setTimeout(() => {
    showCartHint.value = false;
    cartHintTimer = null;
  }, 8000);
});

onBeforeUnmount(() => {
  if (cartHintTimer) clearTimeout(cartHintTimer);
});

const { handleAddToCart, addToCartButtonStatus } = useCart();

</script>

<template>
  <ProductSeo v-if="product?.name" :info="product" />
  <ProductSkeleton v-if="!product.name" />
  <div v-else class="font-thin-page flex flex-col">
    <ButtonBack />

    <div class="flex flex-col select-none w-full">
      <!-- 主图区域：左右铺满视口，无圆角，高度固定，多图并排（原生横向滚动） -->
      <div class="relative w-full">
        <div
          ref="trackEl"
          @scroll.passive="onTrackScroll"
          class="pm-track w-full lg:h-[530px] xl:h-[600px] flex overflow-x-auto snap-x snap-mandatory gap-0 md:gap-1 lg:gap-2 scroll-smooth overscroll-x-contain">
          <div class="pm-slide snap-start shrink-0 aspect-[3/4]">
            <img
              :alt="product.name"
              class="h-full w-full object-cover bg-neutral-200 dark:bg-neutral-800"
              :src="product.image?.detailUrl || product.image?.sourceUrl"
              @error="imgFallback($event, product.image?.sourceUrl)"
              loading="eager"
              fetchpriority="high" />
          </div>
          <div v-for="(node, i) in product.galleryImages?.nodes" :key="i" class="pm-slide snap-start shrink-0 aspect-[3/4]">
            <img :alt="product.name" class="h-full w-full object-cover bg-neutral-200 dark:bg-neutral-800" :src="node.detailUrl || node.sourceUrl" @error="imgFallback($event, node.sourceUrl)" loading="lazy" decoding="async" />
          </div>
        </div>

        <!-- 分页圆点（替代 swiper pagination） -->
        <div v-if="slideCount > 1" class="pm-dots absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/50 shadow-sm backdrop-blur-sm">
          <button
            v-for="i in slideCount"
            :key="i"
            type="button"
            :aria-label="`第 ${i} 张`"
            :aria-current="activeIndex === i - 1 ? 'true' : 'false'"
            class="pm-dot"
            :class="activeIndex === i - 1 ? 'is-active' : ''"
            @click="goToSlide(i - 1)" />
        </div>

        <!-- 右上角：为何提供免费包邮茶样（可点击） -->
        <button
          type="button"
          @click="showFreeReason = !showFreeReason"
          :aria-expanded="showFreeReason"
          aria-label="查看为何提供免费包邮茶样"
          class="absolute top-3 right-3 lg:top-8 lg:right-8 z-20 pointer-events-auto inline-flex items-center px-3 py-1.5 rounded-full bg-green-600 text-white text-[11px] lg:text-xs font-bold shadow-md whitespace-nowrap transition active:scale-95">
          为何免费包邮茶样
        </button>

        <!-- 主图中心：原因弹层 -->
        <Transition name="free-reason">
          <div
            v-if="showFreeReason"
            class="absolute inset-0 z-30 flex items-center justify-center px-6"
            @click.self="showFreeReason = false">
            <div class="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>

            <div
              class="relative max-w-[320px] lg:max-w-[420px] w-full rounded-3xl bg-white/85 dark:bg-black/85 backdrop-blur-sm dark:backdrop-blur-lg ring-1 ring-black/5 dark:ring-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.5)] px-6 py-6 text-center"
              @click.stop>
              <div class="text-sm lg:text-base font-extrabold text-neutral-900 dark:text-neutral-100 leading-relaxed">
                好茶也怕巷子深，纯料数量少，先试后买。
              </div>
              <button
                type="button"
                @click="showFreeReason = false"
                class="mt-5 h-9 px-5 rounded-full bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition active:scale-95">
                知道了
              </button>
            </div>
          </div>
        </Transition>

        <!-- 左上角：标题 + 免费领取 -->
        <div class="absolute top-3 left-3 right-40 lg:top-8 lg:left-8 lg:right-auto lg:max-w-[50%] pointer-events-none z-10 [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.6))]">
          <h1 class="text-[0.95rem] lg:text-base font-extrabold leading-tight text-white line-clamp-2">
            {{ product.name }}
          </h1>
          <div class="mt-1 text-sm font-bold text-white">
            免费领取
          </div>
        </div>

        <!-- 右下角：竖排三个圆形按钮 -->
        <div class="absolute bottom-3 right-3 lg:bottom-8 lg:right-8 flex flex-col items-center gap-2 pointer-events-none z-10">
          <div class="relative pointer-events-auto">
            <div class="absolute bottom-full right-0 mb-3 pointer-events-none z-20">
              <Transition name="cart-hint">
                <div
                  v-if="showCartHint"
                  class="relative w-[220px] sm:w-[260px] rounded-3xl bg-white/85 dark:bg-black/85 backdrop-blur-sm dark:backdrop-blur-lg ring-1 ring-black/5 dark:ring-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.5)] px-4 py-3.5 text-neutral-900 dark:text-neutral-100">
                  <p class="text-lg sm:text-xl font-extrabold leading-tight">
                    茶样，全部免费。
                  </p>
                  <p class="mt-1.5 text-base sm:text-lg font-bold leading-tight">
                    包邮到家，先喝再买。
                  </p>
                  <p class="mt-2.5 text-base sm:text-lg font-extrabold leading-tight text-green-700 dark:text-green-400">
                    点击添加到茶样袋下单
                  </p>
                  <span class="absolute right-4 top-full -mt-[1px] border-[8px] border-transparent border-t-white/85 dark:border-t-black/85"></span>
                </div>
              </Transition>
            </div>

            <button
              @click="handleAddToCart(product); dismissCartHint()"
              :disabled="addToCartButtonStatus !== 'add'"
              aria-label="添加到茶样袋"
              class="w-11 h-11 lg:w-12 lg:h-12 rounded-full flex items-center justify-center bg-green-600 hover:bg-green-700 text-white shadow-md transition active:scale-95 disabled:opacity-50">
              <UIcon v-if="addToCartButtonStatus === 'add'" name="i-iconamoon-shopping-bag-fill" size="22" class="text-white" />
              <UIcon v-else-if="addToCartButtonStatus === 'loading'" name="i-svg-spinners-90-ring-with-bg" size="22" class="text-white" />
              <UIcon v-else-if="addToCartButtonStatus === 'added'" name="i-iconamoon-check-circle-1-fill" size="22" class="text-white" />
            </button>
          </div>

          <div class="pointer-events-auto">
            <ButtonWishlist :product="product" />
          </div>
          <button
            @click="isDescriptionOpen = !isDescriptionOpen"
            :aria-expanded="isDescriptionOpen"
            :aria-label="isDescriptionOpen ? '收起产品详情' : '展开产品详情'"
            aria-controls="product-description-panel"
            class="pointer-events-auto w-11 h-11 lg:w-12 lg:h-12 rounded-full flex items-center justify-center bg-white/85 dark:bg-black/85 backdrop-blur-md ring-1 ring-black/5 dark:ring-white/10 shadow-md transition active:scale-95">
            <UIcon
              name="i-heroicons-chevron-down-20-solid"
              size="22"
              class="text-neutral-800 dark:text-neutral-200 transition-transform duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
              :class="isDescriptionOpen ? 'rotate-180' : ''" />
          </button>
        </div>
      </div>

      <div
        id="product-description-panel"
        class="grid transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
        :class="isDescriptionOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
        :inert="!isDescriptionOpen"
        :aria-hidden="!isDescriptionOpen">
        <div class="overflow-hidden">
          <div class="w-[90vw] lg:w-[800px] mx-auto pt-4 pb-6 select-text description leading-7 text-sm">
            <div v-html="product.description"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <ImageSliderWithModal :product="product" v-model="isOpenImageSliderModal" />

  <!-- 相关产品：按发布顺序环形无限加载，full-bleed 铺满视口，零间距 -->
  <div class="[margin-left:calc(50%_-_50vw)] [margin-right:calc(50%_-_50vw)]">
    <div class="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 3xl:grid-cols-7 gap-0">
      <ProductCard :products="relatedList" />
    </div>
    <div ref="relatedTail" class="h-1"></div>
  </div>

  <div class="lg:hidden h-[72px]"></div>
</template>

<style lang="postcss">
/* 主图横向滚动：隐藏滚动条，保留触摸/滚轮/键盘原生行为 */
.pm-track {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.pm-track::-webkit-scrollbar {
  display: none;
}

/* 每屏图片数：移动 1 张，768 起 1.5 张，1024 起 2.5 张，1440 起 3.5 张，1920 起 4.5 张 */
.pm-slide {
  width: 100%;
}
@media (min-width: 768px) {
  .pm-slide {
    width: 66.6667%;
  }
}
@media (min-width: 1024px) {
  .pm-slide {
    width: 40%;
  }
}
@media (min-width: 1440px) {
  .pm-slide {
    width: 28.5714%;
  }
}
@media (min-width: 1920px) {
  .pm-slide {
    width: 22.2222%;
  }
}

/* 分页圆点 */
.pm-dot {
  @apply block h-1.5 w-1.5 rounded-full bg-black/25 transition-all duration-200;
}
.pm-dot.is-active {
  @apply w-4 bg-black/60;
}

.description ul li {
  background: url(data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxlbGxpcHNlIHJ5PSIzIiByeD0iMyIgY3k9IjMiIGN4PSIzIiBmaWxsPSIjYzljOWM5Ii8+PC9zdmc+)
    no-repeat 0 0.7rem;
  padding-left: 0.938rem;
}

.free-reason-enter-active,
.free-reason-leave-active {
  transition: opacity 0.25s ease;
}
.free-reason-enter-active > div:last-child,
.free-reason-leave-active > div:last-child {
  transition: transform 0.25s ease;
}
.free-reason-enter-from,
.free-reason-leave-to {
  opacity: 0;
}
.free-reason-enter-from > div:last-child,
.free-reason-leave-to > div:last-child {
  transform: scale(0.92);
}

.cart-hint-enter-active,
.cart-hint-leave-active {
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.25, 0.1, 0.25, 1);
}
.cart-hint-enter-from,
.cart-hint-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.94);
}

.description .tea-ai-img-box img {
  height: auto !important;
  aspect-ratio: 3 / 4 !important;
  object-fit: cover !important;
  display: block !important;
}

.font-thin-page,
.font-thin-page * {
  font-weight: 360 !important;
}
</style>
