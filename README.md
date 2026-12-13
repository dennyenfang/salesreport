# momo 毛利計算器

手機可用的毛利計算器，透過共用產品清單管理名稱、合約價和成本。選擇產品、輸入數量後，會顯示總價與毛利。贈品比例可選 0%、3%、5%、8%、10%、12%，預設為 0%。

- 總價 = 數量 × 合約價
- 單位毛利 =（合約價 − 成本）÷（1 ＋ 贈品比例）
- 整筆毛利 = 數量 × 單位毛利，計算完成後顯示至小數點後兩位

## 產品資料存放位置

前端 HTML、CSS、JavaScript 和產品 API 都在 `worker.mjs`。產品資料存在 Cloudflare D1（SQLite），Worker 透過名為 `DB` 的綁定讀寫 `products` 表。資料表結構在 `migrations/0000_products.sql`。新資料庫的產品清單是空的，這個儲存庫只包含程式、設定範本和資料表結構。

部署後，任何能開啟網站的人都能查看合約價與成本，並新增、修改或刪除共用產品。請依這個公開範圍決定可輸入的資料。

## 正式站自動部署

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
