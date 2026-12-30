<!--app/components/ProductSkeleton.vue-->
<template>
  <div class="flex flex-col">
    <ButtonBack />

    <!-- 上下布局（与真实页一致：满宽主图 + 浮动标题 + 浮动按钮） -->
    <div class="flex flex-col w-full">
      <div class="relative w-full">
        <!-- 主图骨架：移动端 1 张满宽；PC 端多图并排，无圆角 -->
        <div class="w-full overflow-hidden lg:h-[530px] xl:h-[600px]">

          <!-- 移动端 / 平板：单张 -->
          <div class="lg:hidden w-full aspect-[3/4]">
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 w-full h-full"></div>
          </div>

          <!-- PC 端：按断点多图并排 -->
          <div class="hidden lg:flex flex-row gap-2 w-full h-full overflow-hidden">
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 shrink-0 h-full lg:w-[calc(40%-6px)] xl:w-[calc(28.5%-6px)] 2xl:w-[calc(22%-6px)]"></div>
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 shrink-0 h-full lg:w-[calc(40%-6px)] xl:w-[calc(28.5%-6px)] 2xl:w-[calc(22%-6px)]"></div>
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 shrink-0 h-full lg:w-[calc(40%-6px)] xl:w-[calc(28.5%-6px)] 2xl:w-[calc(22%-6px)]"></div>
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 shrink-0 h-full lg:w-[calc(40%-6px)] xl:w-[calc(28.5%-6px)] 2xl:w-[calc(22%-6px)]"></div>
            <div class="skeleton bg-neutral-200/70 dark:bg-neutral-800/80 shrink-0 h-full lg:w-[calc(40%-6px)] xl:w-[calc(28.5%-6px)] 2xl:w-[calc(22%-6px)]"></div>
          </div>
        </div>

        <!-- 右上：为何免费包邮茶样 按钮骨架 -->
        <div class="absolute top-3 right-3 lg:top-8 lg:right-8 z-20">
          <div class="skeleton bg-white/70 dark:bg-black/70 h-7 w-28 rounded-full"></div>
        </div>

        <!-- 左上：标题 + 免费领取 骨架 -->
        <div class="absolute top-3 left-3 right-40 lg:top-8 lg:left-8 lg:right-auto lg:max-w-[50%] z-10">
          <div class="skeleton bg-white/70 dark:bg-black/70 h-5 w-3/5 rounded mb-1.5"></div>
          <div class="skeleton bg-white/70 dark:bg-black/70 h-4 w-20 rounded"></div>
        </div>

        <!-- 右下：购物 + 喜爱 + 箭头 三个圆形按钮骨架（竖排） -->
        <div class="absolute bottom-3 right-3 lg:bottom-8 lg:right-8 flex flex-col items-center gap-2 z-10">
          <div class="skeleton bg-white/70 dark:bg-black/70 w-11 h-11 lg:w-12 lg:h-12 rounded-full"></div>
          <div class="skeleton bg-white/70 dark:bg-black/70 w-11 h-11 lg:w-12 lg:h-12 rounded-full"></div>
          <div class="skeleton bg-white/70 dark:bg-black/70 w-11 h-11 lg:w-12 lg:h-12 rounded-full"></div>
        </div>
      </div>
    </div>
  </div>
</template>
