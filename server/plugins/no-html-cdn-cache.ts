// server/plugins/no-html-cdn-cache.ts
// 让 HTML 页面响应不进入 CDN / Pages 缓存。
//
// 原因：routeRules 里的 swr 会由 Nitro 的 cachedEventHandler 自动写回
// `cache-control: s-maxage=N, stale-while-revalidate`，把 routeRules.headers 里设的 s-maxage=0 顶掉
// （实测线上头永远是 s-maxage=300，怎么改配置都不生效）。
// 而 HTML 一旦被缓存：每次部署都会改名 chunk，缓存中的旧 HTML 仍引用已删除的旧 chunk，
// 用户侧就会出现 JS 404 / 白屏，且 gushu.fun 的 NS 在 DNSPod、不在 CF zone，没法 purge_cache。
//
// 这里在 beforeResponse 阶段（晚于 cache 头写入）强制改写。
// 只改 HTML 文档，不影响 _payload.json（json）与 /api/**；
// Nitro 的 KV 缓存（实测命中 3–5ms）照常工作，速度不受影响。
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook("beforeResponse", (event) => {
    const path = (event.path || "").split("?")[0];
    const isHtmlRoute =
      path === "/" ||
      path === "/categories" ||
      path === "/favorites" ||
      /^\/product\/\d+\/?$/.test(path);

    if (!isHtmlRoute) return;

    const type = getResponseHeader(event, "content-type");
    if (type && !String(type).includes("text/html")) return;

    setResponseHeader(event, "cache-control", "public, no-transform, max-age=0, s-maxage=0");
  });
});
