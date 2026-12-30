// POST /api/admin/products
import { requireAdmin, norm } from '~~/server/utils/cf';

function slugify(name: string, fallback: string): string {
  const base = (name || fallback)
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || fallback;
}

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const b = await readBody(event) as Record<string, unknown>;

  const name = norm(b.name);
  if (!name) throw createError({ statusCode: 400, statusMessage: '名称必填' });
  const slug = norm(b.slug) || slugify(name, `p${Date.now()}`);
  const sku = norm(b.sku) || slug;

  await env.DB.prepare(
    `INSERT INTO products (slug, sku, name, category, description, regular_price, sale_price, image_key, gallery_keys, stock, status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    slug, sku, name, norm(b.category), norm(b.description),
    Number(b.regular_price) || 0, Number(b.sale_price) || 0,
    norm(b.image_key), norm(b.gallery_keys), Number(b.stock) || 0,
    norm(b.status) || 'published'
  ).run();

  return { ok: true, slug };
});
