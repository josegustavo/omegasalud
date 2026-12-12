-- Migration number: 0003 	 2026-12-12T00:00:00.000Z
-- Montos en céntimos, líneas de pedido, stock con historial.

ALTER TABLE orders ADD COLUMN total_cents INTEGER;
UPDATE orders SET total_cents = CAST(ROUND(total * 100) AS INTEGER);
ALTER TABLE orders ADD COLUMN checkout_id TEXT;
ALTER TABLE orders ADD COLUMN notification_status TEXT DEFAULT 'pending'; -- pending | sent | failed | invalid_number
ALTER TABLE orders ADD COLUMN status_note TEXT;
ALTER TABLE orders ADD COLUMN updated_at TEXT;
UPDATE orders SET updated_at = created_at, notification_status = 'sent';

CREATE INDEX idx_orders_status_created ON orders(status, created_at);
CREATE INDEX idx_orders_checkout ON orders(checkout_id);
CREATE INDEX idx_orders_created ON orders(created_at);

-- Líneas de pedido con el precio congelado al momento de la compra.
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL REFERENCES orders(id),
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- Pedidos anteriores: pasar el JSON de items a filas.
INSERT INTO order_items (order_id, product_id, name, unit_price_cents, quantity)
SELECT o.id,
       json_extract(j.value, '$.id'),
       coalesce(json_extract(j.value, '$.name'), json_extract(j.value, '$.id')),
       CAST(ROUND(coalesce(json_extract(j.value, '$.price'), 0) * 100) AS INTEGER),
       max(1, coalesce(json_extract(j.value, '$.quantity'), 1))
FROM orders o, json_each(o.items) j
WHERE json_valid(o.items);

-- Stock: solo los productos con fila aquí controlan stock.
CREATE TABLE inventory (
  product_id TEXT PRIMARY KEY,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  low_threshold INTEGER,
  updated_at TEXT NOT NULL
);

CREATE TABLE inventory_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL,
  delta INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('entrada', 'venta', 'cancelacion', 'ajuste', 'merma', 'devolucion')),
  reason TEXT,
  order_id TEXT,
  actor TEXT,
  stock_after INTEGER,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_movements_product ON inventory_movements(product_id, id);
CREATE INDEX idx_movements_order ON inventory_movements(order_id);
