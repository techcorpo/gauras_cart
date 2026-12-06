import { NextResponse } from 'next/server';
import { query } from '../../../../../lib/db';
import { requireRole } from '../../../../../lib/auth';
export async function GET(req) {
  try {
    const u = requireRole(req, 'farmer');
    const orders = await query(`SELECT o.id,o.order_number,o.status,o.payment_status,o.season,o.total_amount,o.created_at,
      s.name AS distributor_name,
      r.received_at,
      (SELECT COALESCE(json_agg(row_to_json(shipments)), '[]'::json) FROM (
        SELECT DISTINCT c.id, c.consignment_no, c.driver_name, c.vehicle_no, c.notes, c.demo_vehicle_type
        FROM consignments c
        WHERE c.id=o.consignment_id OR c.id IN (
          SELECT po.consignment_id FROM order_items fi
          JOIN order_items pi ON pi.id=fi.aggregated_into
          JOIN orders po ON po.id=pi.order_id
          WHERE fi.order_id=o.id AND po.consignment_id IS NOT NULL
        )
      ) shipments) AS shipments,
      (SELECT d.result FROM demo_payment_sessions d WHERE d.order_id=o.id AND d.user_id=o.buyer_user_id AND d.result IS NOT NULL ORDER BY d.completed_at DESC LIMIT 1) AS demo_payment_result,
      (SELECT id FROM users WHERE org_id=s.id ORDER BY created_at ASC LIMIT 1) AS chat_user_id
      FROM orders o JOIN organizations s ON s.id=o.seller_id
      LEFT JOIN farmer_order_receipts r ON r.order_id=o.id AND r.farmer_id=o.buyer_user_id
      WHERE o.buyer_user_id=$1 ORDER BY o.created_at DESC`, [u.id]);
    const ids = orders.rows.map(o=>o.id); let byOrder={};
    if (ids.length) {
      const items = await query(`SELECT oi.id AS order_item_id,oi.order_id,oi.quantity,oi.unit_price,oi.transport_charge,oi.line_total + COALESCE(oi.transport_charge, 0) AS line_total,
        p.name AS product_name,p.unit, a.status AS alloc_status, a.payment_status AS alloc_payment
        FROM order_items oi JOIN products p ON p.id=oi.product_id
        LEFT JOIN order_item_allocations a ON a.order_item_id=oi.aggregated_into AND a.farmer_order_id=oi.order_id
        WHERE oi.order_id = ANY($1)`, [ids]);
      items.rows.forEach(r=>{(byOrder[r.order_id]=byOrder[r.order_id]||[]).push(r);});
    }
    return NextResponse.json({ orders: orders.rows.map(o=>({ ...o, items: byOrder[o.id]||[] })) });
  } catch (e) { return NextResponse.json({ error: e.error||'Failed' }, { status: e.status||500 }); }
}
