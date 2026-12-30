// 动态接口与后台页面：强制不进浏览器 / 边缘缓存，避免旧商品列表被留存导致新品不显示
// Cloudflare Pages 的 _headers 规则只作用于静态资源，Function 动态响应需在运行时注入头
export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname;
  if (path.startsWith('/api/') || path === '/admin') {
    setHeader(event, 'Cache-Control', 'no-store, no-cache, must-revalidate');
  }
});
