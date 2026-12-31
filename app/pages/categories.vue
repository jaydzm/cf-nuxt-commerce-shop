<!--app/pages/categories.vue-->
<script setup>
const { name } = useAppConfig().site;
const canonical = useCanonicalUrl();

useSeoMeta({
  title: 'Categories',
  ogTitle: 'Categories',
  description: `Browse product categories on ${name}.`,
  ogDescription: `Browse product categories on ${name}.`,
  ogUrl: canonical,
  keywords: `categories, ${name}`,
  twitterTitle: 'Categories',
  twitterDescription: `Browse product categories on ${name}.`,
  ogImage: '/social-card.jpg',
  twitterImage: '/social-card.jpg',
});

// canonical 必须走 link 标签（useSeoMeta 没有 canonical 字段）
useHead({ link: [{ rel: 'canonical', href: canonical }] });

// 分类入口服务端直出（SSR），保证分类名称与链接对爬虫可见
const { data: catData } = await useAsyncData('categories', () => $fetch('/api/categories'));
const categoriesData = ref((catData.value?.productCategories?.nodes || []).filter(c => (c.productsCount ?? c.products?.nodes?.length) > 0));

const categories = computed(() => categoriesData.value);
</script>

<template>
  <div class="flex flex-wrap justify-center max-w-screen-2xl m-auto">
    <div v-if="!categories.length" v-for="i in 13" :key="i" class="w-full max-w-[444px] p-3 lg:p-2">
      <div class="pb-[75%] relative overflow-hidden bg-neutral-200 dark:bg-neutral-800 skeleton rounded-[32px]"></div>
    </div>
    <NuxtLink v-for="category in categories" :key="category.id" :to="`/?category=${encodeURIComponent(category.name)}`" class="w-full max-w-[444px] p-3 lg:p-2">
      <div class="pb-[75%] relative overflow-hidden">
        <img
          :alt="category.name"
          v-if="category.image?.sourceUrl"
          class="object-cover absolute top-0 left-0 w-full h-full bg-neutral-200 dark:bg-neutral-800 rounded-[32px]"
          :src="category.image?.sourceUrl"
          loading="lazy"
          decoding="async"
          :title="category.name" />
        <div class="absolute left-0 right-0 top-0 bottom-0 bg-gradient-to-t hover:from-black/40 rounded-[32px] overflow-hidden">
          <div class="w-full h-full bg-gradient-to-t from-black/40 items-end py-6 px-5 flex">
            <div class="w-full text-center font-semibold text-3xl text-white">{{ category.name }}</div>
          </div>
        </div>
      </div>
    </NuxtLink>
  </div>
</template>
