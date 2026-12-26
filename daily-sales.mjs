export const categories = ['維他命', '水果軟糖', '保健品', '潤喉糖', '其他類', '贈品'];
export const giftPercents = [0, 3, 5, 8, 10, 12];

export function currentReportDate(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const [date, time] = formatter.format(now).split(' ');
  if (date.endsWith('-01') && time === '00:00') {
    return formatter.format(new Date(now.getTime() - 60000)).split(' ')[0];
  }
  return date;
}

export function amounts(product, quantity, percent) {
  if (!product.price_ready || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  let bonus = Math.floor(quantity / 12);
  if (product.sku === 'A0393' || product.sku === 'A0771' || product.sku === 'A0772') {
    bonus = 0;
  } else if (product.sku === 'A075') {
    bonus = quantity >= 480 ? 24 : quantity >= 240 ? 12 : quantity >= 120 ? 5 : 0;
  }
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

export async function handleMonthlySummary(request, db, url, json) {
  const date = url.searchParams.get('date');
  if (!validDate(date)) return json({error: '請選擇有效的填表日期。'}, 400);
  if (request.method === 'GET') {
    const summary = await db.prepare(`
      WITH opening AS (
        SELECT report_date, total, margin, contract
        FROM daily_report_overrides
        WHERE report_date > ?2 AND report_date <= ?1
        ORDER BY report_date DESC LIMIT 1
      ),
      period_sales AS (
        SELECT MAX(CASE WHEN report_date < ?1 THEN report_date END) AS previous_date,
               COALESCE(SUM(CASE WHEN report_date < ?1 THEN total_cents END), 0) AS prior_total,
               COALESCE(SUM(CASE WHEN report_date < ?1 THEN margin_cents END), 0) AS prior_margin,
               COALESCE(SUM(CASE WHEN report_date < ?1 THEN contract_margin_cents END), 0) AS prior_contract,
               COALESCE(SUM(total_cents), 0) AS total,
               COALESCE(SUM(margin_cents), 0) AS margin,
               COALESCE(SUM(contract_margin_cents), 0) AS contract
        FROM daily_sales
        WHERE report_date BETWEEN COALESCE((SELECT report_date FROM opening), ?2) AND ?1
      ),
      opening_totals AS (
        SELECT COALESCE(total, 0) AS total, COALESCE(margin, 0) AS margin,
               COALESCE(contract, 0) AS contract, report_date
        FROM (SELECT 1) LEFT JOIN opening ON TRUE
      )
      SELECT p.previous_date,
             o.total + p.prior_total AS previous_total,
             o.margin + p.prior_margin AS previous_margin,
             o.contract + p.prior_contract AS previous_contract,
             o.report_date AS adjustment_date,
             o.total + p.total AS month_total,
             o.margin + p.margin AS month_margin,
             o.contract + p.contract AS month_contract
      FROM period_sales p CROSS JOIN opening_totals o
    `).bind(date, date.slice(0, 7) + '-01').first();
    return json(summary);
  }
  if (request.method !== 'PUT') return json({error: '不支援的操作。'}, 405);
  if (date.endsWith('-01')) return json({error: '每月 1 日的前一日金額固定為 0。'}, 400);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({error: '無法接受這個請求。'}, 403);
  }
  const {total, margin, contract} = await request.json().catch(() => null) ?? {};
  if (![total, margin, contract].every(Number.isSafeInteger) || total < 0) {
    return json({error: '請輸入有效金額，出貨金額須為非負數。'}, 400);
  }
  await db.prepare(`
    INSERT INTO daily_report_overrides (report_date, total, margin, contract) VALUES (?, ?, ?, ?)
    ON CONFLICT(report_date) DO UPDATE SET total = excluded.total, margin = excluded.margin, contract = excluded.contract
  `).bind(date, total, margin, contract).run();
  return json({date});
}

export async function handleDailySales(request, db, url, catalog, json) {
  if (request.method === 'GET') {
    const date = url.searchParams.get('date');
    if (!validDate(date)) return json({error: '請選擇有效的填表日期。'}, 400);
    const {results} = await db.prepare(
      `SELECT s.*, p.id AS product_id, COALESCE(s.product_sku, p.sku, '') AS sku,
              COALESCE(s.unit_price, s.total_cents / 100.0 / s.quantity) AS price
       FROM daily_sales s LEFT JOIN products p ON p.owner = ? AND p.name = s.product_name
       WHERE s.report_date = ?
       ORDER BY CASE WHEN s.customer_name = '' THEN s.rowid
                     ELSE MIN(s.rowid) OVER (PARTITION BY s.customer_name) END,
                s.rowid`
    ).bind(catalog, date).all();
    return json(results);
  }
  if (request.method === 'DELETE') {
    const id = url.searchParams.get('id');
    if (!id || !/^[a-f0-9-]{36}$/.test(id)) return json({error: '成交編號無效。'}, 400);
    await db.batch([
      db.prepare(`UPDATE daily_report_overrides
        SET total = total - s.total_cents, margin = margin - s.margin_cents,
            contract = contract - s.contract_margin_cents
        FROM daily_sales s WHERE s.id = ? AND daily_report_overrides.report_date > s.report_date
        AND daily_report_overrides.report_date < date(s.report_date, 'start of month', '+1 month')`).bind(id),
      db.prepare('DELETE FROM daily_sales WHERE id = ?').bind(id)
    ]);
    return json({id});
  }
  const updating = request.method === 'PUT';
  if (!updating && request.method !== 'POST') return json({error: '不支援的操作。'}, 405);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({error: '無法接受這個請求。'}, 403);
  }
  const data = await request.json().catch(() => null);
  const {date, quantity, percent, productId, id, customerName} = data ?? {};
  const customer = typeof customerName === 'string' ? customerName.trim() : '';
  if (customerName !== undefined && (typeof customerName !== 'string' || customer.length > 100)) {
    return json({error: '客戶名稱最多可填寫 100 個字元。'}, 400);
  }
  if (!validDate(date) || !Number.isSafeInteger(productId) || productId < 1 ||
      typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) {
    return json({error: '請確認日期及產品。'}, 400);
  }
  const product = await db.prepare('SELECT name, price, cost, price_ready, sku FROM products WHERE owner = ? AND id = ?')
    .bind(catalog, productId).first();
  if (!product) return json({error: '找不到這個產品，請重新整理清單。'}, 404);
  if (!product.price_ready) return json({error: '請先補填產品進價與成本價。'}, 400);
  const result = giftPercents.includes(percent) ? amounts(product, quantity, percent) : null;
  if (!result) return json({error: '數量或贈品比例無效。'}, 400);
  const write = updating
    ? db.prepare(`UPDATE daily_sales SET product_name = ?, quantity = ?, bonus_quantity = ?,
        gift_percent = ?, total_cents = ?, margin_cents = ?, contract_margin_cents = ?, product_sku = ?, unit_price = ?,
        customer_name = COALESCE(?, customer_name)
        WHERE id = ? AND report_date = ?`).bind(product.name, quantity, result.bonus, percent,
        result.total, result.margin, result.contract, product.sku ?? '', product.price,
        customerName === undefined ? null : customer, id, date)
    : db.prepare(`INSERT INTO daily_sales (id, report_date, product_name, quantity, bonus_quantity, gift_percent,
       total_cents, margin_cents, contract_margin_cents, product_sku, unit_price, customer_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`
    ).bind(id, date, product.name, quantity, result.bonus, percent, result.total, result.margin, result.contract,
      product.sku ?? '', product.price, customer);
  // A saved opening already includes all earlier sales. Apply the same delta to later openings in this month.
  const adjust = db.prepare(`
    WITH original AS (SELECT * FROM daily_sales WHERE id = ?1)
    UPDATE daily_report_overrides SET
      total = total + ?2 - COALESCE((SELECT total_cents FROM original), 0),
      margin = margin + ?3 - COALESCE((SELECT margin_cents FROM original), 0),
      contract = contract + ?4 - COALESCE((SELECT contract_margin_cents FROM original), 0)
    WHERE report_date > ?5 AND report_date < date(?5, 'start of month', '+1 month')
      AND CASE WHEN ?6 THEN EXISTS (SELECT 1 FROM original WHERE report_date = ?5)
               ELSE NOT EXISTS (SELECT 1 FROM original) END
  `).bind(id, result.total, result.margin, result.contract, date, Number(updating));
  const [, saved] = await db.batch([adjust, write]);
  if (updating && !saved.meta.changes) return json({error: '這筆成交已不存在，請重新載入。'}, 404);
  return json({id});
}
