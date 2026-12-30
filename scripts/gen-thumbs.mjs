// 生成/补齐 R2 列表缩略图：原图 products/<file> → products/thumbs/<base>.webp，宽 500px，统一 WebP q72
// 可重复运行：已存在的 webp thumb 自动跳过，覆盖 Woo 推送/后台新发的产品图。
// 用法：node scripts/gen-thumbs.mjs
import { createRequire } from 'module';
// sharp 仅本地脚本使用，不进 CF worker 打包；优先项目 node_modules，回退临时目录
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
const MAX_W = 500;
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
    const arr = data.result || [];
    out.push(...arr);
    cursor = data.result_info?.cursor || '';
  } while (cursor);
  return out;
}

function thumbKeyOf(key) {
  const i = key.lastIndexOf('/');
  const dir = i >= 0 ? key.slice(0, i) : '';
  const file = i >= 0 ? key.slice(i + 1) : key;
  const base = file.replace(/\.[^.]+$/, '');
  return dir ? `${dir}/thumbs/${base}.webp` : `thumbs/${base}.webp`;
}

function contentTypeOf() {
  return 'image/webp';
}

async function buildThumb(buf) {
  const img = sharp(buf).resize({ width: MAX_W, withoutEnlargement: true });
  return img.webp({ quality: 72 }).toBuffer();
}

async function getObj(key) {
  const resp = await fetch(`${BASE}/${enc(key)}`, { headers: HEADERS });
  if (!resp.ok) throw new Error(`get ${resp.status} ${key}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function putObj(key, buf, contentType) {
  const resp = await fetch(`${BASE}/${enc(key)}`, {
    method: 'PUT',
    headers: { ...HEADERS, 'Content-Type': contentType, 'Cache-Control': 'public, max-age=31536000, immutable' },
    body: buf,
  });
  if (!resp.ok) throw new Error(`put ${resp.status} ${key}: ${await resp.text()}`);
}

async function main() {
  const objs = await listAll();
  const existThumbs = new Set(objs.filter(o => /\/thumbs\//.test(o.key)).map(o => o.key));
  const originals = objs
    .map(o => o.key)
    .filter(k => k.startsWith('products/') && !/\/thumbs\//.test(k) && !/\/detail\//.test(k));

  const todo = originals.filter(k => !existThumbs.has(thumbKeyOf(k)));
  console.log(`原图 ${originals.length}，已存在 thumb ${existThumbs.size}，待处理 ${todo.length}`);

  let done = 0, ok = 0, skip = 0, fail = 0;
  const fails = [];

  async function worker(queue) {
    while (queue.length) {
      const key = queue.shift();
      try {
        const buf = await getObj(key);
        const thumb = await buildThumb(buf, key);
        await putObj(thumbKeyOf(key), thumb, contentTypeOf(key));
        ok++;
      } catch (e) {
        fail++;
        fails.push({ key, err: String(e.message || e) });
      } finally {
        done++;
        if (done % 40 === 0 || done === todo.length) console.log(`进度 ${done}/${todo.length} 成功 ${ok} 失败 ${fail}`);
      }
    }
  }

  const queue = [...todo];
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

  console.log(`完成：成功 ${ok}，失败 ${fail}，跳过(已存在) ${skip}`);
  if (fails.length) {
    console.log('失败清单：', JSON.stringify(fails.slice(0, 20), null, 2));
    process.exit(2);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
