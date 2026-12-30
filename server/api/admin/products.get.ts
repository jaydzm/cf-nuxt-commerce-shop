// GET /api/admin/products （后台，含下架）
import { requireAdmin } from '~~/server/utils/cf';
import { serializeProduct, type ProductRow } from '~~/server/utils/serialize';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const rows = await env.DB.prepare(
    `SELECT * FROM products ORDER BY id DESC`
  ).all<ProductRow>();
  return { products: (rows.results || []).map(serializeProduct) };
});
