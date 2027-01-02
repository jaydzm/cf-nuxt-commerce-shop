// server/plugins/timing.ts
// 给经过 Function 的响应加 X-Resp-Time 头，直接读出服务端执行耗时。
// 用途：判断一个页面是不是真的在跑 SSR、缓存有没有命中、静态化能省多少。
// 不影响响应体，也不参与缓存键，纯诊断用。
export default defineNitroPlugin(nitroApp => {
  nitroApp.hooks.hook('request', event => {
    event.context.__t0 = Date.now();
  });

  nitroApp.hooks.hook('beforeResponse', event => {
    const t0 = event.context.__t0;
    if (!t0) return;
    try {
      setHeader(event, 'X-Resp-Time', `${Date.now() - t0}ms`);
    } catch {
      // 响应已发出时忽略
    }
  });
});
