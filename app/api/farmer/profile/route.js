import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '../../../../lib/db';
import { requireRole } from '../../../../lib/auth';
export async function PUT(req) {
  try {
    const u = requireRole(req, 'farmer');
    const { full_name, phone, email, address, current_pin, new_pin } = await req.json();
    if (!full_name || !String(full_name).trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    if (!phone || !String(phone).trim()) return NextResponse.json({ error: 'Mobile number is required' }, { status: 400 });

    let passwordHash = null;
    if (new_pin) {
      if (!/^[0-9]{4}$/.test(String(new_pin))) return NextResponse.json({ error: 'New PIN must be exactly 4 digits' }, { status: 400 });
      if (!current_pin) return NextResponse.json({ error: 'Current PIN is required to change PIN' }, { status: 400 });
      const existing = await query('SELECT password_hash FROM users WHERE id=$1', [u.id]);
      if (existing.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const ok = await bcrypt.compare(String(current_pin), existing.rows[0].password_hash);
      if (!ok) return NextResponse.json({ error: 'Current PIN is incorrect' }, { status: 400 });
      passwordHash = await bcrypt.hash(String(new_pin), 10);
    }

    const r = await query(`UPDATE users SET full_name=$1,phone=$2,email=$3,address=$4,password_hash=COALESCE($5,password_hash),updated_at=now()
      WHERE id=$6 RETURNING id,full_name,phone,email,address`,
      [full_name.trim(), phone.trim(), (email&&email.trim())||null, (address&&address.trim())||null, passwordHash, u.id]);
    return NextResponse.json({ message: 'Profile updated', profile: r.rows[0] });
  } catch (e) {
    if (e.code === '23505') return NextResponse.json({ error: 'That mobile number or email is already in use' }, { status: 409 });
    return NextResponse.json({ error: e.error||'Failed' }, { status: e.status||500 });
  }
}
