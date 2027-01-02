// server/routes/sitemap.xml.ts
import { cfEnv } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8');
  // 主域名固定为 siteUrl（gushu.fun），不跟随访问域名，避免同内容多域名重复收录
  const origin = (useRuntimeConfig(event).public.siteUrl as string) || 'https://gushu.fun';
  const env = cfEnv(event);

  const rows = await env.DB
    .prepare("SELECT id FROM products WHERE status = 'published' ORDER BY id DESC")
    .all<{ id: number }>();

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${origin}/</loc></url>`,
    `  <url><loc>${origin}/categories</loc></url>`,
  ];
  for (const row of rows.results || []) {
    body.push(`  <url><loc>${origin}/product/${row.id}</loc></url>`);
  }
  body.push('</urlset>');
  return body.join('\n');
});
