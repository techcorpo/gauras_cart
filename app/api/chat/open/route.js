import { NextResponse } from 'next/server';
import { requireRole } from '../../../../lib/auth';
import { query } from '../../../../lib/db';
import { usersMayChat, getOrCreateThread } from '../../../../lib/chat';

export async function POST(req) {
  try {
    const user = requireRole(req);
    const { other_user_id, order_id } = await req.json();
    if (!other_user_id) return NextResponse.json({ error: 'other_user_id required' }, { status: 400 });

    const ok = await usersMayChat(user.id, other_user_id);
    if (!ok) return NextResponse.json({ error: 'No relationship allows chat with this user' }, { status: 403 });

    const thread = await getOrCreateThread(user.id, other_user_id);
    const other = await query(`SELECT id, full_name, role, phone FROM users WHERE id=$1`, [other_user_id]);
    const recent = await query(
      `SELECT id, sender_id, body, order_id, attachments, created_at, read_at
       FROM chat_messages WHERE thread_id=$1 ORDER BY created_at DESC LIMIT 50`,
      [thread.id]
    );
    await query(
      `UPDATE chat_messages SET read_at=now() WHERE thread_id=$1 AND sender_id<>$2 AND read_at IS NULL`,
      [thread.id, user.id]
    );
    return NextResponse.json({
      thread_id: thread.id,
      other_user: other.rows[0] || null,
      messages: recent.rows.reverse(),
      order_id: order_id || null,
    });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}
