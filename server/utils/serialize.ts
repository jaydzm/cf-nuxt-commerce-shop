import { imgUrl, thumbUrl, detailUrl, norm } from './cf';

export interface ProductRow {
  id: number;
  slug: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  regular_price: number;
  sale_price: number;
  image_key: string;
  gallery_keys: string;
  stock: number;
  status: string;
  created_at?: string;
}

function galleryKeys(row: ProductRow): string[] {
  if (!row.gallery_keys) return [];
  return row.gallery_keys.split(',').map(k => k.trim()).filter(Boolean);
}

// 序列化成前端组件兼容的（WPGraphQL 形状）扁平结构
export function serializeProduct(row: ProductRow) {
  const gallery = galleryKeys(row);
  const mainImage = row.image_key || gallery[0] || '';
  const price = row.sale_price > 0 ? row.sale_price : row.regular_price;
  const stockStatus = (row.stock ?? 0) > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK';

  return {
    databaseId: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    description: row.description,
    regularPrice: String(row.regular_price ?? 0),
    salePrice: String(row.sale_price ?? 0),
    price: String(price),
    stock: row.stock ?? 0,
    category: row.category,
    status: row.status,
    image: { sourceUrl: imgUrl(mainImage), thumbUrl: thumbUrl(mainImage), detailUrl: detailUrl(mainImage) },
    galleryImages: {
      nodes: gallery.map(k => ({ sourceUrl: imgUrl(k), thumbUrl: thumbUrl(k), detailUrl: detailUrl(k) })),
    },
    allPaStyle: { nodes: [{ name: row.category || '未分类' }] },
    variations: {
      nodes: [
        {
          databaseId: row.id,
          stockStatus,
          stockQuantity: row.stock ?? 0,
          regularPrice: String(row.regular_price ?? 0),
          salePrice: String(row.sale_price ?? 0),
          image: { sourceUrl: imgUrl(mainImage), thumbUrl: thumbUrl(mainImage) },
          attributes: { nodes: [{ value: row.category || 'default' }] },
        },
      ],
    },
  };
}

// 轻量卡片序列化：列表/相关区只渲染一张图，因此只回 id、名称与封面（图集首图优先，回退封面图）
// 不再返回整组图集 URL，避免 110 条商品产生近 90KB 冗余传输
export function serializeCard(row: ProductRow) {
  const gallery = galleryKeys(row);
  const cover = gallery[0] || row.image_key || '';
  return {
    databaseId: row.id,
    name: row.name,
    image: { sourceUrl: imgUrl(cover), thumbUrl: thumbUrl(cover) },
  };
}

export function parseBody<T = Record<string, unknown>>(b: unknown): T {
  return (b || {}) as T;
}
