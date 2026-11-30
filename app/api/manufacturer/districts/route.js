import { NextResponse } from 'next/server';
import { getClient } from '../../../../lib/db';
import { requireRole } from '../../../../lib/auth';
import { getOrgId } from '../../../../lib/orgs';

export async function PUT(req) {
  let client;
  try {
    const u = requireRole(req, 'manufacturer');
    const orgId = await getOrgId(u.id);
    if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });
    const { districtIds } = await req.json();
    if (!Array.isArray(districtIds) || districtIds.some(id => typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) {
      return NextResponse.json({ error: 'Invalid districts' }, { status: 400 });
    }
    const ids = [...new Set(districtIds)];
    client = await getClient();
    await client.query('BEGIN');
    const valid = await client.query('SELECT id FROM districts WHERE id = ANY($1::uuid[])', [ids]);
    if (valid.rowCount !== ids.length) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Invalid districts' }, { status: 400 });
    }
    await client.query('DELETE FROM manufacturer_districts WHERE manufacturer_id=$1', [orgId]);
    await client.query('INSERT INTO manufacturer_districts (manufacturer_id, district_id) SELECT $1, unnest($2::uuid[])', [orgId, ids]);
    await client.query('COMMIT');
    return NextResponse.json({ message: 'Saved', count: ids.length });
  } catch (e) {
    if (client) await client.query('ROLLBACK');
    return NextResponse.json({ error: e.error || 'Failed' }, { status: e.status || 500 });
  } finally { if (client) client.release(); }
}
