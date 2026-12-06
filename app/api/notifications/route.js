import { NextResponse } from 'next/server';
import { query } from '../../../lib/db';
import { requireRole } from '../../../lib/auth';

export async function GET(req) {
  try {
    const user = requireRole(req, 'farmer');
    const result = await query(`SELECT n.id, n.order_id, n.event_type, n.event_value, n.is_direct, n.created_at, n.read_at, o.order_number
      FROM order_notifications n JOIN orders o ON o.id=n.order_id
      WHERE n.user_id=$1 ORDER BY n.created_at DESC LIMIT 50`, [user.id]);
    const count = await query('SELECT COUNT(*)::int AS count FROM order_notifications WHERE user_id=$1 AND read_at IS NULL', [user.id]);
    return NextResponse.json({ notifications: result.rows, unread: count.rows[0].count });
  } catch (e) { return NextResponse.json({ error: e.error || 'Failed to load notifications' }, { status: e.status || 500 }); }
}

export async function PATCH(req) {
  try {
    const user = requireRole(req, 'farmer');
    const { id } = await req.json();
    if (!id) return NextResponse.json({ error: 'Notification ID required' }, { status: 400 });
    await query('UPDATE order_notifications SET read_at=COALESCE(read_at, now()) WHERE id=$1 AND user_id=$2', [id, user.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ error: e.error || 'Failed to update notification' }, { status: e.status || 500 }); }
}
