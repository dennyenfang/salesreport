CREATE TABLE daily_report_overrides (
  report_date TEXT PRIMARY KEY NOT NULL,
  total INTEGER NOT NULL,
  margin INTEGER NOT NULL,
  contract INTEGER NOT NULL
);
