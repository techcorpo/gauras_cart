import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/auth';

export async function POST(req) {
  try {
    const user = requireRole(req, 'farmer');
    const { orderId } = await req.json();
    const order = await query("SELECT id, total_amount FROM orders WHERE id=$1 AND buyer_user_id=$2 AND status <> 'cancelled' AND payment_status <> 'paid'", [orderId, user.id]);
    if (!order.rowCount) return NextResponse.json({ error: 'Order is unavailable for a test payment.' }, { status: 404 });
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await query("INSERT INTO demo_payment_sessions (token_hash, order_id, user_id, amount, expires_at) VALUES ($1,$2,$3,$4,now() + interval '15 minutes')", [hash, orderId, user.id, order.rows[0].total_amount]);
    return NextResponse.json({ token });
  } catch (e) { return NextResponse.json({ error: e.error || 'Could not start test payment.' }, { status: e.status || 500 }); }
}
