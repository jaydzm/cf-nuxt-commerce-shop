// GET /api/product?id= （兼容 slug=）
import { cfEnv, norm } from '~~/server/utils/cf';
import { serializeProduct, type ProductRow } from '~~/server/utils/serialize';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const q = getQuery(event) as { id?: string; slug?: string; sku?: string };
  const id = Number(norm(q.id));
  const slug = norm(q.slug);

  let row: ProductRow | undefined;
  if (id) {
    row = await env.DB.prepare('SELECT * FROM products WHERE status = ? AND id = ?')
      .bind('published', id).first<ProductRow>();
  }
  if (!row && slug) {
    row = await env.DB.prepare('SELECT * FROM products WHERE status = ? AND slug = ?')
      .bind('published', slug).first<ProductRow>();
  }
  if (!row) throw createError({ statusCode: 404, statusMessage: '商品不存在' });

  const product = serializeProduct(row);

  // 相关商品由前端并行拉取 /api/products，主产品接口只返回自身，保持响应轻量
  return { product: { ...product, related: { nodes: [] } } };
});
