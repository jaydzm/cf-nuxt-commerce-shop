// 动态接口与后台页面：默认不进浏览器 / 边缘缓存，避免旧商品列表被留存导致新品不显示
// Cloudflare Pages 的 _headers 规则只作用于静态资源，Function 动态响应需在运行时注入头
// 例外：/api/products（公开商品列表，读多写少）允许边缘短缓存 60 秒，新品最多延迟 1 分钟出现
export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname;
  if (path === '/api/products') {
    setHeader(event, 'Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600');
    return;
  }
  if (path.startsWith('/api/') || path === '/admin') {
    setHeader(event, 'Cache-Control', 'no-store, no-cache, must-revalidate');
  }
});
