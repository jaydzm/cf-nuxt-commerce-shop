// PATCH /api/admin/products/:id
import { requireAdmin, norm } from '~~/server/utils/cf';

export default defineEventHandler(async event => {
  const env = await requireAdmin(event);
  const id = Number(getRouterParam(event, 'id'));
  const b = await readBody(event) as Record<string, unknown>;

  const existing = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
  if (!existing) throw createError({ statusCode: 404, statusMessage: '商品不存在' });

  const merged = {
    slug: norm(b.slug) || existing.slug,
    sku: norm(b.sku) || existing.sku,
    name: norm(b.name) || existing.name,
    category: norm(b.category) || existing.category,
    description: norm(b.description) || existing.description,
    regular_price: b.regular_price != null ? Number(b.regular_price) || 0 : existing.regular_price,
    sale_price: b.sale_price != null ? Number(b.sale_price) || 0 : existing.sale_price,
    image_key: norm(b.image_key) || existing.image_key,
    gallery_keys: norm(b.gallery_keys) || existing.gallery_keys,
    stock: b.stock != null ? Number(b.stock) || 0 : existing.stock,
    status: norm(b.status) || existing.status,
  };

  await env.DB.prepare(
    `UPDATE products SET slug=?, sku=?, name=?, category=?, description=?, regular_price=?, sale_price=?, image_key=?, gallery_keys=?, stock=?, status=? WHERE id=?`
  ).bind(
    merged.slug, merged.sku, merged.name, merged.category, merged.description,
    merged.regular_price, merged.sale_price, merged.image_key, merged.gallery_keys,
    merged.stock, merged.status, id
  ).run();

  return { ok: true };
});
