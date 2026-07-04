import { NextResponse } from 'next/server';
import { requireRole } from '../../../../../../lib/auth';
import { query } from '../../../../../../lib/db';
import { requireThreadMember } from '../../../../../../lib/chat';

export async function GET(req, { params }) {
  try {
    const user = requireRole(req);
    await requireThreadMember(params.id, user.id);
    const since = new URL(req.url).searchParams.get('since');
    const rows = since
      ? await query(
          `SELECT id, sender_id, body, order_id, attachments, created_at, read_at
           FROM chat_messages WHERE thread_id=$1 AND date_trunc('milliseconds', created_at) > $2::timestamptz ORDER BY created_at ASC`,
          [params.id, since]
        )
      : await query(
          `SELECT id, sender_id, body, order_id, attachments, created_at, read_at
           FROM chat_messages WHERE thread_id=$1 ORDER BY created_at ASC LIMIT 200`,
          [params.id]
        );
    await query(
      `UPDATE chat_messages SET read_at=now()
       WHERE thread_id=$1 AND sender_id<>$2 AND read_at IS NULL`,
      [params.id, user.id]
    );
    return NextResponse.json({ messages: rows.rows });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const user = requireRole(req);
    await requireThreadMember(params.id, user.id);
    const { body, order_id } = await req.json();
    const text = (body || '').toString().trim();
    if (!text) return NextResponse.json({ error: 'Empty message' }, { status: 400 });
    if (text.length > 2000) return NextResponse.json({ error: 'Message too long (max 2000)' }, { status: 400 });
    const r = await query(
      `INSERT INTO chat_messages (thread_id, sender_id, body, order_id)
       VALUES ($1,$2,$3,$4)
       RETURNING id, sender_id, body, order_id, attachments, created_at, read_at`,
      [params.id, user.id, text, order_id || null]
    );
    await query(`UPDATE chat_threads SET last_message_at=now() WHERE id=$1`, [params.id]);
    return NextResponse.json({ message: r.rows[0] });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}
