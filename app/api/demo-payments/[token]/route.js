import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '../../../../lib/db';

function tokenHash(token) {
  return /^[a-f0-9]{64}$/.test(token) ? crypto.createHash('sha256').update(token).digest('hex') : null;
}

export async function GET(req, { params }) {
  const hash = tokenHash(params.token);
  if (!hash) return NextResponse.json({ error: 'Invalid test payment link.' }, { status: 404 });
  try {
    const result = await query(`SELECT s.amount, s.result, s.method, s.expires_at, o.order_number,
      (s.expires_at <= now()) AS expired,
      (o.status = 'cancelled' OR o.payment_status = 'paid' OR o.total_amount <> s.amount) AS unavailable
      FROM demo_payment_sessions s JOIN orders o ON o.id=s.order_id WHERE s.token_hash=$1`, [hash]);
    if (!result.rowCount) return NextResponse.json({ error: 'Invalid test payment link.' }, { status: 404 });
    return NextResponse.json(result.rows[0], { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Could not load test payment.' }, { status: 500 }); }
}

export async function POST(req, { params }) {
  const hash = tokenHash(params.token);
  if (!hash) return NextResponse.json({ error: 'Invalid test payment link.' }, { status: 404 });
  try {
    const { result, method } = await req.json();
    if (!['success', 'failure'].includes(result) || !['upi', 'debit_card', 'credit_card'].includes(method)) return NextResponse.json({ error: 'Invalid test payment selection.' }, { status: 400 });
    const updated = await query(`UPDATE demo_payment_sessions s SET result=$2, method=$3, completed_at=now()
      FROM orders o WHERE s.token_hash=$1 AND s.order_id=o.id AND s.result IS NULL AND s.expires_at > now()
      AND o.status <> 'cancelled' AND o.payment_status <> 'paid' AND o.total_amount=s.amount RETURNING s.result`, [hash, result, method]);
    if (!updated.rowCount) return NextResponse.json({ error: 'This test payment is complete, expired, or the order has changed.' }, { status: 409 });
    return NextResponse.json({ result: updated.rows[0].result });
  } catch { return NextResponse.json({ error: 'Could not complete test payment.' }, { status: 500 }); }
}
