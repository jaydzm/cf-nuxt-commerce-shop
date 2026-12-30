// POST /api/admin/login  { password }
import { cfEnv, norm } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const body = await readBody(event) as { password?: string };
  const password = norm(body.password);
  const expected = env.ADMIN_PASSWORD || 'admin123456';

  if (password !== expected) {
    throw createError({ statusCode: 401, statusMessage: '密码错误' });
  }

  const token = crypto.randomUUID().replace(/-/g, '');
  await env.KV.put(`session:${token}`, '1', { expirationTtl: 86400 });
  return { ok: true, token };
});
