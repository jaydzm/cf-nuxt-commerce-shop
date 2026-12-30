// DELETE /api/admin/products/:id
import { requireAdmin } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const id = Number(getRouterParam(event, 'id'));
  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
  return { ok: true };
});
