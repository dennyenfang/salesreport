const html = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>momo 毛利計算器</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#edf3f1;color:#16332e;font:16px system-ui,sans-serif}main{width:min(100% - 32px,520px);margin:40px auto}h1{font-size:2rem;margin:0 0 20px}section,details{border:1px solid #d3e2dd;background:#fff;border-radius:18px;padding:20px;margin:0 0 16px}label{display:block;font-weight:650;margin-bottom:14px}input,select,button{font:inherit;min-height:46px;border-radius:9px}input,select{width:100%;margin-top:6px;border:1px solid #97aca6;padding:9px;color:#16332e;background:#fff}select{appearance:none;padding-right:30px;background:linear-gradient(45deg,transparent 50%,#315851 50%) right 17px center/6px 6px no-repeat,linear-gradient(135deg,#315851 50%,transparent 50%) right 11px center/6px 6px no-repeat}button{border:0;color:white;background:#126453;padding:8px 16px;cursor:pointer}button:disabled{opacity:.55;cursor:wait}summary{font-weight:750;cursor:pointer}form{margin-top:16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.result{background:#123e36;color:#fff;border-radius:12px;padding:16px}output{display:block;font-size:2rem;font-weight:750;overflow-wrap:anywhere}small{font-size:.875rem}#status{margin-bottom:0}#status:empty{display:none}
</style>
</head>
<body><main>
<h1>momo 毛利計算器</h1>
<section aria-label="計算毛利">
<label>產品<select id="product"><option value="">選擇產品</option></select></label>
<div class="grid">
<label>數量<input id="quantity" type="number" inputmode="numeric" min="1" step="1" placeholder="輸入數量"></label>
<label>贈品（%）<select id="gift">
<option value="0" selected>0%</option>
<option value="3">3%</option>
<option value="5">5%</option>
<option value="8">8%</option>
<option value="10">10%</option>
<option value="12">12%</option>
</select></label>
</div>
<div class="result grid" aria-live="polite">
<div>總價<output id="total-price">—</output></div>
<div>整筆毛利<output id="total">—</output><small id="unit"></small></div>
</div>
</section>
<details id="products"><summary>我的產品</summary>
<form id="editor">
<label>要編輯的產品<select id="edit"><option value="">新增產品</option></select></label>
<label>產品名稱<input name="name" maxlength="100" required></label>
<div class="grid">
<label>合約價<input name="price" type="number" inputmode="decimal" step="any" min="0" required></label>
<label>成本<input name="cost" type="number" inputmode="decimal" step="any" min="0" required></label>
</div>
<button type="submit">儲存產品</button>
<button type="button" id="delete-product" hidden>刪除產品</button>
</form></details>
<p>這份產品清單是公開共用的，任何訪客都可以編輯。</p>
<p><small>版本 2026-12-13</small></p>
<p id="status" role="status"></p>
</main><script type="module">
const product = document.querySelector('#product');
const quantity = document.querySelector('#quantity');
const gift = document.querySelector('#gift');
const edit = document.querySelector('#edit');
const editor = document.querySelector('#editor');
const deleteProduct = document.querySelector('#delete-product');
const status = document.querySelector('#status');
const totalPrice = document.querySelector('#total-price');
const total = document.querySelector('#total');
const unit = document.querySelector('#unit');
const money = new Intl.NumberFormat('zh-TW', {minimumFractionDigits: 2, maximumFractionDigits: 2});
let products = [];
function calculate() {
  const row = products.find(row => String(row.id) === product.value);
  const count = quantity.valueAsNumber;
  const percent = Number(gift.value);
  const margin = row ? (row.price - row.cost) / (1 + percent / 100) : null;
  const validCount = Number.isSafeInteger(count) && count > 0;
  const price = row?.price * count;
  totalPrice.textContent = validCount && Number.isFinite(price) ? money.format(price) : '—';
  unit.textContent = margin === null ? '' : '每單位毛利 ' + money.format(margin);
  const amount = margin * count;
  total.textContent = margin !== null && validCount && Number.isFinite(amount) ? money.format(amount) : '—';
}
function fillEditor() {
  const row = products.find(row => String(row.id) === edit.value);
  for (const key of ['name', 'price', 'cost']) editor.elements[key].value = row?.[key] ?? '';
  deleteProduct.hidden = !row;
}
async function api(options, path = '/api/products') {
  const response = await fetch(path, options);
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('暫時無法連線，請稍後再試。');
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}
async function refresh(selected = product.value) {
  products = await api();
  for (const [select, label] of [[product, '選擇產品'], [edit, '新增產品']]) {
    const previous = select === product ? selected : select.value;
    select.replaceChildren(new Option(label, ''), ...products.map(row => new Option(row.name, row.id)));
    select.value = products.some(row => String(row.id) === String(previous)) ? previous : '';
  }
  if (!products.length) document.querySelector('#products').open = true;
  calculate();
}
product.addEventListener('change', calculate);
quantity.addEventListener('input', calculate);
gift.addEventListener('change', calculate);
edit.addEventListener('change', fillEditor);
deleteProduct.addEventListener('click', async () => {
  const row = products.find(row => String(row.id) === edit.value);
  if (!row || !confirm('確定要刪除「' + row.name + '」？')) return;
  deleteProduct.disabled = true;
  try {
    await api({method: 'DELETE'}, '/api/products/' + row.id);
    edit.value = '';
    fillEditor();
    await refresh();
    status.textContent = '產品已刪除。';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    deleteProduct.disabled = false;
  }
});
editor.addEventListener('submit', async event => {
  event.preventDefault();
  const button = editor.querySelector('button');
  button.disabled = true;
  status.textContent = '儲存中…';
  try {
    const data = Object.fromEntries(new FormData(editor));
    for (const key of ['price', 'cost']) data[key] = Number(data[key]);
    if (edit.value) data.id = Number(edit.value);
    const saved = await api({
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data)
    });
    status.textContent = '產品已儲存。';
    try {
      await refresh(saved.id);
      edit.value = saved.id;
      fillEditor();
    } catch {
      status.textContent = '產品已儲存，請重新載入以更新清單。';
    }
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
refresh().catch(error => { status.textContent = error.message; });
</script></body></html>`;

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: {'Cache-Control': 'no-store'}
});

const sharedCatalog = 'public-catalog';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' && request.method === 'GET') {
      const headers = {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'};
      return new Response(html, {headers});
    }
    const productPath = url.pathname.match(/^\/api\/products\/(\d+)$/);
    if (url.pathname !== '/api/products' && !productPath) {
      return json({error: '找不到頁面。'}, 404);
    }
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return json({error: '無法接受這個請求。'}, 403);
    }
    try {
      if (productPath) {
        if (request.method !== 'DELETE') return json({error: '不支援的操作。'}, 405);
        const id = Number(productPath[1]);
        if (!Number.isSafeInteger(id) || id < 1) return json({error: '產品編號無效。'}, 400);
        const deleted = await env.DB.prepare('DELETE FROM products WHERE owner = ? AND id = ? RETURNING id')
          .bind(sharedCatalog, id).first();
        return deleted ? json(deleted) : json({error: '找不到產品。'}, 404);
      }
      if (request.method === 'GET') {
        const {results} = await env.DB.prepare(
          'SELECT id, name, price, cost FROM products WHERE owner = ? ORDER BY name, id'
        ).bind(sharedCatalog).all();
        return json(results);
      }
      if (request.method !== 'POST') return json({error: '不支援的操作。'}, 405);
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
        return json({error: '無法接受這個請求。'}, 403);
      }
      let data;
      try { data = await request.json(); }
      catch { return json({error: '資料格式錯誤。'}, 400); }
      const {id, price, cost} = data ?? {};
      const name = typeof data?.name === 'string' ? data.name.trim() : '';
      if (!name || name.length > 100 ||
          ![price, cost].every(value => Number.isFinite(value) && value >= 0) ||
          (id !== undefined && (!Number.isSafeInteger(id) || id < 1))) {
        return json({error: '請填寫名稱及有效的非負數字。'}, 400);
      }
      const row = id === undefined
        ? await env.DB.prepare(
          'INSERT INTO products (owner, name, price, cost, gift) VALUES (?, ?, ?, ?, 0) ON CONFLICT(owner, name) DO NOTHING RETURNING id'
        ).bind(sharedCatalog, name, price, cost).first()
        : await env.DB.prepare(
          'UPDATE products SET name = ?, price = ?, cost = ? WHERE owner = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM products WHERE owner = ? AND name = ? AND id <> ?) RETURNING id'
        ).bind(name, price, cost, sharedCatalog, id, sharedCatalog, name, id).first();
      return row ? json(row) : json({error: '產品名稱已存在，或要編輯的產品已不存在。'}, 409);
    } catch (error) {
      console.error('Product operation failed', error);
      return json({error: '暫時無法讀取或儲存產品，請稍後再試。'}, 500);
    }
  }
};
