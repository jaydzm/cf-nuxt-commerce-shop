// 站点绝对地址（canonical / og:url 用）
// 不用 useRequestURL()：在 Cloudflare Pages 上它取到的是 http://localhost，
// 会把 canonical 写成 http://localhost/product/xxx，导致搜索引擎收录错误。
export function useSiteOrigin(): string {
  const cfg = useRuntimeConfig();
  return (cfg.public.siteUrl as string) || 'https://toptea.top';
}

export function useCanonicalUrl(): string {
  const route = useRoute();
  return `${useSiteOrigin()}${route.path}`;
}
