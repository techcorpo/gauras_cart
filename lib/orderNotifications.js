// Called inside the same transaction as the manufacturer's change.
export async function notifyFarmers(client, orderId, type, value, { directOnly = false } = {}) {
  await client.query(`
    INSERT INTO order_notifications (user_id, order_id, event_type, event_value, is_direct)
    SELECT DISTINCT recipients.user_id, recipients.order_id, $2, $3, recipients.is_direct
    FROM (
      SELECT o.buyer_user_id AS user_id, o.id AS order_id, true AS is_direct
        FROM orders o WHERE o.id=$1 AND o.buyer_user_id IS NOT NULL
      UNION
      SELECT a.farmer_id, a.farmer_order_id, false
        FROM order_items oi JOIN order_item_allocations a ON a.order_item_id=oi.id
       WHERE oi.order_id=$1 AND a.farmer_id IS NOT NULL AND a.farmer_order_id IS NOT NULL AND NOT $4
    ) recipients`, [orderId, type, value == null ? null : String(value), directOnly]);
}
