<!--app/components/ProductsSkeleton.vue-->
<script setup>
defineProps({
  count: { type: Number, default: 21 },
});
</script>

<template>
  <div v-for="i in count" :key="i" class="relative">
    <!-- 图片骨架（对齐 ProductCard：无圆角、pb-[133%]、无底部文字区） -->
    <div class="w-full pb-[133%] skeleton bg-neutral-200/70 dark:bg-neutral-800/80"></div>
    <!-- 左上：标题 + 价格骨架 -->
    <div class="absolute top-2 left-2 right-2">
      <div class="skeleton bg-white/70 dark:bg-black/70 h-3.5 w-3/5 rounded mb-1"></div>
      <div class="skeleton bg-white/70 dark:bg-black/70 h-3 w-16 rounded"></div>
    </div>
  </div>
</template>

<style lang="postcss">
.dark .skeleton {
  --skeleton-bg: #141414;
}

.skeleton {
  --skeleton-bg: #f5f5f5;
}

.skeleton {
  @apply relative overflow-hidden;
  &:before {
    @apply absolute w-full h-full;
    content: '';
    background: linear-gradient(110deg, rgba(0, 0, 0, 0) 25%, var(--skeleton-bg) 50%, rgba(0, 0, 0, 0) 75%);
    background-size: 400% 100%;
    animation: shimmer 4s infinite linear;
  }
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
</style>
