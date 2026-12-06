import { NextResponse } from 'next/server';
import { query } from '../../../../../../lib/db';
import { requireRole } from '../../../../../../lib/auth';

export async function POST(req, { params }) {
  try {
    const user = requireRole(req, 'farmer');
    const result = await query(`INSERT INTO farmer_order_receipts (order_id, farmer_id)
      SELECT o.id, $2 FROM orders o WHERE o.id=$1 AND o.buyer_user_id=$2
      AND EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id=o.id)
      AND NOT EXISTS (
        SELECT 1 FROM order_items oi
        LEFT JOIN order_item_allocations a ON a.order_item_id=oi.aggregated_into AND a.farmer_order_id=o.id
        WHERE oi.order_id=o.id AND COALESCE(a.status, o.status) <> 'delivered'
      )
      ON CONFLICT (order_id) DO UPDATE SET order_id=EXCLUDED.order_id
      RETURNING received_at`, [params.id, user.id]);
    if (!result.rowCount) return NextResponse.json({ error: 'Receipt can be confirmed after delivery.' }, { status: 409 });
    return NextResponse.json({ received_at: result.rows[0].received_at });
  } catch (e) { return NextResponse.json({ error: e.error || 'Could not confirm receipt.' }, { status: e.status || 500 }); }
}
