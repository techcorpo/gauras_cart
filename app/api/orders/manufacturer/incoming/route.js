import { NextResponse } from 'next/server';
import { query } from '../../../../../lib/db';
import { requireRole } from '../../../../../lib/auth';
import { getOrgId } from '../../../../../lib/orgs';

// Orders where this manufacturer is the seller: distributor POs (buyer_org_id)
// AND direct farmer orders (buyer_user_id) when merchant buying is enabled.
export async function GET(req) {
  try {
    const u = requireRole(req, 'manufacturer');
    const orgId = await getOrgId(u.id);
    const pos = await query(`
      SELECT o.id,o.order_number,o.status,o.payment_status,o.season,o.total_amount,o.created_at,
             (SELECT d.result FROM demo_payment_sessions d WHERE d.order_id=o.id AND d.result IS NOT NULL ORDER BY d.completed_at DESC LIMIT 1) AS demo_payment_result,
             (SELECT COUNT(DISTINCT a.farmer_order_id)::int FROM order_item_allocations a JOIN order_items oi ON oi.id=a.order_item_id WHERE oi.order_id=o.id) AS farmer_order_count,
             (SELECT COUNT(DISTINCT a.farmer_order_id)::int FROM order_item_allocations a JOIN order_items oi ON oi.id=a.order_item_id
               WHERE oi.order_id=o.id AND (SELECT d.result FROM demo_payment_sessions d WHERE d.order_id=a.farmer_order_id AND d.result IS NOT NULL ORDER BY d.completed_at DESC LIMIT 1)='success') AS farmer_payments_made,
             (SELECT COUNT(DISTINCT r.order_id)::int FROM farmer_order_receipts r WHERE r.order_id=o.id OR r.order_id IN (
                SELECT a.farmer_order_id FROM order_item_allocations a JOIN order_items oi ON oi.id=a.order_item_id WHERE oi.order_id=o.id
             )) AS receipts_confirmed,
             o.buyer_org_id, o.buyer_user_id,
             COALESCE(d.name, fu.full_name) AS distributor_name,
             COALESCE(o.buyer_user_id, (SELECT id FROM users WHERE org_id=o.buyer_org_id ORDER BY created_at ASC LIMIT 1)) AS chat_user_id,
             CASE WHEN o.buyer_org_id IS NOT NULL THEN 'distributor' ELSE 'farmer' END AS buyer_kind
        FROM orders o
        LEFT JOIN organizations d ON d.id=o.buyer_org_id
        LEFT JOIN users fu ON fu.id=o.buyer_user_id
       WHERE o.seller_id=$1
       ORDER BY o.created_at DESC`, [orgId]);
    const ids = pos.rows.map(p=>p.id); let byOrder={};
    if (ids.length) {
      const items = await query(`SELECT oi.id, oi.order_id,oi.quantity,oi.unit_price,oi.transport_charge,oi.line_total + COALESCE(oi.transport_charge, 0) AS line_total,p.name AS product_name,p.unit
        FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id = ANY($1)`, [ids]);
      items.rows.forEach(r=>{(byOrder[r.order_id]=byOrder[r.order_id]||[]).push(r);});
    }
    return NextResponse.json({ pos: pos.rows.map(p=>({ ...p, items: byOrder[p.id]||[] })) });
  } catch (e) { return NextResponse.json({ error: e.error||'Failed' }, { status: e.status||500 }); }
}
