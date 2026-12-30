// GET /api/categories
import { cfEnv, thumbUrl } from '~~/server/utils/cf';
import type { ProductRow } from '~~/server/utils/serialize';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const rows = await env.DB.prepare(
    `SELECT * FROM products WHERE status = ? ORDER BY category, id DESC`
  ).bind('published').all<ProductRow>();

  const list = rows.results || [];
  const map = new Map<string, ProductRow[]>();
  list.forEach(r => {
    const key = r.category || '未分类';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  });

  // 分类卡片只需要：id、名称、封面图、商品数量；不再下发嵌套的商品全量序列化，避免回源体积膨胀
  const nodes = [...map.entries()].map(([name, items], i) => {
    const cover = items[0];
    const coverKey = cover?.image_key || cover?.gallery_keys?.split(',')[0]?.trim() || '';
    return {
      id: i + 1,
      name,
      image: { sourceUrl: thumbUrl(coverKey) },
      productsCount: items.length,
    };
  });

  return { productCategories: { nodes } };
});
