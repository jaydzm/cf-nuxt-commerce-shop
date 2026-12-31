# 部署与本地运行说明（Cloudflare 全栈）

本项目已改造为完全跑在 Cloudflare 上的商品站：商品/订单数据存 **D1**，图片存 **R2**，后台登录会话存 **KV**，前端为 Nuxt 4 + Nitro（preset `cloudflare_pages`）。不再依赖 WordPress / WooCommerce / WPGraphQL。

## 技术栈

- 前端：Nuxt 4 + Vue 3 + Tailwind（@nuxt/ui）+ @nuxt/image + i18n + notivue + swiper
- 后端：Nitro server API，直连 D1 / R2 / KV
- 部署：Cloudflare Pages（静态前端 + `_worker.js` 运行 API）

## 目录与绑定

| 用途 | 绑定名 | Cloudflare 资源 | 配置位置 |
| --- | --- | --- | --- |
| 商品/订单数据库 | `DB` | D1 数据库 `commerce-db` | `wrangler.toml` |
| 商品图片 | `IMAGES` | R2 桶 `commerce-images` | `wrangler.toml` |
| 后台登录会话 | `KV` | KV Namespace | `wrangler.toml` |
| 后台密码 | `ADMIN_PASSWORD` | 环境变量 / Secret | 本地 `.dev.vars`；线上 Pages 环境变量 |

## 一、本地运行

> 注意：本地后端绑定（D1/R2/KV）请用 `wrangler pages dev dist`（生产产物模式）验证；`nuxt dev` 在 vite-node 沙箱里 wrangler 代理可能初始化失败，导致接口报「D1 未绑定」。

1. 安装依赖

```bash
pnpm install
```

2. 初始化本地 D1 表（首次或清空本地数据后执行）

```bash
npx wrangler d1 execute commerce-db --local --file=server/db/schema.sql
```

3. 构建产物

```bash
pnpm build
```

4. 本地预览（加载 D1/R2/KV 本地绑定）

```bash
npx wrangler pages dev dist --port 8787
```

打开 http://localhost:8787/ ，后台入口 http://localhost:8787/admin 。

本地后台密码写在 `.dev.vars`：

```
ADMIN_PASSWORD=admin123456
```

## 二、上线 Cloudflare（免费额度）

### 1. 创建资源（Cloudflare 控制台）

- **D1**：新建数据库，命名 `commerce-db`，复制其 **Database ID**。
- **R2**：新建桶，命名 `commerce-images`（免费额度内）。
- **KV**：新建 Namespace，命名 `commerce-session`，复制其 **Namespace ID**。

### 2. 回填 `wrangler.toml`

```toml
[[d1_databases]]
binding = "DB"
database_name = "commerce-db"
database_id = "你的D1_ID"

[[r2_buckets]]
binding = "IMAGES"
bucket_name = "commerce-images"

[[kv_namespaces]]
binding = "KV"
id = "你的KV_ID"
```

### 3. 在线上 D1 建表

```bash
npx wrangler d1 execute commerce-db --remote --file=server/db/schema.sql
```

### 4. 配置后台密码

在 Cloudflare Pages 项目 → Settings → Environment variables，添加：

```
ADMIN_PASSWORD = 一个足够强的密码
```

### 5. 构建并部署

```bash
pnpm build
npx wrangler pages deploy dist --project-name commerce --branch master
```

部署完成后访问 Pages 分配的域名，后台路径 `/admin`。

## 三、功能清单

- 前台：商品列表、分类筛选、关键字搜索、商品详情、图片画廊、收藏（本地存储）、购物车（本地存储）、结账下单。
- 后台 `/admin`：登录鉴权（KV 会话）、商品新增/编辑/删除、图片上传到 R2、订单列表、订单状态变更。
- 数据：商品、订单落 D1；图片落 R2，经 `/img/<key>` 直出。

## 四、接口一览

公开接口：

- `GET /api/products`（search / category / order / after 分页）
- `GET /api/product?slug=&sku=`（含相关推荐）
- `GET /api/categories`
- `GET /api/search?search=`
- `POST /api/checkout`（body: `billing` + `items[]`）

后台接口（需 `Authorization: Bearer <token>`）：

- `POST /api/admin/login` → 返回 token
- `GET /api/admin/products` · `POST /api/admin/products` · `PATCH /api/admin/products/:id` · `DELETE /api/admin/products/:id`
- `GET /api/admin/orders` · `PATCH /api/admin/orders/:id`
- `POST /api/admin/upload`（multipart 图片，返回 R2 key 与 url）

图片直出：`GET /img/<key>`

## 五、本地数据清空

删除 `.wrangler/state` 目录后重新执行第 2 步建表即可。

## 六、域名验证文件（微信 / 搜索引擎）

平台（微信公众平台、百度、Google 等）做域名归属验证时，会要求把指定文件放到**站点根路径**并访问 `https://域名/<文件名>`。

本项目做法（已落地，勿删）：

| 项 | 位置 / 值 |
| --- | --- |
| 文件存放 | `public/` 目录（Nuxt 构建时原样复制到 `dist/` 根） |
| 当前文件 | `public/c2c60a7199855e05c3f19ab1d5dc850f.txt`，内容 `c5f326b0fbf329a45f7ce4d1260522fac903f6a8` |
| 缓存策略 | `nuxt.config.ts` 的 `routeRules` 对该文件设 `Cache-Control: no-cache` |
| 路由 | 自动进入 `dist/_routes.json` 的 `exclude`，由 Pages 静态层直出，不经 Worker |

新增同类验证文件时，三步：

1. 把文件放进 `public/`（文件名、内容严格按平台给的，**不要加换行或 BOM**，字节数应与给定串长度一致）；
2. 在 `nuxt.config.ts` 的 `routeRules` 里追加一行：
   `"/<文件名>": { headers: { "Cache-Control": "no-cache" } },`
3. `pnpm build` → `npx wrangler pages deploy dist --project-name commerce --branch master`。

验证命令：

```bash
curl -s https://www.toptea.top/<文件名>
curl -sI https://www.toptea.top/<文件名> | grep -iE "HTTP/|cache-control|content-type"
```

预期：HTTP 200、`content-type: text/plain`、内容与平台给定串逐字节一致、无重定向。

