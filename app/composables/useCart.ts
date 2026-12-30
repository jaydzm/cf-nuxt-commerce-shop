import { push } from 'notivue';

const CART_STORAGE_KEY = 'cart';

// 商品扁平结构（与后端 serializeProduct 对齐）
export interface CartProductLike {
  databaseId: number;
  slug: string;
  sku: string;
  name: string;
  regularPrice: string | number;
  salePrice: string | number;
  price?: string | number;
  stock?: number;
  category?: string;
  image?: { sourceUrl: string };
  variations?: { nodes: Array<{ databaseId: number; image?: { sourceUrl: string } }> };
}

function buildItem(product: CartProductLike, quantity = 1): CartItem {
  const variation = product.variations?.nodes?.[0];
  const image = product.image || variation?.image || { sourceUrl: '' };
  return {
    key: String(product.databaseId),
    quantity,
    product: { node: { name: product.name, slug: product.slug, sku: product.sku } },
    variation: {
      node: {
        databaseId: product.databaseId,
        stockQuantity: product.stock ?? 0,
        regularPrice: product.regularPrice,
        salePrice: product.salePrice,
        image,
      },
      attributes: [{ value: product.category || 'default' }],
    },
  };
}

export const useCart = () => {
  const cart = useState<CartItem[]>('cart', () => []);
  const addToCartButtonStatus = ref<AddBtnStatus>('add');

  const persistCart = () => {
    if (!process.client) return;
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart.value));
  };

  const setCart = (items: CartItem[]) => {
    cart.value = items;
    persistCart();
  };

  const findItem = (variationId: number) => {
    return cart.value.find(item => item.variation?.node?.databaseId === variationId);
  };

  // 纯前端加购：直接传商品对象
  const handleAddToCart = async (product: CartProductLike) => {
    if (!product?.databaseId) return;
    addToCartButtonStatus.value = 'loading';

    try {
      const existing = findItem(product.databaseId);
      if (existing) {
        changeQuantity(existing.key, existing.quantity + 1);
      } else {
        setCart([...cart.value, buildItem(product)]);
      }

      addToCartButtonStatus.value = 'added';
      setTimeout(() => {
        addToCartButtonStatus.value = 'add';
      }, 2000);
    } catch {
      addToCartButtonStatus.value = 'add';
      push.error('加入失败');
    }
  };

  const changeQuantity = (key: string, quantity: number) => {
    const next =
      quantity <= 0
        ? cart.value.filter(item => item.key !== key)
        : cart.value.map(item => (item.key === key ? { ...item, quantity } : item));
    setCart(next);
  };

  const increment = (variationId: number) => {
    const item = findItem(variationId);
    if (!item) return;
    const maxStock = item.variation?.node?.stockQuantity;
    if (typeof maxStock === 'number' && maxStock > 0 && item.quantity >= maxStock) {
      push.error('库存不足');
      return;
    }
    changeQuantity(item.key, item.quantity + 1);
  };

  const decrement = (variationId: number) => {
    const item = findItem(variationId);
    if (!item) return;
    changeQuantity(item.key, item.quantity - 1);
  };

  onMounted(() => {
    if (!process.client) return;
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as CartItem[];
      setCart(Array.isArray(parsed) ? parsed : []);
    } catch {
      setCart([]);
    }
  });

  return {
    cart,
    addToCartButtonStatus,
    handleAddToCart,
    increment,
    decrement,
  };
};
