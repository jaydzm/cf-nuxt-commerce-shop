// 部署是独立快照：每次发布都会改名 chunk，旧页面引用的旧文件会 404。
// 这里兜住「点开新页面 → 旧 chunk 已不存在」的场景：静默整页刷新一次，而不是把错误抛给用户。
export default defineNuxtPlugin((nuxtApp) => {
  const KEY = 'chunk-reload-at'

  function reloadOnce(reason: string) {
    try {
      const last = Number(sessionStorage.getItem(KEY) || 0)
      // 10 秒内只允许刷新一次，避免新版本真有问题时无限刷新
      if (Date.now() - last < 10000) return
      sessionStorage.setItem(KEY, String(Date.now()))
    } catch {
      // sessionStorage 不可用（隐私模式）时直接刷新
    }
    if (import.meta.dev) {
      console.warn('[chunk-reload]', reason)
      return
    }
    window.location.reload()
  }

  // Vite 动态 import 失败：最常见于部署后旧 chunk 404
  window.addEventListener('vite:preloadError', (event: Event) => {
    event.preventDefault?.()
    reloadOnce('vite:preloadError')
  })

  // Nuxt 内置的 chunk 错误钩子
  nuxtApp.hook('app:chunkError', ({ error }: any) => {
    reloadOnce(`app:chunkError ${error?.message || ''}`)
  })

  // 路由导航时拉取旧 payload / 旧组件失败
  nuxtApp.$router?.onError?.((error: any) => {
    const msg = String(error?.message || '')
    if (/dynamically imported module|Importing a module script failed|Failed to fetch|prefetch/i.test(msg)) {
      reloadOnce(`router:onError ${msg}`)
    }
  })
})
