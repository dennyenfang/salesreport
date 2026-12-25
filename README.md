# momo 業務日報表

依填表日期登錄成交，彙總當日出貨金額、毛利和合約毛利。填表日期預設為台北當日。產品可依類別新增、修改與刪除。贈品比例可選 0%、3%、5%、8%、10%、12%，預設為 0%。

- 總價 = 數量 × 進價
- 實際贈送數量 = 數量除以 12 後取整數
- 毛利 = 總價 − 成本價 ×（數量 ＋ 實際贈送數量）
- 合約毛利 = 毛利 ÷（1 ＋ 贈品比例）

## 產品資料存放位置

Worker 透過 `DB` 綁定讀寫 Cloudflare D1 的 `products` 和 `daily_sales`。每筆成交保留登錄時的名稱、數量與計算結果，日後修改產品價格不會回寫歷史。資料表在 `migrations/`，產品資料和成交紀錄不隨程式提交至 GitHub。

公開站的訪客可查看進價、成本與成交紀錄，並操作共用產品與成交列表。

## 正式站自動部署

每次修改程式時，將 `worker.mjs` 頁尾的版本日期更新為當次修改日期（台北時間，格式為 `YYYY-MM-DD`）。

正式站為 [momo.dennyenfang.workers.dev](https://momo.dennyenfang.workers.dev/)。根目錄的 `wrangler.jsonc` 指定現有 Worker `momo`，並將 `DB` 綁到正式站的 D1 資料庫 `momo-products`。

在 Cloudflare 控制台開啟 **Workers & Pages → momo → Settings → Builds → Connect**，連接 `dennyenfang/salesreport`，將正式分支設定為 `main`，根目錄使用儲存庫根目錄。建置指令留空，部署指令使用預設的 `npx wrangler deploy`。

連接完成後，每次推送到 `main`，Cloudflare Workers Builds 都會自動部署到正式站。自動部署只發布 Worker，資料庫遷移需另行管理。可在 Cloudflare 的 **Deployments** 查看結果。[Cloudflare Workers Builds 文件](https://developers.cloudflare.com/workers/ci-cd/builds/)

## 部署獨立副本

先安裝 Node.js（LTS），並在儲存庫根目錄執行：

```sh
npx wrangler login
npx wrangler d1 create momo-products
```

將 `wrangler.example.jsonc` 複製為 `wrangler.copy.jsonc`，填入副本的 `database_id` 和 `database_name`，保留綁定名稱 `DB`，並把 `name` 改成帳號內尚未使用的 Worker 名稱。

### 本機試跑

```sh
npx wrangler d1 migrations apply DB --local --config wrangler.copy.jsonc
npx wrangler dev --config wrangler.copy.jsonc
```

開啟 Wrangler 顯示的本機網址。本機產品資料和正式站的 D1 資料分開。

### 上線

```sh
npx wrangler d1 migrations apply DB --remote --config wrangler.copy.jsonc
npx wrangler deploy --config wrangler.copy.jsonc
```

部署完成後，Wrangler 會顯示公開的 `workers.dev` 網址。第一次使用時，若 Cloudflare 要求註冊 `workers.dev` 子網域，請依畫面提示完成。

[Cloudflare D1 遷移文件](https://developers.cloudflare.com/d1/reference/migrations/) · [Wrangler 指令文件](https://developers.cloudflare.com/workers/wrangler/commands/)
