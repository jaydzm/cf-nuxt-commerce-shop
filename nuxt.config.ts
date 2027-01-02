// nuxt.config.ts
import pkg from "./package.json";

export default defineNuxtConfig({
  devtools: { enabled: false },

  // 关闭「进视口就预取」：首页商品链接多，默认策略会在首屏完成后把详情页组件(68KB)与其它页样式全拉下来，
  // 在大陆弱网下与图片抢带宽。改为只有鼠标悬停/键盘聚焦时才预取，点击时通常已就绪。
  experimental: {
    defaults: {
      nuxtLink: {
        prefetch: false,
      },
    },
  },

  // 关闭样式内联：组件级 <style> 全部抽到外部 CSS，与已有样式合并成唯一一个 CSS 文件，
  // HTML 里不再残留任何 <style> 块。
  features: {
    inlineStyles: false,
  },

  // 去掉 CSS 代码分割：全站样式合并为单个文件，请求数从 2 降到 1。
  // 各页面本来都依赖 entry.css，合并后详情页只多几百字节，但少一次往返。
  // 所有模块强制合并为单个 chunk：JS 请求数降到 1
  vite: {
    build: {
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          manualChunks: () => "all",
        },
      },
    },
  },

  modules: ["@vueuse/nuxt", "@nuxt/ui", "@nuxt/image", "notivue/nuxt"],

  notivue: {
    position: "top-center",
    limit: 3,
    notifications: { global: { duration: 3000 } },
  },

  css: ["notivue/notification.css", "notivue/animations.css"],

  runtimeConfig: {
    public: {
      version: pkg.version,
      // 固定站点绝对地址：CF Pages 上 useRequestURL() 取到 localhost，canonical 必须用它
      siteUrl: "https://gushu.fun",
    },
  },

  routeRules: {
    // 公开商品列表：读多写少，允许边缘短缓存 60 秒（新品最多延迟 1 分钟出现）
    "/api/products": { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=600" } },
    // 动态 API：不进浏览器与边缘缓存，避免旧商品列表 / 订单 / 鉴权结果被缓存
    "/api/**": { headers: { "Cache-Control": "no-store" } },
    "/_nuxt/**": { headers: {} },
    "/img/**": { headers: {} },
    // 可读 SSR 页面：边缘短缓存 60s + SWR 兜底。
    // 关键：浏览器端 max-age 必须为 0——每次部署都会改名 chunk，
    // 浏览器若长期本地缓存 HTML，就会引用已不存在的旧 chunk，出现 404 / prefetch failed。
    // 边缘仍靠 s-maxage 承担回源压力，浏览器只做一次 304 校验。
    "/": { swr: 300, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=300, stale-while-revalidate=3600" } },
    "/categories": { swr: 300, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=300, stale-while-revalidate=3600" } },
    // 详情页内容由主商品决定、相对稳定，给更长边缘缓存；改商品内容后需 purge
    "/product/**": { swr: 600, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=600, stale-while-revalidate=3600" } },
    // 前端状态页 / noindex 页：不进边缘缓存，避免骨架或搜索结果串给其他访客
    "/favorites": { swr: 60, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=60, stale-while-revalidate=300" } },
    "/cart": { headers: { "Cache-Control": "no-store" } },
    "/search": { headers: { "Cache-Control": "no-store" } },
    // 后台页面：不缓存，避免旧后台壳子/商品列表被边缘或浏览器留存
    "/admin": { headers: { "Cache-Control": "no-store" } },
    // 根目录域名验证文件（微信 / 搜索引擎等）：可缓存但必须每次回源校验，
    // 避免边缘留存旧内容或旧 404，导致平台复验失败。新增同类验证文件时在此追加一行。
    "/c2c60a7199855e05c3f19ab1d5dc850f.txt": { headers: { "Cache-Control": "no-cache" } },
    "/d5aee37a02807412455a47182cbd8e3c.txt": { headers: { "Cache-Control": "no-cache" } },
    // 兜底：不带 no-transform，避免抑制 JS/CSS 静态资源的传输压缩
    "/**": { headers: { "Cache-Control": "public" } },
  },

  app: {
    head: {
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      ],
    },
  },

  nitro: {
    preset: "cloudflare_pages",
    // Nitro 的 SWR/ISR 需要一个真实的后端存储，CF preset 默认没配，
    // 导致 routeRules 的 swr 只设响应头、不真正缓存（实测每请求都跑完整 SSR）。
    // 这里挂到已有的 KV：缓存 key 自带 cache: 前缀，与会话 session: / sync: 互不影响。
    storage: {
      cache: {
        driver: "cloudflare-kv-binding",
        binding: "KV",
      },
    },
  },

  compatibilityDate: "2025-01-01",
});
