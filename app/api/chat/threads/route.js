import { NextResponse } from 'next/server';
import { requireRole } from '../../../../lib/auth';
import { query } from '../../../../lib/db';

export async function GET(req) {
  try {
    const user = requireRole(req);
    const r = await query(
      `SELECT t.id AS thread_id,
              CASE WHEN t.user_low_id=$1 THEN t.user_high_id ELSE t.user_low_id END AS other_user_id,
              ou.full_name AS other_name, ou.role AS other_role, ou.phone AS other_phone,
              t.last_message_at,
              (SELECT body FROM chat_messages m WHERE m.thread_id=t.id ORDER BY created_at DESC LIMIT 1) AS last_body,
              (SELECT COUNT(*)::int FROM chat_messages m WHERE m.thread_id=t.id AND m.sender_id<>$1 AND m.read_at IS NULL) AS unread_count
       FROM chat_threads t
       JOIN users ou ON ou.id = CASE WHEN t.user_low_id=$1 THEN t.user_high_id ELSE t.user_low_id END
       WHERE t.user_low_id=$1 OR t.user_high_id=$1
       ORDER BY COALESCE(t.last_message_at, t.created_at) DESC`,
      [user.id]
    );
    return NextResponse.json({ threads: r.rows });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}
