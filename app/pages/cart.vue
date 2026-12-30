<!--app/pages/cart.vue-->
<script setup>
const { cart, increment, decrement } = useCart();
const { order } = useCheckout();

useSeoMeta({ title: '茶样袋', robots: 'noindex, nofollow' });

function imgFallback(ev, fallback) {
  const el = ev.currentTarget;
  if (fallback && el.getAttribute('src') !== fallback) el.src = fallback;
}
</script>

<template>
  <div class="min-h-screen pb-24 pt-3">
    <div class="max-w-5xl mx-auto px-3 lg:px-5">
      <h1 class="text-xl lg:text-2xl font-semibold mb-4 text-[rgba(0,0,0,0.618)] dark:text-[rgba(255,255,255,0.618)]">
        茶样袋
      </h1>

      <Transition name="fade" mode="out-in">
        <PaymentSuccessful v-if="order?.orderNumber && !cart.length" />
        <div v-else-if="cart.length" class="flex w-full max-md:flex-col gap-4">
          <!-- 茶样列表 -->
          <div class="w-full md:w-80 relative">
            <div class="h-full w-full overflow-auto">
              <div
                v-for="product in cart.slice().reverse()"
                :key="product.key"
                class="flex bg-black/5 dark:bg-white/10 mb-3 p-3 gap-3 rounded-3xl items-center group relative">
                <img
                  :src="product.variation?.node?.image?.thumbUrl || product.variation?.node?.image?.sourceUrl || product.product?.node?.image?.thumbUrl || product.product?.node?.image?.sourceUrl"
                  @error="imgFallback($event, product.variation?.node?.image?.sourceUrl || product.product?.node?.image?.sourceUrl)"
                  class="w-24 h-28 object-cover shadow-md rounded-2xl" />
                <div class="flex-1 gap-1 flex flex-col">
                  <div class="font-medium text-sm line-clamp-2 overflow-hidden text-ellipsis">{{ product.product?.node?.name }}</div>
                  <ProductPrice
                    :sale-price="product.variation?.node?.salePrice"
                    :regular-price="product.variation?.node?.regularPrice"
                    :quantity="product.quantity"
                    variant="cart" />
                </div>
                <div
                  class="absolute top-2 right-2 transition space-y-0.5 flex flex-col p-0.5 dark:bg-white/10 bg-black/10 backdrop-blur border dark:border-white/5 border-black/5 items-center justify-center rounded-full">
                  <div class="dark:bg-white/10 bg-white/50 dark:hover:bg-white/30 hover:bg-white/100 transition-all rounded-full p-0.5 w-5 h-5 flex items-center justify-center">
                    <UIcon size="14" name="i-iconamoon-sign-plus" class="text-black dark:text-white cursor-pointer" @click="increment(product.variation?.node?.databaseId || product.product?.node?.databaseId)" />
                  </div>
                  <span class="text-center text-sm">{{ product.quantity }}</span>
                  <div class="dark:bg-white/10 bg-white/50 dark:hover:bg-white/30 hover:bg-white/100 transition-all rounded-full p-0.5 w-5 h-5 flex items-center justify-center">
                    <UIcon
                      size="14"
                      :name="product.quantity > 1 ? 'i-iconamoon-sign-minus' : 'i-iconamoon-trash-light'"
                      class="text-black dark:text-white cursor-pointer"
                      @click="decrement(product.variation?.node?.databaseId || product.product?.node?.databaseId)" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <!-- 结算 -->
          <div class="flex-1">
            <Checkout />
          </div>
        </div>
        <EmptyCart v-else />
      </Transition>
    </div>
  </div>
</template>
