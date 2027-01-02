<!--app/components/ProductCard.vue-->
<script setup>
defineProps({
  products: Object,
});

// 缩略图缺失/加载失败时回退原图，避免破图
function imgFallback(ev, fallback) {
  const el = ev.currentTarget;
  if (fallback && el.getAttribute('src') !== fallback) el.src = fallback;
}
</script>

<template>
  <article v-for="(product, idx) in products" :key="product.databaseId" class="m-0 p-0">
    <NuxtLink
      :to="`/product/${product.databaseId}`"
      class="group select-none block w-full">
      <div class="cursor-pointer transition ease-[ease] duration-300 w-full">
        <div class="relative pb-[133%] overflow-hidden w-full">
          <img
            v-if="product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.sourceUrl"
            :alt="product.name"
            :loading="idx < 4 ? 'eager' : 'lazy'"
            :fetchpriority="idx < 2 ? 'high' : undefined"
            decoding="async"
            :title="product.name"
            :src="product.galleryImages?.nodes?.[0]?.thumbUrl || product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.thumbUrl || product.image?.sourceUrl"
            @error="imgFallback($event, product.galleryImages?.nodes?.[0]?.sourceUrl || product.image?.sourceUrl)"
            class="absolute h-full w-full dark:bg-neutral-800 bg-neutral-200 object-cover" />

          <!-- 右上角：免费角标 -->
          <span class="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full bg-green-600 text-white text-[10px] font-bold shadow-sm">
            免费
          </span>

          <!-- 标题浮左上，右侧留出角标空间 -->
          <div class="absolute top-2 left-2 right-14 pointer-events-none z-10 [filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.55))]">
            <h3 class="text-xs sm:text-sm font-extrabold leading-tight text-white line-clamp-2">
              {{ product.name }}
            </h3>
          </div>
        </div>
      </div>
    </NuxtLink>
  </article>
</template>
