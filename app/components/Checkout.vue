<!--app/components/Checkout.vue-->
<script setup>
const { userDetails, checkoutStatus, handleCheckout } = useCheckout();
const { cart } = useCart();

const totalQuantity = computed(() => cart.value.reduce((s, i) => s + (i.quantity || 0), 0));
</script>

<template>
  <div class="md:w-96 h-full bg-black/5 dark:bg-white/10 my-3 mr-3 p-3 max-md:ml-3 rounded-3xl">
    <div class="text-xl font-bold px-2 mb-1">收货信息</div>
    <p class="px-2 mb-3 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
      您的地址只用于寄送茶样，不会用于推销，不会转给第三方。
    </p>
    <form @submit.prevent="handleCheckout" class="flex flex-col items-center justify-center">
      <div class="grid grid-cols-2 gap-3 billing w-full">
        <div class="col-span-full">
          <input required v-model="userDetails.firstName" placeholder="名" name="first-name" type="text" />
        </div>
        <div class="col-span-full">
          <input required v-model="userDetails.phone" placeholder="电话" name="phone" type="text" />
        </div>
        <div class="col-span-full">
          <textarea required v-model="userDetails.address1" placeholder="地址" name="address" rows="2"></textarea>
        </div>
      </div>
      <div class="text-sm font-semibold p-4 text-neutral-600 dark:text-neutral-400">
        共 {{ totalQuantity }} 件茶样，全部免费
      </div>
      <button
        type="submit"
        :disabled="checkoutStatus !== 'order'"
        class="pay-button-bezel w-full h-12 rounded-xl relative font-semibold text-white dark:text-black text-lg flex justify-center items-center">
        <Transition name="slide-up">
          <div v-if="checkoutStatus === 'order'" class="absolute">
            提交订单
          </div>
          <UIcon v-else-if="checkoutStatus === 'processing'" class="absolute" name="i-svg-spinners-90-ring-with-bg" size="22" />
        </Transition>
      </button>
      <p class="mt-2 text-[11px] leading-relaxed text-center text-neutral-500 dark:text-neutral-400">
        提交后 48 小时内寄出，快递单号会发到您留的手机上。
      </p>
      <div class="text-xs font-medium p-4 flex gap-1 items-center text-neutral-400 dark:text-neutral-600">
        <UIcon name="i-iconamoon-truck-bold" size="18" />
        <div>使用中通快递包邮发货</div>
      </div>
    </form>
  </div>
</template>

<style lang="postcss">
:root {
  --background: #fff;
  --border: #ccc;
}

.dark {
  --background: #000;
  --border: #999;
}

input:-webkit-autofill,
textarea:-webkit-autofill,
select:-webkit-autofill {
  -webkit-box-shadow: 0 0 0px 1000px var(--background, #fff) inset !important;
  box-shadow: 0 0 0px 1000px var(--background, #fff) inset !important;
  border-color: var(--border) !important;
}

.billing input,
.billing textarea {
  @apply block bg-white/80 dark:bg-black/20 dark:border-white/20 w-full shadow font-semibold border-2 border-transparent transition hover:border-black dark:hover:border-white rounded-2xl py-3 px-4 text-black dark:text-white placeholder:text-neutral-400 text-sm leading-6 focus-visible:outline-none focus-visible:border-black focus-visible:dark:border-white;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 250ms;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

textarea {
  resize: none;
}

.pay-button-bezel {
  box-shadow: 0 0 0 var(--button-outline, 0px) rgba(92, 222, 131, 0.3), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.25), inset 0 1px 0 0 rgba(255, 255, 255, 0.3),
    0 1px 1px 0 rgba(0, 0, 0, 0.3);
  @apply bg-[#23a26d] dark:bg-[#40d195] outline-none tracking-[-0.125px] transition scale-[var(--button-scale,1)] duration-200;

  &:hover {
    @apply brightness-110;
  }

  &:active {
    --button-outline: 4px;
    --button-scale: 0.975;
  }
}
</style>
