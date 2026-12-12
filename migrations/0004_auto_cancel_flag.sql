-- Migration number: 0004 	 2026-12-12T00:00:00.000Z
-- Los pedidos anteriores al sistema de estados no se cancelan automáticamente.
ALTER TABLE orders ADD COLUMN auto_cancel INTEGER NOT NULL DEFAULT 1;
UPDATE orders SET auto_cancel = 0;
