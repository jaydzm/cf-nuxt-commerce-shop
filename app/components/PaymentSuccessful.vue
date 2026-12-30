<!--app/components/PaymentSuccessful.vue-->
<script setup>
const { order } = useCheckout();
</script>

<template>
  <div class="w-[calc(100vw-24px)] sm:w-96 h-full rounded-3xl">
    <div class="flex flex-col items-center justify-center mb-6 mt-8 gap-1">
      <div class="bg-green-500/20 dark:bg-green-700/20 flex rounded-full p-3 mb-1">
        <UIcon name="i-iconamoon-check-circle-1-fill" size="46" class="text-[#23a26d] dark:text-[#40d195] shadow-md" />
      </div>
      <div class="text-lg font-semibold">下单成功！</div>
      <div class="text-sm text-neutral-500 dark:text-neutral-300 text-center">感谢购买！订单正在处理中。</div>
    </div>
    <div class="bg-black/5 dark:bg-white/10 rounded-2xl p-5 m-5 gap-2 flex flex-col font-light text-sm capitalize">
      <div class="flex justify-between items-center">
        <span class="dark:text-neutral-400 text-neutral-600">合计:</span>
        <span class="font-semibold text-lg">免费</span>
      </div>
      <div class="flex justify-between items-center">
        <span class="dark:text-neutral-400 text-neutral-600">订单号:</span>
        <span class="font-semibold">#{{ order.orderNumber }}</span>
      </div>
      <div class="flex justify-between items-center">
        <span class="dark:text-neutral-400 text-neutral-600">下单时间:</span>
        <span class="font-semibold">{{ useDateFormat(order.date, 'MMMM DD, YYYY') }}</span>
      </div>
      <div class="flex flex-col gap-1">
        <span class="dark:text-neutral-400 text-neutral-600">寄送方式:</span>
        <span class="font-semibold leading-relaxed break-words">{{ order.paymentMethodTitle }}</span>
      </div>
    </div>
  </div>
</template>
