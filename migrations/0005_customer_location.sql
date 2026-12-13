-- Migration number: 0005 	 2026-12-12T00:00:00.000Z
-- Última ubicación de entrega que el cliente envió por WhatsApp.
ALTER TABLE customers ADD COLUMN location_url TEXT;
ALTER TABLE customers ADD COLUMN location_label TEXT;
ALTER TABLE customers ADD COLUMN location_at TEXT;
