// server/routes/robots.txt.ts

export default defineEventHandler(event => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  // 与 sitemap 一致：固定主域名
  const origin = (useRuntimeConfig(event).public.siteUrl as string) || 'https://gushu.fun';
  return `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
});
