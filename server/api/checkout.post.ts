// POST /api/checkout  { billing: {...}, items: [...] }
import { cfEnv, norm } from '~~/server/utils/cf';
import { notifyOrderCreated } from '~~/server/utils/mail';

export default defineEventHandler(async event => {
  const env = cfEnv(event);
  const body = await readBody(event) as {
    billing?: Record<string, string>;
    items?: Array<{ sku?: string; name?: string; price?: number; quantity?: number; image?: string }>;
  };

  const billing = body.billing || {};
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length) throw createError({ statusCode: 400, statusMessage: '购物车为空' });

  let total = 0;
  const safeItems = items.map(it => {
    const price = Number(it.price) || 0;
    const quantity = Number(it.quantity) || 1;
    total += price * quantity;
    return {
      sku: norm(it.sku),
      name: norm(it.name),
      image: norm(it.image),
      price,
      quantity,
    };
  });

  const orderNumber = 'TC' + Date.now().toString().slice(-8);
  const now = new Date().toLocaleString('zh-CN', { hour12: false });

  await env.DB.prepare(
    `INSERT INTO orders (order_number, email, first_name, last_name, phone, city, address, items, total, status)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    orderNumber,
    norm(billing.email), norm(billing.firstName), norm(billing.lastName),
    norm(billing.phone), norm(billing.city), norm(billing.address1),
    JSON.stringify(safeItems), Number(total.toFixed(2)), 'pending'
  ).run();

  // 新订单邮件通知（未配置邮件服务则静默跳过）
  await notifyOrderCreated(env, {
    orderNumber,
    email: norm(billing.email),
    firstName: norm(billing.firstName),
    lastName: norm(billing.lastName),
    phone: norm(billing.phone),
    city: norm(billing.city),
    address: norm(billing.address1),
    items: safeItems,
    total: Number(total.toFixed(2)),
    date: now,
  });

  return {
    checkout: {
      order: {
        orderNumber,
        total: total.toFixed(2),
        date: now,
        paymentMethodTitle: '快递免费包邮，快递单号会使用短信发送到您的手机号',
      },
    },
  };
});
