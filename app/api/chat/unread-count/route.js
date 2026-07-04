import { NextResponse } from 'next/server';
import { requireRole } from '../../../../lib/auth';
import { query } from '../../../../lib/db';

export async function GET(req) {
  try {
    const user = requireRole(req);
    const r = await query(
      `SELECT COUNT(*)::int AS count
       FROM chat_messages m
       JOIN chat_threads t ON t.id = m.thread_id
       WHERE m.sender_id <> $1 AND m.read_at IS NULL
         AND (t.user_low_id=$1 OR t.user_high_id=$1)`,
      [user.id]
    );
    return NextResponse.json({ count: r.rows[0].count });
  } catch (e) {
    return NextResponse.json({ error: e.error || e.message || 'Error' }, { status: e.status || 500 });
  }
}
