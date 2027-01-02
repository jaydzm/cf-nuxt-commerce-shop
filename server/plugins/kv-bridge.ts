// server/plugins/kv-bridge.ts
// unstorage 的 cloudflare-kv-binding 驱动只从 globalThis[binding] 或
// globalThis.__env__[binding] 取绑定；而 CF Pages 把绑定挂在 event.context.cloudflare.env。
// 这里在每个请求的最早阶段把 KV 暴露到 globalThis，让 Nitro 的 cache storage 能用上。
// KV 对象本身无状态，跨请求共享是安全的。
export default defineNitroPlugin(nitroApp => {
  nitroApp.hooks.hook('request', event => {
    const ctx = event.context as any;
    const platform = ctx._platform?.cloudflare || ctx.cloudflare;
    const env = platform?.env;
    if (env?.KV && !(globalThis as any).KV) {
      (globalThis as any).KV = env.KV;
    }
  });
});
