// GET /img/:key  从 R2 直出
import { cfEnv } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const key = (event.context.params?.key || '').replace(/^\/+/, '');
  if (!key) throw createError({ statusCode: 400, statusMessage: '缺少图片 key' });

  const obj = await env.IMAGES.get(key);
  if (!obj) throw createError({ statusCode: 404, statusMessage: '图片不存在' });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(obj.body, { headers });
});
