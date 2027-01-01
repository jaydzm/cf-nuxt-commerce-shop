// CF 绑定与鉴权工具（D1 / R2 / KV）
import type { H3Event } from 'h3';

export interface CFBindings {
  DB: D1Database;
  IMAGES: R2Bucket;
  KV: KVNamespace;
  ADMIN_PASSWORD?: string;
  SYNC_TOKEN?: string;
  MAIL_API_KEY?: string;
  MAIL_FROM?: string;
  MAIL_TO?: string;
}

export function cfEnv(event: H3Event): CFBindings {
  const platform = event.context._platform?.cloudflare || event.context.cloudflare || {};
  const env = (platform.env || globalThis.__env__ || process.env) as CFBindings;
  if (!env.DB) throw createError({ statusCode: 500, statusMessage: 'D1 未绑定' });
  return env;
}

export async function requireAdmin(event: H3Event): Promise<CFBindings> {
  const env = cfEnv(event);
  const auth = getHeader(event, 'authorization') || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token) throw createError({ statusCode: 401, statusMessage: '未登录' });
  const ok = await env.KV.get(`session:${token}`);
  if (!ok) throw createError({ statusCode: 401, statusMessage: '登录已失效' });
  return env;
}

// 第三方（Woo Webhook）推送专用静态密钥校验，不依赖浏览器会话
export function verifySyncToken(event: H3Event): CFBindings {
  const env = cfEnv(event);
  const expected = env.SYNC_TOKEN || '';
  if (!expected) throw createError({ statusCode: 500, statusMessage: '同步密钥未配置' });
  const query = getQuery(event) as Record<string, string | undefined>;
  const token =
    getHeader(event, 'x-sync-token') ||
    (getHeader(event, 'authorization') || '').replace(/^Bearer\s+/i, '') ||
    norm(query.token);
  if (!token || token !== expected) throw createError({ statusCode: 401, statusMessage: '同步鉴权失败' });
  return env;
}

export function norm(v: unknown): string {
  return v == null ? '' : String(v);
}

// 图片独立 CDN 域名（走 Cloud Connector + 灰云 CNAME 的优选入口，直读 R2，不经过 Pages Function 中转）
// 链路：img2.toptea.top(灰云CNAME) → opt.gushu.fun(A→优选IP) → Cloud Connector → R2 桶
// 换优选 IP 只需改 opt.gushu.fun 的 A 记录，这里不用动；整体失效时回滚成 https://img.toptea.top 即可
export const IMG_BASE = 'https://img2.toptea.top';

// 把 R2 图片 key 转成前端可访问 URL
export function imgUrl(key: string): string {
  return key ? `${IMG_BASE}/${key}` : '';
}

// 由原图 key 派生缩略图 key：products/abc.jpeg → products/thumbs/abc.webp（统一 WebP，宽 500）
export function thumbKey(key: string): string {
  if (!key) return '';
  const i = key.lastIndexOf('/');
  const dir = i >= 0 ? key.slice(0, i) : '';
  const file = i >= 0 ? key.slice(i + 1) : key;
  const base = file.replace(/\.[^.]+$/, '');
  return dir ? `${dir}/thumbs/${base}.webp` : `thumbs/${base}.webp`;
}

// 缩略图前端 URL（列表卡片用），原图 URL 仍走 imgUrl
export function thumbUrl(key: string): string {
  return key ? `${IMG_BASE}/${thumbKey(key)}` : '';
}

// 详情图集派生图：products/<base>.jpeg → products/detail/<base>.webp（宽不放大，WebP q75）
export function detailKey(key: string): string {
  if (!key) return '';
  const i = key.lastIndexOf('/');
  const dir = i >= 0 ? key.slice(0, i) : '';
  const file = i >= 0 ? key.slice(i + 1) : key;
  const base = file.replace(/\.[^.]+$/, '');
  return dir ? `${dir}/detail/${base}.webp` : `detail/${base}.webp`;
}

// 详情图集前端 URL；缺失时前端回退原图 sourceUrl
export function detailUrl(key: string): string {
  return key ? `${IMG_BASE}/${detailKey(key)}` : '';
}
