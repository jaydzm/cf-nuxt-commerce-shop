// GET /api/sync/product —— 连通性探测，避免浏览器打开/预检被当成 404
export default defineEventHandler(() => {
  return { ok: true, message: 'sync endpoint alive', accept: 'POST' };
});
