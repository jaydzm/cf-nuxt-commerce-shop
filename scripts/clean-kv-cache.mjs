// scripts/clean-kv-cache.mjs
// 清理 KV 里的页面 / payload / 图标缓存，只删 nitro: 与 nuxt: 前缀，保留 session:、sync:、mail:。
//
// 为什么必须做：Nitro 的 swr 缓存落在 KV（HTML 也是），部署后 chunk 名会变，
// 若 KV 里还留着旧 HTML，它会引用已被新部署删除的旧 chunk → JS 404 / 白屏。
// 线上主域 gushu.fun 的 NS 在 DNSPod、不在 CF zone，purge_cache 清不到这一层，只能直接删 KV 键。
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
const KEY = process.env.CLOUDFLARE_API_KEY;
const EMAIL = process.env.CLOUDFLARE_EMAIL;
const NS = process.env.KV_NAMESPACE_ID || 'ee5f9347a3024f2ca8ef8468a893d85f';

if (!ACCOUNT || !KEY || !EMAIL) {
  console.error('缺少 CLOUDFLARE_EMAIL / CLOUDFLARE_API_KEY / CLOUDFLARE_ACCOUNT_ID');
  process.exit(1);
}

const H = {
  'X-Auth-Email': EMAIL,
  'X-Auth-Key': KEY,
  'Content-Type': 'application/json',
};
const base = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/storage/kv/namespaces/${NS}`;

let all = [];
let cursor = '';
do {
  const u = `${base}/keys?limit=1000${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
  const r = await (await fetch(u, { headers: H })).json();
  if (!r.success) { console.error('列举失败', r.errors); process.exit(1); }
  all.push(...(r.result || []).map(k => k.name));
  cursor = r.result_info?.cursor || '';
} while (cursor);

const targets = all.filter(k => k.startsWith('nitro:') || k.startsWith('nuxt:'));
if (!targets.length) { console.log('KV 无页面缓存需要清理'); process.exit(0); }

let deleted = 0;
for (let i = 0; i < targets.length; i += 200) {
  const chunk = targets.slice(i, i + 200);
  const d = await (await fetch(`${base}/bulk`, { method: 'DELETE', headers: H, body: JSON.stringify(chunk) })).json();
  if (d.success) deleted += chunk.length;
  else console.error('批量删除失败', JSON.stringify(d.errors).slice(0, 200));
}
console.log(`KV 页面缓存已清理：${deleted}/${targets.length}（保留 session/sync/mail）`);
