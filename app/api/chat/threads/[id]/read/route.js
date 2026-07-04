import { NextResponse } from 'next/server';
import { requireRole } from '../../../../../../lib/auth';
import { query } from '../../../../../../lib/db';
import { requireThreadMember } from '../../../../../../lib/chat';

export async function POST(req, { params }) {
  try {
    const user = requireRole(req);
    await requireThreadMember(params.id, user.id);
    await query(
      `UPDATE chat_messages SET read_at=now()
       WHERE thread_id=$1 AND sender_id<>$2 AND read_at IS NULL`,
      [params.id, user.id]
    );
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}
