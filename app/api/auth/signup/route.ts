import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { hashPassword, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const db = getDb();

    // Check if user already exists
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const userId = uuidv4();
    const passwordHash = await hashPassword(password);

    db.prepare(
      'INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)'
    ).run(userId, email, passwordHash, fullName || null);

    // Check if this user was pre-invited to an org
    const pendingMember = db.prepare(
      'SELECT id, organization_id FROM org_members WHERE email = ? AND status = ? AND user_id IS NULL'
    ).get(email, 'pending') as { id: string; organization_id: string } | undefined;

    if (pendingMember) {
      db.prepare(
        'UPDATE org_members SET user_id = ?, full_name = ?, status = ?, joined_at = datetime(\'now\') WHERE id = ?'
      ).run(userId, fullName || null, 'active', pendingMember.id);
    }

    await setAuthCookie(userId);

    return NextResponse.json({
      user: { id: userId, email, full_name: fullName || null },
    });
  } catch (err) {
    console.error('Signup error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
