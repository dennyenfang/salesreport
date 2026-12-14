ALTER TABLE products ADD COLUMN sku TEXT;

UPDATE products
SET sku = CASE name
  WHEN '草本潤喉錠 40''S' THEN 'A075'
  WHEN '草本潤喉錠(OEM)(罐) 40''S' THEN 'A0771'
  WHEN '草本潤喉錠(OEM)(罐) 60''S' THEN 'A0772'
END
WHERE owner = 'public-catalog'
  AND name IN ('草本潤喉錠 40''S', '草本潤喉錠(OEM)(罐) 40''S', '草本潤喉錠(OEM)(罐) 60''S');
