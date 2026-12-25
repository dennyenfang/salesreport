import {amounts, categories, currentReportDate, handleDailySales, handleMonthlySummary} from './daily-sales.mjs';

const html = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="manifest" href="/momo.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="/momo-icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/momo-icon-180.png">
<title>momo 業務日報表</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#edf3f1;color:#16332e;font:16px system-ui,sans-serif}main{width:min(100% - 32px,520px);margin:40px auto}h1{font-size:2rem;margin:0 0 20px}section,details{border:1px solid #d3e2dd;background:#fff;border-radius:18px;padding:20px;margin:0 0 16px}label{display:block;font-weight:650;margin-bottom:14px}input,select,button{font:inherit;min-height:46px;border-radius:9px}input,select{width:100%;margin-top:6px;border:1px solid #97aca6;padding:9px;color:#16332e;background:#fff}select{appearance:none;padding-right:30px;background:linear-gradient(45deg,transparent 50%,#315851 50%) right 17px center/6px 6px no-repeat,linear-gradient(135deg,#315851 50%,transparent 50%) right 11px center/6px 6px no-repeat}button{border:0;color:white;background:#126453;padding:8px 16px;cursor:pointer}button:disabled{opacity:.55;cursor:wait}summary{font-weight:750;cursor:pointer}form{margin-top:16px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.result{background:#123e36;color:#fff;border-radius:12px;padding:16px}output{display:block;font-size:2rem;font-weight:750;overflow-wrap:anywhere}small{font-size:.875rem}#status{margin-bottom:0}#status:empty{display:none}
</style>
<style>
button:disabled{cursor:default}button[aria-busy=true]{cursor:wait}.table-scroll{overflow-x:auto;margin-top:12px}table{width:100%;border-collapse:collapse;font-size:.9375rem}th,td{padding:8px;border-bottom:1px solid #d3e2dd;text-align:right;white-space:nowrap}th:nth-child(-n+3),td:nth-child(-n+3){text-align:left}td button{background:transparent;color:#126453;padding:0;text-align:left}tr[aria-selected=true]{background:#e2f0eb}#delete-deal{margin-top:10px}
</style>
<style>
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.tabs button{background:#e2f0eb;color:#16332e}.tabs [aria-pressed=true]{background:#126453;color:white}#date-picker{display:flex;gap:8px;align-items:end}#date-picker label{flex:1;margin:0}#date-picker input{min-width:0}#date-picker button{margin-bottom:1px}#deals{padding-left:18px}#deals li{margin:12px 0}#deals button{margin-left:8px}.result output{font-size:1.45rem}#add-deal{margin-top:12px}
</style>
<style>
#monthly-form output{font-size:1.5rem}
</style>
<style>
.app-heading{display:flex;align-items:center;gap:12px;margin-bottom:20px}.app-heading h1{margin:0}.app-heading img{width:52px;height:52px;border-radius:10px;flex-shrink:0}
</style>
</head>
<body><main>
<header class="app-heading"><h1>momo 業務日報表</h1><img src="/momo-icon-192.png" width="52" height="52" alt=""></header>
<section aria-label="填表日期">
<form id="date-picker"><label>填表日期<input id="report-date" type="date" required></label><button>確定</button></form>
</section>
<section aria-label="計算毛利">
<div id="categories" class="tabs" role="group" aria-label="產品類別"></div>
<div class="grid">
<label>客戶名稱<input id="customer-name" type="text" maxlength="100"></label>
<button id="change-customer" type="button" style="align-self:center">換客戶</button>
</div>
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
<div>總價毛利<output id="gross-total">—</output></div>
<div>毛利<output id="total">—</output></div>
<div>合約毛利<output id="contract">—</output></div>
<div>贈送數量<output id="bonus">—</output></div>
</div>
<button type="button" id="add-deal" disabled>加入成交列表</button>
<button type="button" id="cancel-deal-edit" hidden>取消修改</button>
</section>
<section aria-labelledby="deals-heading">
<h2 id="deals-heading">今日成交列表</h2>
<p id="selected-date"></p>
<div class="result grid">
<div>出貨總額<output id="day-total">0</output></div>
<div>合約毛利總額<output id="day-contract">0</output></div>
</div>
<div class="table-scroll" tabindex="0" aria-label="成交明細表格">
<table aria-labelledby="deals-heading">
<thead><tr><th scope="col">客戶</th><th scope="col">品編</th><th scope="col">產品名稱</th><th scope="col">數量</th><th scope="col">進價</th><th scope="col">總價</th><th scope="col">毛利</th><th scope="col">合約毛利</th></tr></thead>
<tbody id="deals"></tbody>
</table>
</div>
<p id="deals-empty" hidden>這一天尚無成交紀錄。</p>
<button type="button" id="edit-deal" hidden>修改產品</button>
<button type="button" id="delete-deal" hidden>刪除產品</button>
</section>
<section aria-labelledby="monthly-heading">
<h2 id="monthly-heading">月業績統計</h2>
<p id="monthly-source"></p>
<form id="monthly-form">
<div class="grid">
<label>前一日累積出貨<input name="total" type="text" inputmode="numeric" required></label>
<div>出貨總累計<output id="month-total">—</output></div>
<label>前日累積合約毛利<input name="contract" type="text" inputmode="numeric" required></label>
<div>出貨合約毛利<output id="month-contract">—</output></div>
</div>
<button disabled>儲存</button>
<p id="monthly-status" role="status"></p>
</form>
</section>
<details id="products"><summary>我的產品</summary>
<form id="editor">
<label>要編輯的產品<select id="edit"><option value="">新增產品</option></select></label>
<label>產品名稱<input name="name" maxlength="100" required></label>
<label>產品類別<select name="category">${categories.map(name => '<option>' + name + '</option>').join('')}</select></label>
<div class="grid">
<label>進價<input name="price" type="number" inputmode="numeric" step="1" min="0" required></label>
<label>成本價<input name="cost" type="number" inputmode="numeric" step="1" min="0" required></label>
</div>
<button type="submit">儲存產品</button>
<button type="button" id="delete-product" hidden>刪除產品</button>
</form></details>
<p>產品清單與成交紀錄為公開共用。</p>
<p><small>版本 2026-12-14</small></p>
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
const grossTotal = document.querySelector('#gross-total');
function giftAdjustedTotal(totalCents, percent) {
  return totalCents / (1 + percent / 100);
}
const total = document.querySelector('#total');
const contract = document.querySelector('#contract');
const bonus = document.querySelector('#bonus');
const addDeal = document.querySelector('#add-deal');
const customerName = document.querySelector('#customer-name');
const changeCustomer = document.querySelector('#change-customer');
const reportDate = document.querySelector('#report-date');
const datePicker = document.querySelector('#date-picker');
const monthlyForm = document.querySelector('#monthly-form');
const monthlySource = document.querySelector('#monthly-source');
const monthlyStatus = document.querySelector('#monthly-status');
const monthlySave = monthlyForm.querySelector('button');
const monthlyFields = ['total', 'contract'];
const categoryTabs = document.querySelector('#categories');
const dealsList = document.querySelector('#deals');
const dealsEmpty = document.querySelector('#deals-empty');
const deleteDeal = document.querySelector('#delete-deal');
const editDeal = document.querySelector('#edit-deal');
const cancelDealEdit = document.querySelector('#cancel-deal-edit');
const categories = ${JSON.stringify(categories)};
const amounts = ${amounts.toString()};
const currentReportDate = ${currentReportDate.toString()};
const money = new Intl.NumberFormat('zh-TW', {maximumFractionDigits: 0});
const roundMoney = value => Math.sign(value) * Math.round(Math.abs(value));
let products = [];
let category = categories[0];
let currentDate = currentReportDate();
let activeDate = currentDate;
let saving = false;
let pendingDeal;
let reportRequest = 0;
let monthlyRequest = 0;
let monthlyDirty = false;
let monthlySaving = false;
let monthlyLoaded = false;
let monthlyOpening;
let selectedDeal;
let editingDeal;
let activeCustomer = '';
reportDate.value = activeDate;

function calculate() {
  const row = products.find(row => String(row.id) === product.value);
  const percent = Number(gift.value);
  const result = row && amounts(row, quantity.valueAsNumber, percent);
  totalPrice.textContent = result ? money.format(result.total / 100) : '—';
  grossTotal.textContent = result ? money.format(giftAdjustedTotal(result.total, percent) / 100) : '—';
  total.textContent = result ? money.format(result.margin / 100) : '—';
  contract.textContent = result ? money.format(result.contract / 100) : '—';
  bonus.textContent = result ? String(result.bonus) : '—';
  addDeal.disabled = !result || reportDate.value !== activeDate || saving;
  customerName.disabled = saving;
  changeCustomer.disabled = saving || Boolean(editingDeal);
  editDeal.disabled = deleteDeal.disabled = cancelDealEdit.disabled = saving;
  if (row && !row.price_ready) status.textContent = '此產品尚未填寫進價與成本價。';
}
function fillEditor() {
  const row = products.find(row => String(row.id) === edit.value);
  editor.elements.name.value = row?.name ?? '';
  for (const key of ['price', 'cost']) editor.elements[key].value = row?.price_ready ? roundMoney(row[key]) : '';
  editor.elements.category.value = row?.category ?? category;
  deleteProduct.hidden = !row;
}
async function api(options, path = '/api/products') {
  const response = await fetch(path, options);
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('暫時無法連線，請稍後再試。');
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}
function renderProducts(selected = product.value) {
  for (const [select, label] of [[product, '選擇產品'], [edit, '新增產品']]) {
    const previous = select === product ? selected : select.value;
    const visible = select === product ? products.filter(row => row.category === category) : products;
    select.replaceChildren(new Option(label, ''), ...visible.map(row => new Option(row.name, row.id)));
    select.value = visible.some(row => String(row.id) === String(previous)) ? previous : '';
  }
  if (!products.length) document.querySelector('#products').open = true;
  calculate();
}
async function refresh(selected = product.value) {
  products = await api();
  renderProducts(selected);
}
function selectCategory(name) {
  category = name;
  for (const tab of categoryTabs.children) tab.setAttribute('aria-pressed', String(tab.textContent === name));
  renderProducts();
  if (!edit.value) editor.elements.category.value = category;
}
for (const name of categories) {
  const tab = document.createElement('button');
  tab.type = 'button';
  tab.textContent = name;
  tab.setAttribute('aria-pressed', String(name === category));
  tab.addEventListener('click', () => { status.textContent = ''; selectCategory(name); });
  categoryTabs.append(tab);
}
async function refreshMonthly() {
  const request = ++monthlyRequest;
  const data = await api(undefined, '/api/monthly?date=' + activeDate);
  if (request !== monthlyRequest) return;
  monthlySource.textContent = activeDate.endsWith('-01') ? '每月 1 日從 0 開始累計。'
    : data.adjustment_date ? '已接續 ' + data.adjustment_date + ' 填寫的前一日累計。'
    : data.previous_date ? '本月累計至上次成交日 ' + data.previous_date + '。'
    : '本月尚無更早的成交日報。';
  for (const key of monthlyFields) {
    document.getElementById('month-' + key).textContent = money.format(data['month_' + key] / 100);
    if (!monthlyDirty) monthlyForm.elements[key].value = money.format(data['previous_' + key] / 100);
    monthlyForm.elements[key].disabled = monthlySaving || activeDate.endsWith('-01');
  }
  if (!monthlyDirty) monthlyOpening = data;
  monthlyLoaded = true;
  monthlySave.disabled = monthlySaving;
}
monthlyForm.addEventListener('input', () => {
  monthlyDirty = true;
  monthlySave.disabled = !monthlyLoaded || monthlySaving;
});
function parseMoney(input) {
  const value = input.value.trim();
  if (!/^-?(?:\\d+|\\d{1,3}(?:,\\d{3})+)$/.test(value)) return NaN;
  return Number(value.replaceAll(',', ''));
}
for (const key of monthlyFields) {
  const input = monthlyForm.elements[key];
  input.addEventListener('blur', () => {
    const value = parseMoney(input);
    if (Number.isSafeInteger(value)) input.value = money.format(value);
  });
}
monthlyForm.addEventListener('submit', async event => {
  event.preventDefault();
  const date = activeDate;
  if (!monthlyLoaded || monthlySaving) return;
  const payload = {margin: monthlyOpening.previous_margin};
  for (const key of monthlyFields) {
    const entered = parseMoney(monthlyForm.elements[key]);
    if (!Number.isSafeInteger(entered * 100) || (key === 'total' && entered < 0)) {
      monthlyStatus.textContent = '請輸入有效的整數金額。';
      monthlyForm.elements[key].focus();
      return;
    }
    const original = monthlyOpening['previous_' + key];
    payload[key] = entered === roundMoney(original / 100) ? original : entered * 100;
  }
  monthlySaving = true;
  monthlySave.disabled = true;
  monthlySave.setAttribute('aria-busy', 'true');
  for (const key of monthlyFields) monthlyForm.elements[key].disabled = true;
  try {
    if (!date.endsWith('-01')) {
      await api({method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)}, '/api/monthly?date=' + date);
    }
    if (date === activeDate) {
      monthlyDirty = false;
      await refreshMonthly();
      monthlyStatus.textContent = '已更新。';
    }
  } catch (error) { if (date === activeDate) monthlyStatus.textContent = error.message; }
  finally {
    monthlySaving = false;
    monthlySave.removeAttribute('aria-busy');
    for (const key of monthlyFields) monthlyForm.elements[key].disabled = activeDate.endsWith('-01');
    monthlySave.disabled = !monthlyLoaded;
  }
});
async function refreshDeals() {
  const date = activeDate;
  const request = ++reportRequest;
  const [deals] = await Promise.all([
    api(undefined, '/api/sales?date=' + date),
    refreshMonthly().catch(error => { monthlyStatus.textContent = error.message; })
  ]);
  if (request !== reportRequest) return;
  document.querySelector('#selected-date').textContent = date;
  const shipmentTotal = deals.reduce((sum, deal) => sum + giftAdjustedTotal(deal.total_cents, deal.gift_percent), 0);
  const contractTotal = deals.reduce((sum, deal) => sum + deal.contract_margin_cents, 0);
  document.getElementById('day-total').textContent = money.format(shipmentTotal / 100);
  document.getElementById('day-contract').textContent = money.format(contractTotal / 100);
  dealsList.replaceChildren();
  dealsEmpty.hidden = deals.length > 0;
  selectedDeal = undefined;
  editDeal.hidden = deleteDeal.hidden = true;
  for (const deal of deals) {
    const row = document.createElement('tr');
    const name = document.createElement('button');
    name.textContent = deal.product_name;
    name.setAttribute('aria-pressed', 'false');
    name.addEventListener('click', () => {
      dealsList.querySelector('[aria-selected=true] button')?.setAttribute('aria-pressed', 'false');
      dealsList.querySelector('[aria-selected=true]')?.removeAttribute('aria-selected');
      row.setAttribute('aria-selected', 'true');
      name.setAttribute('aria-pressed', 'true');
      selectedDeal = deal;
      editDeal.hidden = deleteDeal.hidden = false;
    });
    for (const value of [deal.customer_name || '—', deal.sku || '—', name, money.format(deal.quantity), money.format(deal.price),
      money.format(deal.total_cents / 100), money.format(deal.margin_cents / 100), money.format(deal.contract_margin_cents / 100)]) {
      const cell = document.createElement('td');
      cell.append(value);
      row.append(cell);
    }
    dealsList.append(row);
  }
}
function finishDealEdit() {
  if (editingDeal) customerName.value = activeCustomer;
  editingDeal = undefined;
  addDeal.textContent = '加入成交列表';
  cancelDealEdit.hidden = true;
}
editDeal.addEventListener('click', () => {
  if (!selectedDeal) return;
  if (!editingDeal) activeCustomer = customerName.value;
  editingDeal = selectedDeal.id;
  const item = products.find(row => row.id === selectedDeal.product_id) ??
    products.find(row => selectedDeal.sku && row.sku === selectedDeal.sku);
  if (item) selectCategory(item.category);
  product.value = item?.id ?? '';
  customerName.value = selectedDeal.customer_name ?? '';
  quantity.value = selectedDeal.quantity;
  gift.value = selectedDeal.gift_percent;
  addDeal.textContent = '儲存修改';
  cancelDealEdit.hidden = false;
  status.textContent = item ? '儲存修改時，會依所選產品目前的進價、成本及贈送規則重算。'
    : '原產品已無法選取，請選擇替代產品。';
  calculate();
  quantity.focus();
});
changeCustomer.addEventListener('click', () => {
  customerName.value = '';
  customerName.focus();
});
cancelDealEdit.addEventListener('click', () => {
  finishDealEdit();
  quantity.value = '';
  status.textContent = '';
  calculate();
});
deleteDeal.addEventListener('click', async () => {
  if (saving || !selectedDeal || !confirm('確定刪除「' + selectedDeal.product_name + '」這筆成交？')) return;
  const id = selectedDeal.id;
  saving = true;
  calculate();
  try {
    await api({method:'DELETE'}, '/api/sales?id=' + id);
    if (editingDeal === id) finishDealEdit();
    await refreshDeals();
  } catch (error) { status.textContent = error.message; }
  finally { saving = false; calculate(); }
});
reportDate.addEventListener('input', calculate);
async function applyReportDate() {
  if (activeDate !== reportDate.value) {
    finishDealEdit();
    monthlyRequest++;
    monthlyLoaded = monthlyDirty = false;
    monthlyForm.reset();
    monthlySave.disabled = true;
    monthlySource.textContent = monthlyStatus.textContent = '';
    for (const key of monthlyFields) document.getElementById('month-' + key).textContent = '—';
  }
  activeDate = reportDate.value;
  document.querySelector('#deals-heading').textContent = activeDate === currentDate ? '今日成交列表' : '成交列表';
  document.querySelector('#selected-date').textContent = activeDate;
  dealsList.replaceChildren();
  dealsEmpty.hidden = editDeal.hidden = deleteDeal.hidden = true;
  selectedDeal = undefined;
  for (const id of ['day-total','day-contract']) document.getElementById(id).textContent = '—';
  calculate();
  try { await refreshDeals(); } catch (error) { status.textContent = error.message; }
}
datePicker.addEventListener('submit', event => {
  event.preventDefault();
  void applyReportDate();
});
function followCurrentDate() {
  const nextDate = currentReportDate();
  if (nextDate === currentDate || monthlySaving || saving) return;
  const followsCurrent = activeDate === currentDate && reportDate.value === currentDate;
  currentDate = nextDate;
  if (followsCurrent) {
    reportDate.value = nextDate;
    void applyReportDate();
  }
}
setInterval(followCurrentDate, 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) followCurrentDate();
});
addDeal.addEventListener('click', async () => {
  if (addDeal.disabled) return;
  const entry = {date: activeDate, productId: Number(product.value), quantity: quantity.valueAsNumber,
    percent: Number(gift.value), customerName: customerName.value.trim()};
  const key = JSON.stringify(entry);
  if (pendingDeal?.key !== key) pendingDeal = {key, id: crypto.randomUUID()};
  const isEdit = Boolean(editingDeal);
  const id = editingDeal ?? pendingDeal.id;
  saving = true;
  calculate();
  status.textContent = '';
  try {
    await api({method:isEdit ? 'PUT' : 'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...entry,id})}, '/api/sales');
    pendingDeal = undefined;
    finishDealEdit();
    await refreshDeals();
    status.textContent = '成交已儲存。';
  } catch (error) { status.textContent = error.message; }
  finally { saving = false; calculate(); }
});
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
    const existing = products.find(row => String(row.id) === edit.value);
    for (const key of ['price', 'cost']) {
      const entered = Number(data[key]);
      data[key] = existing?.price_ready && entered === roundMoney(existing[key]) ? existing[key] : entered;
    }
    if (edit.value) data.id = Number(edit.value);
    const saved = await api({
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data)
    });
    status.textContent = '產品已儲存。';
    try {
      category = data.category;
      selectCategory(category);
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
refreshDeals().catch(error => { status.textContent = error.message; });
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
    if (url.pathname !== '/api/products' && url.pathname !== '/api/sales' && url.pathname !== '/api/monthly' && !productPath) {
      return json({error: '找不到頁面。'}, 404);
    }
    if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return json({error: '無法接受這個請求。'}, 403);
    }
    try {
      if (url.pathname === '/api/sales') return await handleDailySales(request, env.DB, url, sharedCatalog, json);
      if (url.pathname === '/api/monthly') return await handleMonthlySummary(request, env.DB, url, json);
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
          'SELECT id, name, CASE WHEN price_ready THEN price END AS price, CASE WHEN price_ready THEN cost END AS cost, category, price_ready, sku FROM products WHERE owner = ? ORDER BY name, id'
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
      const {id, price, cost, category} = data ?? {};
      const name = typeof data?.name === 'string' ? data.name.trim() : '';
      const missingPrices = id === undefined && price === null && cost === null;
      if (!name || name.length > 100 || !categories.includes(category) ||
          (!missingPrices && ![price, cost].every(value => Number.isFinite(value) && value >= 0)) ||
          (id !== undefined && (!Number.isSafeInteger(id) || id < 1))) {
        return json({error: '請填寫名稱及有效的非負數字。'}, 400);
      }
      const row = id === undefined
        ? await env.DB.prepare(
          'INSERT INTO products (owner, name, price, cost, gift, category, price_ready) VALUES (?, ?, ?, ?, 0, ?, ?) ON CONFLICT(owner, name) DO NOTHING RETURNING id'
        ).bind(sharedCatalog, name, price ?? 0, cost ?? 0, category, missingPrices ? 0 : 1).first()
        : await env.DB.prepare(
          'UPDATE products SET name = ?, price = ?, cost = ?, category = ?, price_ready = 1 WHERE owner = ? AND id = ? AND NOT EXISTS (SELECT 1 FROM products WHERE owner = ? AND name = ? AND id <> ?) RETURNING id'
        ).bind(name, price, cost, category, sharedCatalog, id, sharedCatalog, name, id).first();
      return row ? json(row) : json({error: '產品名稱已存在，或要編輯的產品已不存在。'}, 409);
    } catch (error) {
      console.error('Product operation failed', error);
      return json({error: '暫時無法讀取或儲存產品，請稍後再試。'}, 500);
    }
  }
};
