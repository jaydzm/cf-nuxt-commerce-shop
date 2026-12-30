const defaultUserDetails = (): CheckoutUserDetails => ({
  email: '',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
  address1: '',
});

export const useCheckout = () => {
  const { cart } = useCart();
  const order = useState<CheckoutOrder | null>('order', () => null);
  const userDetails = useState<CheckoutUserDetails>('userDetails', defaultUserDetails);
  const checkoutStatus = ref<CheckoutStatus>('order');

  const clearCart = () => {
    cart.value = [];
    if (!process.client) return;
    localStorage.setItem('cart', JSON.stringify(cart.value));
  };

  const handleCheckout = async () => {
    if (checkoutStatus.value !== 'order') return;
    checkoutStatus.value = 'processing';

    try {
      const items = cart.value.map(item => {
        const node = item.variation?.node;
        const regular = parseFloat(String(node?.regularPrice)) || 0;
        const sale = parseFloat(String(node?.salePrice)) || 0;
        const price = sale > 0 && sale < regular ? sale : regular;
        return {
          sku: item.product?.node?.sku || '',
          name: item.product?.node?.name || '',
          image: node?.image?.sourceUrl || '',
          price,
          quantity: item.quantity || 1,
        };
      });

      const response = await $fetch<CheckoutResponse>('/api/checkout', {
        method: 'POST',
        body: {
          billing: { ...userDetails.value },
          items,
        },
      });

      clearCart();
      order.value = response.checkout?.order ?? null;
    } finally {
      checkoutStatus.value = 'order';
    }
  };

  return {
    order,
    userDetails,
    checkoutStatus,
    handleCheckout,
  };
};
