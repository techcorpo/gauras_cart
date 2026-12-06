CREATE TABLE IF NOT EXISTS demo_payment_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  result TEXT CHECK (result IN ('success', 'failure')),
  method TEXT CHECK (method IN ('upi', 'debit_card', 'credit_card')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_demo_payment_order ON demo_payment_sessions(order_id, created_at DESC);
