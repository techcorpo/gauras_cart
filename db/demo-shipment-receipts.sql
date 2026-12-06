ALTER TABLE consignments ADD COLUMN IF NOT EXISTS demo_vehicle_type TEXT;
CREATE TABLE IF NOT EXISTS farmer_order_receipts (
  order_id UUID PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
