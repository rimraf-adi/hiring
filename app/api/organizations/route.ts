import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, slug } = await request.json();

    if (!name || !slug) {
      return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
    }

    const db = getDb();
    const cleanSlug = slug.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    // Check if slug already exists
    const existing = db.prepare('SELECT id FROM organizations WHERE slug = ?').get(cleanSlug);
    if (existing) {
      return NextResponse.json({ error: 'An organization with this slug already exists' }, { status: 409 });
    }

    const orgId = uuidv4();
    const memberId = uuidv4();

    const insertOrg = db.prepare(
      'INSERT INTO organizations (id, name, slug, created_by) VALUES (?, ?, ?, ?)'
    );
    const insertMember = db.prepare(
      'INSERT INTO org_members (id, organization_id, user_id, role, email, full_name, status, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime(\'now\'))'
    );

    const transaction = db.transaction(() => {
      insertOrg.run(orgId, name, cleanSlug, auth.user.id);
      insertMember.run(memberId, orgId, auth.user.id, 'admin', auth.user.email, auth.user.full_name, 'active');
    });

    transaction();

    return NextResponse.json({
      id: orgId,
      name,
      slug: cleanSlug,
    });
  } catch (err) {
    console.error('Create org error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
