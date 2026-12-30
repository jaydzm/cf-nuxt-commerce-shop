<script setup lang="ts">
type PriceVariant = 'default' | 'card' | 'cart';

interface Props {
  salePrice: string;
  regularPrice: string;
  variant?: PriceVariant;
  quantity?: number;
}

withDefaults(defineProps<Props>(), {
  variant: 'default',
  quantity: 1,
});
</script>

<template>
  <div>
    <!-- 详情页：稍大的免费标签 -->
    <div v-if="variant === 'default'" class="flex items-baseline gap-2">
      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-green-600 text-white text-sm font-bold">
        免费
      </span>
      <p class="text-sm text-neutral-500">含税</p>
    </div>

    <!-- 卡片 / 收藏 / 搜索结果 -->
    <div v-else-if="variant === 'card'" class="flex gap-1">
      <span class="inline-flex items-center px-2 py-0.5 rounded-full bg-green-600/10 text-green-700 dark:text-green-400 text-[11px] font-bold">
        免费
      </span>
    </div>

    <!-- 茶样袋 -->
    <div v-else-if="variant === 'cart'">
      <div class="font-bold text-green-700 dark:text-green-400">免费</div>
    </div>
  </div>
</template>
