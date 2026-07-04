import { NextResponse } from 'next/server';
import { query } from '../../../../lib/db';
import { requireRole } from '../../../../lib/auth';
export async function PUT(req) {
  try {
    const u = requireRole(req, 'farmer');
    const { district_id, block_id } = await req.json();
    if (!district_id) return NextResponse.json({ error: 'District is required' }, { status: 400 });
    const d = await query('SELECT 1 FROM districts WHERE id=$1', [district_id]);
    if (d.rowCount === 0) return NextResponse.json({ error: 'Invalid district' }, { status: 400 });
    if (block_id) {
      const b = await query('SELECT 1 FROM blocks WHERE id=$1 AND district_id=$2', [block_id, district_id]);
      if (b.rowCount === 0) return NextResponse.json({ error: 'Invalid block for this district' }, { status: 400 });
    }
    const r = await query('UPDATE users SET district_id=$1, block_id=$2,updated_at=now() WHERE id=$3 RETURNING id,district_id,block_id', [district_id, block_id || null, u.id]);
    return NextResponse.json({ message: 'Location updated', profile: r.rows[0] });
  } catch (e) { return NextResponse.json({ error: e.error || e.message || 'Failed' }, { status: e.status || 500 }); }
}
