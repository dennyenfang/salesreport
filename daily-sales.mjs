export const categories = ['維他命', '水果軟糖', '保健品', '潤喉糖', '其他類', '贈品'];
export const giftPercents = [0, 3, 5, 8, 10, 12];

export function amounts(product, quantity, percent) {
  if (!product.price_ready || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  const bonus = Math.floor(quantity / 12);
  const total = product.price * quantity;
  const margin = total - product.cost * (quantity + bonus);
  const cents = [total, margin, margin / (1 + percent / 100)].map(value =>
    Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)
  );
  if (!cents.every(Number.isSafeInteger)) return null;
  return {bonus, total: cents[0], margin: cents[1], contract: cents[2]};
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function handleDailySales(request, db, url, catalog, json) {
  if (request.method === 'GET') {
    const date = url.searchParams.get('date');
    if (!validDate(date)) return json({error: '請選擇有效的填表日期。'}, 400);
    const {results} = await db.prepare(
      'SELECT * FROM daily_sales WHERE report_date = ? ORDER BY rowid'
    ).bind(date).all();
    return json(results);
  }
  if (request.method === 'DELETE') {
    const id = url.searchParams.get('id');
    if (!id || !/^[a-f0-9-]{36}$/.test(id)) return json({error: '成交編號無效。'}, 400);
    await db.prepare('DELETE FROM daily_sales WHERE id = ?').bind(id).run();
    return json({id});
  }
  if (request.method !== 'POST') return json({error: '不支援的操作。'}, 405);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({error: '無法接受這個請求。'}, 403);
  }
  const data = await request.json().catch(() => null);
  const {date, quantity, percent, productId, id} = data ?? {};
  if (!validDate(date) || !Number.isSafeInteger(productId) || productId < 1 ||
      typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) {
    return json({error: '請確認日期及產品。'}, 400);
  }
  const product = await db.prepare('SELECT name, price, cost, price_ready FROM products WHERE owner = ? AND id = ?')
    .bind(catalog, productId).first();
  if (!product) return json({error: '找不到這個產品，請重新整理清單。'}, 404);
  if (!product.price_ready) return json({error: '請先補填產品進價與成本價。'}, 400);
  const result = giftPercents.includes(percent) ? amounts(product, quantity, percent) : null;
  if (!result) return json({error: '數量或贈品比例無效。'}, 400);
  await db.prepare(
    'INSERT INTO daily_sales VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING'
  ).bind(id, date, product.name, quantity, result.bonus, percent, result.total, result.margin, result.contract).run();
  return json({id});
}
