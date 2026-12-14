ALTER TABLE products ADD COLUMN category TEXT NOT NULL DEFAULT '其他類';
ALTER TABLE products ADD COLUMN price_ready INTEGER NOT NULL DEFAULT 1;

CREATE TABLE daily_sales (
  id TEXT PRIMARY KEY,
  report_date TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  bonus_quantity INTEGER NOT NULL CHECK (bonus_quantity >= 0),
  gift_percent INTEGER NOT NULL,
  total_cents INTEGER NOT NULL,
  margin_cents INTEGER NOT NULL,
  contract_margin_cents INTEGER NOT NULL
);

CREATE INDEX daily_sales_date ON daily_sales (report_date);
