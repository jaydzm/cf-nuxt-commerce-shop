// nuxt.config.ts
import pkg from "./package.json";

export default defineNuxtConfig({
  devtools: { enabled: false },

  // 预取策略：只在「鼠标悬停 / 键盘聚焦」时预取，不做进视口就预取。
  // 实测点击后 _payload.json 要 357ms 才回来（SSR 冷启动），这是切换卡顿的主因；
  // hover 预取能提前把 payload 与组件 chunk 拿到，点击时基本秒开。
  // 保持 visibility:false 是为了避免首屏完成后批量预取抢占带宽、也避免旧 chunk 触发 prefetch failed。
  experimental: {
    defaults: {
      nuxtLink: {
        prefetch: true,
        prefetchOn: { visibility: false, interaction: true },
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

  // 图标改为客户端打包（扫描模板里的 i-xxx 用法）：
  // 默认 serverBundle 会在每次跳转时请求 /api/_nuxt_icon/*.json，实测多花 230–260ms 且纯属白等。
  // 图标总共十来个、体积很小，直接进 bundle 更划算。
  icon: {
    clientBundle: {
      scan: true,
      sizeLimitKb: 200,
    },
  },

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
    // 公开商品列表：读多写少，允许短缓存 60 秒（新品最多延迟 1 分钟出现）
    // swr 会把结果落到 KV（见 nitro.storage），因为 gushu.fun 不在 CF zone，s-maxage 对它完全无效。
    // 详情页的环形相关列表走的就是 all=1，这一个请求是页面切换最大的等待来源。
    "/api/products": { swr: 300, headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=1800" } },
    // 图标接口：内容恒定，长缓存，避免每次页面跳转都请求一遍
    "/api/_nuxt_icon/**": { swr: 86400, headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
    // 动态 API：不进浏览器与边缘缓存，避免旧商品列表 / 订单 / 鉴权结果被缓存
    "/api/**": { headers: { "Cache-Control": "no-store" } },
    "/_nuxt/**": { headers: {} },
    "/img/**": { headers: {} },
    // 可读 SSR 页面：只靠 Nitro 的 swr（落 KV，实测 3–5ms 命中）提供速度，不让 CDN 缓存 HTML。
    // 关键教训：一旦让边缘/Pages 缓存 HTML（s-maxage=300/600），每次部署改名 chunk 后，
    // 缓存里的旧 HTML 仍引用已被删除的旧 chunk → JS 404 → 白屏，且 gushu.fun 不在 CF zone 无法 purge。
    // 所以 s-maxage 必须为 0：请求永远进 Function 取当前构建的真实 chunk 名。
    // 浏览器端 max-age 同样为 0，避免本地留存旧 HTML。
    "/": { swr: 300, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=0" } },
    "/categories": { swr: 300, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=0" } },
    // 详情页：同一份 HTML 只与当前构建绑定，同样不能让 CDN 留存
    "/product/**": { swr: 600, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=0" } },
    // 前端状态页 / noindex 页：不进边缘缓存，避免骨架或搜索结果串给其他访客
    "/favorites": { swr: 60, headers: { "Cache-Control": "public, no-transform, max-age=0, s-maxage=0" } },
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
