// GET /api/products?search=&category=&order=&field=&after=
import { cfEnv, norm } from '~~/server/utils/cf';
import { serializeProduct, serializeCard, type ProductRow } from '~~/server/utils/serialize';

const SIZE = 21;

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const q = getQuery(event) as Record<string, string | undefined>;
  const search = norm(q.search);
  const category = norm(q.category);
  const order = norm(q.order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const all = norm(q.all) === '1';

  let page = 1;
  if (q.after) {
    try { page = Number(Buffer.from(q.after, 'base64').toString()) || 1; } catch { page = 1; }
  }

  const where: string[] = ["status = 'published'"];
  const params: unknown[] = [];
  if (search) {
    where.push('(name LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) { where.push('category = ?'); params.push(category); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = `ORDER BY created_at ${order}, id ${order}`;

  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM products ${whereSql}`).bind(...params).first<{ n: number }>();
  // all=1 只服务详情页的环形相关列表：一次拉 500 条会让单次查询/序列化成本极高
  // （实测缓存失效后单次要 3.4s）。环形只需够滚若干屏，120 条已经是 20 批。
  const limit = all ? 120 : SIZE;
  const offset = all ? 0 : (page - 1) * SIZE;
  const rows = await env.DB.prepare(
    `SELECT * FROM products ${whereSql} ${orderSql} LIMIT ? OFFSET ?`
  ).bind(...params, limit, offset).all<ProductRow>();

  const nodes = (rows.results || []).map(all ? serializeCard : serializeProduct);
  const totalCount = total?.n || 0;
  const hasNextPage = all ? false : page * SIZE < totalCount;
  const nextCursor = hasNextPage ? Buffer.from(String(page + 1)).toString('base64') : null;

  return {
    products: {
      nodes,
      pageInfo: { hasNextPage, endCursor: nextCursor },
    },
  };
});
