import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { verifyPassword, setAuthCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const db = getDb();

    const user = db.prepare('SELECT id, email, password_hash, full_name FROM users WHERE email = ?').get(email) as {
      id: string;
      email: string;
      password_hash: string;
      full_name: string | null;
    } | undefined;

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Get org member info
    const orgMember = db.prepare(
      'SELECT id, organization_id, user_id, role, email, full_name, status FROM org_members WHERE user_id = ? AND status = ? LIMIT 1'
    ).get(user.id, 'active') as any | undefined;

    // Get org slug if member
    let orgSlug: string | null = null;
    if (orgMember) {
      const org = db.prepare('SELECT slug FROM organizations WHERE id = ?').get(orgMember.organization_id) as { slug: string } | undefined;
      orgSlug = org?.slug || null;
    }

    await setAuthCookie(user.id);

    return NextResponse.json({
      user: { id: user.id, email: user.email, full_name: user.full_name },
      orgMember: orgMember || null,
      orgSlug,
    });
  } catch (err) {
    console.error('Signin error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
