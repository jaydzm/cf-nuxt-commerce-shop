// GET /api/search?search=
import { cfEnv, norm } from '~~/server/utils/cf';
import { serializeProduct, type ProductRow } from '~~/server/utils/serialize';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const q = getQuery(event) as { search?: string };
  const search = norm(q.search);

  const rows = await env.DB.prepare(
    `SELECT * FROM products WHERE status = ? AND (name LIKE ? OR description LIKE ? OR category LIKE ?) ORDER BY id DESC LIMIT 21`
  ).bind('published', `%${search}%`, `%${search}%`, `%${search}%`).all<ProductRow>();

  return { products: { nodes: (rows.results || []).map(serializeProduct) } };
});
