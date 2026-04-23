import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { getAuthUser, requireOrgAccess } from '@/lib/auth';

function getOrgBySlug(slug: string) {
  const db = getDb();
  return db.prepare('SELECT id, name, slug FROM organizations WHERE slug = ?').get(slug) as { id: string; name: string; slug: string } | undefined;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const db = getDb();
    const members = db.prepare(
      'SELECT id, organization_id, user_id, role, email, full_name, status, created_at FROM org_members WHERE organization_id = ? ORDER BY created_at ASC'
    ).all(org.id);

    return NextResponse.json(members);
  } catch (err) {
    console.error('Get members error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id, ['admin']);
    if (!member) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

    const { email, role } = await request.json();
    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required' }, { status: 400 });
    }

    const db = getDb();

    // Check if already a member
    const existing = db.prepare(
      'SELECT id FROM org_members WHERE organization_id = ? AND email = ?'
    ).get(org.id, email);

    if (existing) {
      return NextResponse.json({ error: 'This user is already a member of your organization' }, { status: 409 });
    }

    const memberId = uuidv4();

    // Check if user already has an account
    const existingUser = db.prepare('SELECT id, full_name FROM users WHERE email = ?').get(email) as { id: string; full_name: string | null } | undefined;

    db.prepare(
      'INSERT INTO org_members (id, organization_id, user_id, role, email, full_name, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      memberId,
      org.id,
      existingUser?.id || null,
      role,
      email,
      existingUser?.full_name || null,
      existingUser ? 'active' : 'pending'
    );

    // Re-fetch all members
    const members = db.prepare(
      'SELECT id, organization_id, user_id, role, email, full_name, status, created_at FROM org_members WHERE organization_id = ? ORDER BY created_at ASC'
    ).all(org.id);

    return NextResponse.json(members);
  } catch (err) {
    console.error('Invite member error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const adminMember = requireOrgAccess(auth.user.id, org.id, ['admin']);
    if (!adminMember) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

    const { memberId, role } = await request.json();
    if (!memberId || !role) {
      return NextResponse.json({ error: 'Member ID and role are required' }, { status: 400 });
    }

    const db = getDb();
    db.prepare('UPDATE org_members SET role = ? WHERE id = ? AND organization_id = ?').run(role, memberId, org.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Update member error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const adminMember = requireOrgAccess(auth.user.id, org.id, ['admin']);
    if (!adminMember) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

    const { memberId } = await request.json();
    if (!memberId) {
      return NextResponse.json({ error: 'Member ID is required' }, { status: 400 });
    }

    const db = getDb();
    db.prepare('DELETE FROM org_members WHERE id = ? AND organization_id = ?').run(memberId, org.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Remove member error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
