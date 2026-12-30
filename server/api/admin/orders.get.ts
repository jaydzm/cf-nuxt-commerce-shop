// GET /api/admin/orders
import { requireAdmin } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const rows = await env.DB.prepare('SELECT * FROM orders ORDER BY id DESC').all();
  const orders = (rows.results || []).map(o => ({
    ...o,
    items: (() => { try { return JSON.parse(o.items || '[]'); } catch { return []; } })(),
  }));
  return { orders };
});
