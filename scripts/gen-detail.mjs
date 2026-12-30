// 生成/补齐 R2 详情图集 WebP：原图 products/<base>.<ext> → products/detail/<base>.webp，宽不放大、WebP q75
// 可重复运行：已存在的 detail 自动跳过，覆盖 Woo 推送/后台新发的产品图。
// 用法：node scripts/gen-detail.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let sharp;
for (const p of ['sharp', '/tmp/thumbdir/node_modules/sharp']) {
  try { sharp = require(p); break; } catch {}
}
if (!sharp) { console.error('未找到 sharp：先在 /tmp/thumbdir 执行 npm install sharp'); process.exit(1); }

const EMAIL = process.env.CLOUDFLARE_EMAIL;
const KEY = process.env.CLOUDFLARE_API_KEY;
const ACC = process.env.CLOUDFLARE_ACCOUNT_ID;
const BUCKET = process.env.R2_BUCKET || 'commerce-images-apac';
const QUALITY = 75;
const CONCURRENCY = 6;

if (!EMAIL || !KEY || !ACC) {
  console.error('缺少 CLOUDFLARE_EMAIL / CLOUDFLARE_API_KEY / CLOUDFLARE_ACCOUNT_ID');
  process.exit(1);
}

const BASE = `https://api.cloudflare.com/client/v4/accounts/${ACC}/r2/buckets/${BUCKET}/objects`;
const HEADERS = { 'X-Auth-Email': EMAIL, 'X-Auth-Key': KEY };

const enc = k => k.split('/').map(encodeURIComponent).join('/');

async function listAll() {
  const out = [];
  let cursor = '';
  do {
    const sep = cursor ? '&cursor=' + encodeURIComponent(cursor) : '';
    const resp = await fetch(`${BASE}?per_page=1000${sep}`, { headers: HEADERS });
    if (!resp.ok) throw new Error(`list ${resp.status} ${await resp.text()}`);
    const data = await resp.json();
    out.push(...(data.result || []));
    cursor = data.result_info?.cursor || '';
  } while (cursor);
  return out;
}

// products/<base>.jpeg → products/detail/<base>.webp
function detailKeyOf(key) {
  const i = key.lastIndexOf('/');
  const dir = i >= 0 ? key.slice(0, i) : '';
  const file = i >= 0 ? key.slice(i + 1) : key;
  const base = file.replace(/\.[^.]+$/, '');
  return dir ? `${dir}/detail/${base}.webp` : `detail/${base}.webp`;
}

async function buildDetail(buf) {
  // 宽度不放大，仅转 WebP 适度降质，体积约为原 JPEG 的 60%
  return sharp(buf).resize({ withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer();
}

async function getObj(key) {
  const resp = await fetch(`${BASE}/${enc(key)}`, { headers: HEADERS });
  if (!resp.ok) throw new Error(`get ${resp.status} ${key}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function putObj(key, buf) {
  const resp = await fetch(`${BASE}/${enc(key)}`, {
    method: 'PUT',
    headers: { ...HEADERS, 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
    body: buf,
  });
  if (!resp.ok) throw new Error(`put ${resp.status} ${key}: ${await resp.text()}`);
}

async function main() {
  const objs = await listAll();
  const existDetail = new Set(objs.filter(o => /\/detail\//.test(o.key)).map(o => o.key));
  const originals = objs
    .map(o => o.key)
    .filter(k => k.startsWith('products/') && !/\/thumbs\//.test(k) && !/\/detail\//.test(k));

  const todo = originals.filter(k => !existDetail.has(detailKeyOf(k)));
  console.log(`原图 ${originals.length}，已存在 detail ${existDetail.size}，待处理 ${todo.length}`);

  let done = 0, ok = 0, fail = 0;
  const fails = [];

  async function worker(queue) {
    while (queue.length) {
      const key = queue.shift();
      try {
        const buf = await getObj(key);
        const detail = await buildDetail(buf);
        await putObj(detailKeyOf(key), detail);
        ok++;
      } catch (e) {
        fail++;
        fails.push({ key, err: String(e.message || e) });
      } finally {
        done++;
        if (done % 20 === 0 || done === todo.length) console.log(`进度 ${done}/${todo.length} 成功 ${ok} 失败 ${fail}`);
      }
    }
  }

  const queue = [...todo];
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

  console.log(`完成：成功 ${ok}，失败 ${fail}`);
  if (fails.length) {
    console.log('失败清单：', JSON.stringify(fails.slice(0, 20), null, 2));
    process.exit(2);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
