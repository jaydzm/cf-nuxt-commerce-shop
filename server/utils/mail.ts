// 订单邮件通知：走 Resend HTTP API（CF Pages 运行时不支持裸 SMTP）
import type { CFBindings } from './cf';

export interface NotifyOrderItem {
  sku?: string;
  name?: string;
  price?: number;
  quantity?: number;
}

export interface NotifyOrder {
  orderNumber: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  city?: string;
  address?: string;
  items: NotifyOrderItem[];
  total: number;
  date?: string;
}

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildHtml(o: NotifyOrder): string {
  const itemsRows = o.items
    .map(it => {
      const price = Number(it.price) || 0;
      const qty = Number(it.quantity) || 1;
      return `<tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;">${esc(it.name) || '(未命名)'}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;">¥${price.toFixed(2)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;">${qty}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;">¥${(price * qty).toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  const name = `${esc(o.firstName)} ${esc(o.lastName)}`.trim();
  const contact = [
    o.phone && `电话：${esc(o.phone)}`,
    o.email && `邮箱：${esc(o.email)}`,
    o.city && `城市：${esc(o.city)}`,
    o.address && `地址：${esc(o.address)}`,
  ]
    .filter(Boolean)
    .join('<br/>');

  return `
  <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a;">
    <h2 style="color:#23a26d;margin:0 0 12px;">新订单通知</h2>
    <p style="margin:4px 0;">订单号：<strong>${esc(o.orderNumber)}</strong></p>
    <p style="margin:4px 0;">下单时间：${esc(o.date) || '—'}</p>
    <p style="margin:4px 0;">收货人：${name || '—'}</p>
    <p style="margin:4px 0;">${contact || '—'}</p>

    <table style="width:100%;border-collapse:collapse;margin-top:12px;font-size:14px;">
      <thead>
        <tr style="background:#f5f5f5;">
          <th style="padding:8px 10px;text-align:left;">商品</th>
          <th style="padding:8px 10px;text-align:right;">单价</th>
          <th style="padding:8px 10px;text-align:center;">数量</th>
          <th style="padding:8px 10px;text-align:right;">小计</th>
        </tr>
      </thead>
      <tbody>${itemsRows}</tbody>
    </table>

    <p style="margin-top:12px;font-size:16px;">合计：<strong>¥${Number(o.total).toFixed(2)}</strong></p>
    <p style="margin-top:16px;color:#888;font-size:12px;">此邮件由网站自动发送，请勿直接回复。</p>
  </div>`;
}

// 诊断日志写 KV（便于排查发信失败），不阻断下单
async function diag(env: CFBindings, payload: Record<string, unknown>): Promise<void> {
  try {
    if (env.KV) await env.KV.put('mail:last', JSON.stringify({ at: new Date().toISOString(), ...payload }));
  } catch { /* 忽略 */ }
}

// 新订单通知；未配置 MAIL_API_KEY 时静默跳过，发信失败也不影响下单
export async function notifyOrderCreated(env: CFBindings, order: NotifyOrder): Promise<void> {
  const apiKey = env.MAIL_API_KEY;
  const from = env.MAIL_FROM || 'noreply@toptea.top';
  const to = env.MAIL_TO || 'jaydzm@163.com';
  const subject = `新订单通知 ${order.orderNumber}`;

  if (!apiKey) {
    await diag(env, { ok: false, reason: 'MAIL_API_KEY 未配置' });
    return;
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        html: buildHtml(order),
      }),
    });
    const text = await resp.text();
    if (!resp.ok) {
      await diag(env, { ok: false, reason: `HTTP ${resp.status}`, from, to, body: text.slice(0, 500) });
    } else {
      await diag(env, { ok: true, from, to, body: text.slice(0, 200) });
    }
  } catch (e: any) {
    await diag(env, { ok: false, reason: 'fetch 异常', from, to, err: String(e?.message || e).slice(0, 300) });
  }
}
