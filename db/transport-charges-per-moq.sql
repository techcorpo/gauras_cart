-- Manufacturer transport charges, configured per MOQ and snapshotted per order line.
-- Safe to run more than once.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS transport_charges_per_moq NUMERIC NOT NULL DEFAULT 0;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS transport_charge NUMERIC NOT NULL DEFAULT 0;
