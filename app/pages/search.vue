<!--app/pages/search.vue-->
<script setup>
const route = useRoute();
const router = useRouter();

function imgFallback(ev, fallback) {
  const el = ev.currentTarget;
  if (fallback && el.getAttribute('src') !== fallback) el.src = fallback;
}

useSeoMeta({ robots: 'noindex, nofollow' });

const searchQuery = ref((route.query.q || '').toString());
const searchResults = ref([]);
const isLoading = ref(false);

const search = () => {
  router.push({ path: '/search', query: { q: searchQuery.value || undefined } });
};

async function fetchLatest() {
  isLoading.value = true;
  try {
    const response = await $fetch('/api/search', { query: { search: '' } });
    searchResults.value = response.products.nodes;
  } finally {
    isLoading.value = false;
  }
}

async function fetch() {
  isLoading.value = true;
  try {
    const response = await $fetch('/api/search', { query: { search: searchQuery.value } });
    searchResults.value = response.products.nodes;
  } finally {
    isLoading.value = false;
  }
}

const throttledFetch = useDebounceFn(async () => {
  await fetch();
}, 300);

watch(
  () => searchQuery.value,
  () => {
    throttledFetch();
  }
);

// 首次进入：有 q 搜 q，没有则拉最新产品
onMounted(() => {
  if (searchQuery.value.trim()) fetch();
  else fetchLatest();
});

// 路由 q 变化时同步
watch(
  () => route.query.q,
  q => {
    searchQuery.value = (q || '').toString();
  }
);

const clearSearch = () => {
  searchQuery.value = '';
  router.push({ path: '/search' });
};

useHead({ title: '搜索' });
</script>

<template>
  <div class="min-h-screen pb-24">
    <!-- 顶部搜索栏 -->
    <div class="sticky top-0 z-30 bg-white/85 dark:bg-black/85 backdrop-blur-sm dark:backdrop-blur-lg px-3 py-3">
      <div class="max-w-screen-2xl mx-auto">
        <div class="flex h-12 items-center rounded-full bg-black/5 dark:bg-white/15 pl-4 pr-2">
          <UIcon name="i-iconamoon-search-bold" size="20" class="text-neutral-800 dark:text-neutral-200 shrink-0" />
          <input
            class="w-full bg-transparent px-3 py-2 outline-none placeholder:text-[#757575] placeholder:dark:text-neutral-400 text-sm"
            type="text"
            v-model="searchQuery"
            @keyup.enter="search"
            placeholder="搜索产品" />
          <button
            v-if="searchQuery"
            @click="clearSearch"
            class="flex items-center justify-center shrink-0">
            <UIcon name="i-iconamoon-close-circle-1-fill" size="20" class="text-black dark:text-white" />
          </button>
          <button
            @click="search"
            class="ml-2 shrink-0 px-4 h-9 rounded-full bg-green-600 text-white text-sm font-semibold">
            搜索
          </button>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex items-center justify-center h-80">
      <div class="bg-black/10 dark:bg-white/20 flex rounded-full w-12 h-12 items-center justify-center skeleton">
        <UIcon class="text-white dark:text-black" name="i-svg-spinners-8-dots-rotate" size="26" />
      </div>
    </div>

    <!-- Empty -->
    <div v-else-if="!searchResults.length" class="w-full items-center flex flex-col justify-center text-center p-8">
      <div class="w-28 h-28 bg-black/10 dark:bg-white/20 rounded-full items-center justify-center flex">
        <UIcon name="i-iconamoon-search-bold" class="w-16 h-16 dark:text-white" />
      </div>
      <div class="font-semibold text-2xl my-6">
        {{ searchQuery ? '没有找到' : '搜索产品' }}
        <strong v-if="searchQuery">{{ searchQuery }}</strong>
      </div>
    </div>

    <!-- 结果 -->
    <div v-else class="mx-auto p-3 lg:p-4 max-w-screen-2xl">
      <h2 v-if="!searchQuery" class="text-2xl font-bold tracking-tight">最新产品</h2>
      <div class="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 lg:gap-5 mt-3 lg:mt-5">
        <NuxtLink
          :to="`/product/${product.databaseId}`"
          v-for="(product, i) in searchResults"
          :key="i"
          class="group select-none">
          <div class="cursor-pointer transition ease-[ease] duration-300">
            <div class="relative pb-[133%] dark:shadow-[0_8px_24px_rgba(0,0,0,.5)] rounded-2xl overflow-hidden">
              <img
                v-if="product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.sourceUrl"
                :alt="product.name"
                loading="lazy"
                decoding="async"
                :title="product.name"
                :src="product.galleryImages?.nodes?.[0]?.thumbUrl || product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.thumbUrl || product.image?.sourceUrl"
                @error="imgFallback($event, product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.sourceUrl)"
                class="absolute h-full w-full dark:bg-neutral-800 bg-neutral-200 object-cover" />
            </div>
            <div class="grid gap-0.5 pt-3 pb-4 px-1.5 text-sm font-semibold">
              <div>{{ product.name }}</div>
            </div>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
