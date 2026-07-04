// Shared chat helpers for API routes.
import { query } from './db';

// Verify two users may chat: an admin can chat with anyone; otherwise they must share at least one order.
export async function usersMayChat(aId, bId) {
  if (aId === bId) return false;
  const admin = await query(
    `SELECT 1 FROM users WHERE id IN ($1,$2) AND role='admin' LIMIT 1`, [aId, bId]
  );
  if (admin.rowCount > 0) return true;
  // Any order where one is buyer/placed_by and the other is in the seller org, or vice versa.
  const r = await query(
    `SELECT 1 FROM orders o
     LEFT JOIN users bu ON bu.id = o.buyer_user_id
     LEFT JOIN users pb ON pb.id = o.placed_by
     LEFT JOIN users su ON su.org_id = o.seller_id
     LEFT JOIN users bo ON bo.org_id = o.buyer_org_id
     WHERE ( (bu.id=$1 OR pb.id=$1 OR su.id=$1 OR bo.id=$1)
         AND (bu.id=$2 OR pb.id=$2 OR su.id=$2 OR bo.id=$2) )
     LIMIT 1`, [aId, bId]
  );
  return r.rowCount > 0;
}

export function pairIds(a, b) {
  return a < b ? { low: a, high: b } : { low: b, high: a };
}

export async function getOrCreateThread(aId, bId) {
  const { low, high } = pairIds(aId, bId);
  const upsert = await query(
    `INSERT INTO chat_threads (user_low_id, user_high_id)
     VALUES ($1,$2)
     ON CONFLICT (user_low_id, user_high_id) DO UPDATE SET user_low_id = EXCLUDED.user_low_id
     RETURNING id, user_low_id, user_high_id, last_message_at, created_at`,
    [low, high]
  );
  return upsert.rows[0];
}

export async function requireThreadMember(threadId, userId) {
  const r = await query(
    `SELECT id, user_low_id, user_high_id FROM chat_threads
     WHERE id=$1 AND (user_low_id=$2 OR user_high_id=$2)`, [threadId, userId]
  );
  if (r.rowCount === 0) throw { status: 404, error: 'Thread not found' };
  return r.rows[0];
}
