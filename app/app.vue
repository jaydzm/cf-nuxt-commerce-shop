<!--app/app.vue-->
<script setup lang="ts">
const { site } = useAppConfig();
const { name, description } = site;

useHead({
  htmlAttrs: { lang: 'zh-CN' },
  titleTemplate: (chunk?: string) => (chunk ? `${chunk} - ${name}` : name),
  link: [
    // 首屏大量缩略图来自图片域，提前完成 DNS/TCP/TLS，省掉 1-2 个 RTT
    { rel: 'preconnect', href: 'https://img2.toptea.top', crossorigin: '' },
    { rel: 'dns-prefetch', href: 'https://img2.toptea.top' },
  ],
});

useSeoMeta({
  description,
  ogType: 'website',
  ogSiteName: name,
  ogLocale: 'zh_CN',
  ogImage: '/social-card.jpg',
  keywords: `${name}, 茶样, 古树茶, 普洱茶, 免费试茶`,
  charset: 'utf-8',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover',
});
</script>

<template>
  <AppHeader />
  <main class="pt-0 lg:pt-20 pb-[72px] lg:pb-0 min-h-screen overflow-x-hidden">
    <NuxtPage />
  </main>
  <AppFooter />
  <Notivue v-slot:default="item">
    <Notification :item="item" :theme="materialTheme" />
  </Notivue>
</template>

<style lang="postcss">
/* 防止 full-bleed（负 margin 铺满视口）在桌面端产生横向滚动条 */
html,
body {
  overflow-x: hidden;
}

.dark {
  @apply bg-black text-neutral-100;
  color-scheme: dark;
}
.dropdown-enter-active {
  @apply transition duration-200 ease-out;
}
.dropdown-enter-from,
.dropdown-leave-to {
  @apply translate-y-5 opacity-0;
}
.dropdown-enter-to,
.dropdown-leave-from {
  @apply transform opacity-100;
}
.dropdown-leave-active {
  @apply transition duration-150 ease-in;
}

/* =========================================
   AI 详情卡片专属排版（黄金比例 61.8%）
   ========================================= */

.rounded-2xl {
  border-radius: 0rem !important;
}

.max-lg\:bg-black\/5 {
  background-color: transparent !important;
}

/* 图片保持原始宽度，不受文字宽度影响 */
.tea-ai-card .tea-ai-img-box {
  width: 100% !important;
  margin-bottom: 1.5rem !important;
}

.tea-ai-card .tea-ai-section {
  margin-bottom: 3rem !important;
}

.tea-ai-card .tea-ai-img-box img {
  width: 100% !important;
  margin: 0 auto;
  height: auto !important;
}

/* 标题宽度 61.8%，居中 */
.tea-ai-card .tea-ai-title {
  display: block !important;
  width: 61.8vw !important;
  max-width: 61.8vw !important;
  margin-left: auto !important;
  margin-right: auto !important;
  font-size: 1.25rem !important;
  font-weight: 360 !important;
  text-align: center !important;
  line-height: 1.2 !important;
  margin-top: 1.5rem !important;
  margin-bottom: 1rem !important;
  color: rgba(0, 0, 0, 0.618) !important;
}
.dark .tea-ai-card .tea-ai-title {
  color: rgba(255, 255, 255, 0.618) !important;
}

/* 正文：强制宽度 61.8% 且居中，文字左对齐 */
.tea-ai-card .tea-ai-text-box p,
.tea-ai-card p {
  display: block !important;
  width: 61.8vw !important;
  max-width: 61.8vw !important;
  margin-left: auto !important;
  margin-right: auto !important;
  font-size: 1.125rem !important;
  line-height: 1.8 !important;
  text-align: left !important;
  color: rgba(0, 0, 0, 0.618) !important;
}
.dark .tea-ai-card .tea-ai-text-box p,
.dark .tea-ai-card p {
  color: rgba(255, 255, 255, 0.618) !important;
}

/* =========================================
   产品描述文字：和 AI 正文保持一致
   ========================================= */

.description ul > div > p,
.description > ul > div > p,
.product-description p {
  display: block !important;
  width: 61.8vw !important;
  max-width: 61.8vw !important;
  margin-left: auto !important;
  margin-right: auto !important;
  font-size: 1.125rem !important;
  line-height: 1.8 !important;
  text-align: left !important;
  color: rgba(0, 0, 0, 0.618) !important;
  margin-top: 1.5rem !important;
  margin-bottom: 1.5rem !important;
}
.dark .description ul > div > p,
.dark .description > ul > div > p,
.dark .product-description p {
  color: rgba(255, 255, 255, 0.618) !important;
}

/* 移动端：标题字号稍微缩小，宽度依然保持 61.8vw */
@media (max-width: 768px) {
  .tea-ai-card .tea-ai-title {
    font-size: 1.25rem !important;
  }
}
</style>
