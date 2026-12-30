// PATCH /api/admin/orders/:id  { status }
import { requireAdmin, norm } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const id = Number(getRouterParam(event, 'id'));
  const b = await readBody(event) as { status?: string };
  await env.DB.prepare('UPDATE orders SET status = ? WHERE id = ?')
    .bind(norm(b.status) || 'pending', id).run();
  return { ok: true };
});
