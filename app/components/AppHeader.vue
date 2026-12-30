<!--app/components/AppHeader.vue-->
<script setup>
const router = useRouter();
const route = useRoute();
const { cart } = useCart();

const goSearch = () => {
  router.push('/search');
};

const goCart = () => {
  router.push('/cart');
};

const isHome = computed(() => route.path === '/');
const isSearch = computed(() => route.path === '/search');
const isCart = computed(() => route.path === '/cart');
const isFavorites = computed(() => route.path === '/favorites');

const totalQuantity = computed(() => cart.value.reduce((s, i) => s + (i.quantity || 0), 0));
</script>

<template>
  <!-- ========== PC 顶部导航 ========== -->
  <div class="hidden lg:flex w-full flex-row items-center px-5 h-20 z-40 fixed top-0 left-0 right-0 bg-white/85 dark:bg-black/85 backdrop-blur-sm dark:backdrop-blur-lg">
    <div class="flex flex-row w-full flex-nowrap items-center justify-between gap-2">
      <div class="flex flex-row items-center gap-2 flex-1 min-w-0">
        <NuxtLink
          aria-label="Home"
          :class="[
            'flex items-center justify-center min-w-[52px] min-h-[52px] rounded-full transition active:scale-95 shrink-0',
            isHome ? 'bg-black/10 dark:bg-white/20' : '',
          ]"
          :to="'/'" >
          <img class="rounded-lg w-8 h-8" src="/logo.svg" alt="Logo" loading="lazy" title="logo" />
        </NuxtLink>
        <NuxtLink
          aria-label="Favorites"
          exactActiveClass="bg-black dark:bg-white text-white dark:text-black"
          class="font-semibold cursor-pointer px-4 rounded-full hover:bg-black hover:dark:bg-white h-12 flex items-center justify-center hover:text-white hover:dark:text-black transition active:scale-95"
          :to="'/favorites'" >
          收藏
        </NuxtLink>
        <NuxtLink
          aria-label="Admin"
          class="font-semibold cursor-pointer px-4 rounded-full hover:bg-black hover:dark:bg-white h-12 items-center justify-center hover:text-white hover:dark:text-black transition active:scale-95 lg:flex hidden"
          :to="'/admin'" >
          后台
        </NuxtLink>
        <button
          @click="goSearch"
          aria-label="Search"
          :class="[
            'w-12 h-12 flex items-center justify-center rounded-full transition active:scale-95 shrink-0',
            isSearch ? 'bg-black/10 dark:bg-white/20' : 'hover:bg-black/5 hover:dark:bg-white/15',
          ]">
          <UIcon class="text-neutral-800 dark:text-neutral-200" name="i-iconamoon-search-bold" size="24" />
        </button>
      </div>

      <div class="flex flex-row items-center shrink-0">
        <button
          @click="goCart"
          :class="[
            'min-w-12 min-h-12 flex items-center justify-center rounded-full cursor-pointer relative transition',
            isCart ? 'bg-black/10 dark:bg-white/20' : 'hover:bg-black/5 hover:dark:bg-white/15',
          ]">
          <UIcon class="text-neutral-800 dark:text-neutral-200" name="i-iconamoon-shopping-bag-fill" size="24" />
          <span v-if="totalQuantity" class="absolute top-0 right-0 flex h-[18px] w-[18px]">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-[18px] w-[18px] bg-green-600 text-[10px] items-center justify-center shadow font-semibold text-white">
              {{ totalQuantity }}
            </span>
          </span>
        </button>
      </div>
    </div>
  </div>

  <!-- ========== 移动端底部导航（悬浮圆条，图标 + 中文标签） ========== -->
  <div
    class="lg:hidden fixed bottom-3 left-3 right-3 h-[64px] px-1 rounded-full z-40 bg-white/85 dark:bg-black/85 backdrop-blur-sm dark:backdrop-blur-lg shadow-[0_4px_24px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.5)] translate-y-0">
    <div class="flex flex-row w-full h-full items-center justify-between gap-0.5">
      <NuxtLink
        aria-label="Home"
        class="flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition active:scale-95"
        :to="'/'" >
        <span
          class="flex items-center justify-center w-9 h-9 rounded-full transition"
          :class="isHome ? 'bg-black/10 dark:bg-white/20' : ''">
          <img class="rounded-lg w-6 h-6" src="/logo.svg" alt="Logo" loading="lazy" title="logo" />
        </span>
        <span class="text-[10px] leading-none text-neutral-700 dark:text-neutral-300">主页</span>
      </NuxtLink>

      <button
        @click="goSearch"
        aria-label="Search"
        class="flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition active:scale-95">
        <span
          class="flex items-center justify-center w-9 h-9 rounded-full transition"
          :class="isSearch ? 'bg-black/10 dark:bg-white/20' : ''">
          <UIcon class="text-neutral-800 dark:text-neutral-200" name="i-iconamoon-search-bold" size="20" />
        </span>
        <span class="text-[10px] leading-none text-neutral-700 dark:text-neutral-300">搜索</span>
      </button>

      <NuxtLink
        aria-label="Favorites"
        class="flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition active:scale-95"
        :to="'/favorites'" >
        <span
          class="flex items-center justify-center w-9 h-9 rounded-full transition"
          :class="isFavorites ? 'bg-black/10 dark:bg-white/20' : ''">
          <UIcon class="text-neutral-800 dark:text-neutral-200" name="i-iconamoon-heart-bold" size="20" />
        </span>
        <span class="text-[10px] leading-none text-neutral-700 dark:text-neutral-300">喜欢</span>
      </NuxtLink>

      <button
        @click="goCart"
        class="flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition active:scale-95">
        <span
          class="relative flex items-center justify-center w-9 h-9 rounded-full transition"
          :class="isCart ? 'bg-black/10 dark:bg-white/20' : ''">
          <UIcon class="text-neutral-800 dark:text-neutral-200" name="i-iconamoon-shopping-bag-fill" size="20" />
          <span v-if="totalQuantity" class="absolute -top-0.5 -right-0.5 flex h-[16px] w-[16px]">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-[16px] w-[16px] bg-green-600 text-[9px] items-center justify-center shadow font-semibold text-white">
              {{ totalQuantity }}
            </span>
          </span>
        </span>
        <span class="text-[10px] leading-none text-neutral-700 dark:text-neutral-300">茶样袋</span>
      </button>
    </div>
  </div>
</template>

<style lang="postcss">
::-webkit-scrollbar {
  @apply w-0 h-0 bg-transparent;
}
::-webkit-scrollbar-track {
  @apply bg-transparent;
}
::-webkit-scrollbar-thumb {
  @apply bg-black/15 dark:bg-white/15 rounded-full border-solid border-white dark:border-black;
  border-width: 5px;
}
</style>
