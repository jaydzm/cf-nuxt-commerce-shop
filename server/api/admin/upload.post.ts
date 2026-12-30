// POST /api/admin/upload  (multipart: file 原图, file_thumb 可选缩略图, file_detail 可选详情 WebP)  存 R2
import { requireAdmin, imgUrl, thumbUrl, detailUrl } from '~~/server/utils/cf';

const CACHE_CTRL = 'public, max-age=31536000, immutable';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const form = await readMultipartFormData(event);
  const file = form?.find(f => f.name === 'file');
  if (!file || !file.data?.byteLength) throw createError({ statusCode: 400, statusMessage: '未选择图片' });

  const ext = (file.filename || 'img').split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const base = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const key = `products/${base}.${ext}`;
  await env.IMAGES.put(key, file.data, {
    httpMetadata: { contentType: file.type || 'image/jpeg', cacheControl: CACHE_CTRL },
  });

  // 可选缩略图：浏览器端 Canvas 生成 WebP 后随原图一起上传；缺省由增量脚本补齐
  let thumbKey = '';
  const thumbFile = form?.find(f => f.name === 'file_thumb');
  if (thumbFile && thumbFile.data?.byteLength) {
    thumbKey = `products/thumbs/${base}.webp`;
    await env.IMAGES.put(thumbKey, thumbFile.data, {
      httpMetadata: { contentType: 'image/webp', cacheControl: CACHE_CTRL },
    });
  }

  // 可选详情 WebP：浏览器 Canvas 导出；缺省由 gen-detail.mjs 脚本补齐
  let detailKey = '';
  const detailFile = form?.find(f => f.name === 'file_detail');
  if (detailFile && detailFile.data?.byteLength) {
    detailKey = `products/detail/${base}.webp`;
    await env.IMAGES.put(detailKey, detailFile.data, {
      httpMetadata: { contentType: 'image/webp', cacheControl: CACHE_CTRL },
    });
  }

  return { ok: true, key, thumbKey, detailKey, url: imgUrl(key), thumbUrl: thumbKey ? imgUrl(thumbKey) : '', detailUrl: detailKey ? detailUrl(detailKey) : '' };
});
