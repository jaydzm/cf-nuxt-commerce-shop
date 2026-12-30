// POST /api/sync/product —— WooCommerce 新产品推送接收端
// 鉴权：Header X-Sync-Token（或 Authorization: Bearer <SYNC_TOKEN>）
// 仅新建：按 sku（缺省 slug）匹配，已存在则跳过，不覆盖。图片转存 R2。
// 缩略图：优先取 Woo 现成的 woocommerce_thumbnail（300px 封面），不再本地压缩；取不到则留空，前端回退原图。
import { verifySyncToken, norm } from '~~/server/utils/cf';

function slugify(name: string, fallback: string): string {
  const base = (name || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || fallback;
}

function extFromUrl(url: string): string {
  const clean = (url || '').split('?')[0].split('#')[0];
  const e = clean.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || '';
  return ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(e) ? e : 'jpg';
}

function extFromType(type: string, url: string): string {
  if (type.includes('webp')) return 'webp';
  if (type.includes('png')) return 'png';
  if (type.includes('gif')) return 'gif';
  return extFromUrl(url);
}

async function fetchImageBuf(url: string): Promise<{ buf: ArrayBuffer; type: string } | null> {
  try {
    const resp = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!resp.ok) return null;
    const type = resp.headers.get('content-type') || '';
    if (!type.startsWith('image/')) return null;
    const buf = await resp.arrayBuffer();
    if (!buf.byteLength) return null;
    return { buf, type };
  } catch {
    return null;
  }
}

// 下载原图存 R2；CF isolate 内不能转 WebP，缩略图留空，由本地 scripts/gen-thumbs.mjs 事后统一补 WebP
async function storeImage(
  env: ReturnType<typeof verifySyncToken>,
  img: Record<string, any>,
): Promise<{ imageKey: string; thumbKey: string }> {
  const src = norm(img?.src);
  if (!src) return { imageKey: '', thumbKey: '' };
  const main = await fetchImageBuf(src);
  if (!main) return { imageKey: '', thumbKey: '' };

  const base = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const ext = extFromType(main.type, src);
  const imageKey = `products/${base}.${ext}`;
  await env.IMAGES.put(imageKey, main.buf, { httpMetadata: { contentType: main.type, cacheControl: 'public, max-age=31536000, immutable' } });

  return { imageKey, thumbKey: '' };
}

export default defineEventHandler(async event => {
  const env = verifySyncToken(event);
  const rawText = await readRawBody(event, 'utf-8');
  let raw: any = {};
  const ctype = getHeader(event, 'content-type') || '';
  if (rawText) {
    if (ctype.includes('urlencoded')) {
      const sp = new URLSearchParams(rawText);
      sp.forEach((v, k) => { raw[k] = v; });
    } else {
      try { raw = JSON.parse(rawText); } catch { raw = { _raw: rawText.slice(0, 500) }; }
    }
  }
  // Woo 首次保存为 Active 时会发 form 编码 ping：webhook_id=<id>，直接回 200，不当产品处理
  if (raw?.webhook_id) return { ok: true, ping: true, webhookId: String(raw.webhook_id) };

  // 兼容包装结构：{ product: {...} } / { data: {...} } / { post: {...} }
  const b: Record<string, any> = raw?.product || raw?.data || raw?.post || raw || {};

  const name = norm(b.name || b.title || b.post_title);
  if (!name) {
    // 记录原始推送内容到 KV，便于排查 Woo 实际格式
    try { await env.KV.put('sync:last-payload', rawText?.slice(0, 2000) || ''); } catch {}
    throw createError({
      statusCode: 400,
      statusMessage: `名称必填；收到字段: ${Object.keys(raw || {}).join(',') || '(空)'}`,
    });
  }

  const sku = norm(b.sku) || slugify(name, `p${Date.now()}`);
  const slug = norm(b.slug) || slugify(name, sku);
  const category = norm(b.categories?.[0]?.name || b.category);
  const description = norm(b.description ?? b.short_description);
  const regularPrice = Number(b.regular_price) || 0;
  const salePrice = Number(b.sale_price) || 0;
  const stock = Number(b.stock_quantity ?? b.stock) || 0;
  const status = norm(b.status) === 'draft' ? 'draft' : 'published';

  // 幂等：已存在（按 sku，缺省 slug）则跳过，仅推送新产品
  const exist = await env.DB.prepare('SELECT id FROM products WHERE sku = ? OR slug = ?')
    .bind(sku, slug).first<{ id: number }>();
  if (exist) return { ok: true, skipped: true, reason: '已存在', id: exist.id };

  // 图片转存 R2：主图第一张，其余入图集；image.id 用于取 Woo 现成封面尺寸
  const images: Array<Record<string, any>> = Array.isArray(b.images) ? b.images : [];
  // 镜像原始图片字段，便于排查 webhook 实际结构（是否带 id / srcset）
  try { await env.KV.put('sync:last-images', JSON.stringify(images).slice(0, 2000)); } catch {}

  const keys: string[] = [];
  let thumbCount = 0;
  for (const im of images) {
    const { imageKey, thumbKey } = await storeImage(env, im);
    if (imageKey) {
      keys.push(imageKey);
      if (thumbKey) thumbCount++;
    }
  }
  const imageKey = keys[0] || '';
  const galleryKeys = keys.slice(1).join(',');

  await env.DB.prepare(
    `INSERT INTO products (slug, sku, name, category, description, regular_price, sale_price, image_key, gallery_keys, stock, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    slug, sku, name, category, description,
    regularPrice, salePrice, imageKey, galleryKeys, stock, status
  ).run();

  return { ok: true, skipped: false, slug, imageKey, galleryKeys, imageCount: keys.length, thumbCount };
});
