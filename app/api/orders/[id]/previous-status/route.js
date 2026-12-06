import { NextResponse } from 'next/server';
import { getClient } from '../../../../../lib/db';
import { requireRole } from '../../../../../lib/auth';
import { getOrgId } from '../../../../../lib/orgs';
import { notifyFarmers } from '../../../../../lib/orderNotifications';

const PREVIOUS = { confirmed: 'placed', shipped: 'confirmed', delivered: 'shipped' };

export async function PATCH(req, { params }) {
  const client = await getClient();
  try {
    const user = requireRole(req, 'manufacturer');
    const orgId = await getOrgId(user.id);
    const { expectedStatus } = await req.json();
    await client.query('BEGIN');
    const result = await client.query('SELECT status, consignment_id, buyer_org_id FROM orders WHERE id=$1 AND seller_id=$2 FOR UPDATE', [params.id, orgId]);
    if (!result.rowCount) throw { status: 404, error: 'Order not found' };
    const order = result.rows[0];
    const previous = PREVIOUS[order.status];
    if (!previous || order.status !== expectedStatus) throw { status: 409, error: 'Order status changed. Refresh and try again.' };
    if (order.status === 'delivered') {
      const receipts = await client.query(`SELECT 1 FROM farmer_order_receipts r WHERE r.order_id=$1 OR r.order_id IN (
        SELECT a.farmer_order_id FROM order_item_allocations a JOIN order_items oi ON oi.id=a.order_item_id WHERE oi.order_id=$1
      ) LIMIT 1`, [params.id]);
      if (receipts.rowCount) throw { status: 409, error: 'The farmer has confirmed receipt; this delivery cannot be reversed.' };
    }
    if (order.status === 'shipped' && order.consignment_id) {
      await client.query('DELETE FROM consignment_orders WHERE consignment_id=$1 AND order_id=$2', [order.consignment_id, params.id]);
    }
    await client.query('UPDATE orders SET status=$1, consignment_id=CASE WHEN $2 = $3 THEN NULL ELSE consignment_id END, updated_at=now() WHERE id=$4', [previous, order.status, 'shipped', params.id]);
    if (order.buyer_org_id) {
      await client.query('UPDATE order_item_allocations SET status=$1 WHERE order_item_id IN (SELECT id FROM order_items WHERE order_id=$2)', [previous, params.id]);
    }
    await notifyFarmers(client, params.id, 'status', previous);
    await client.query('COMMIT');
    return NextResponse.json({ status: previous });
  } catch (e) {
    await client.query('ROLLBACK');
    return NextResponse.json({ error: e.error || 'Failed to change order status' }, { status: e.status || 500 });
  } finally { client.release(); }
}
