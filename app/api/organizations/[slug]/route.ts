import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = await params;
    const db = getDb();

    const org = db.prepare('SELECT id, name, slug, created_by, created_at FROM organizations WHERE slug = ?').get(slug) as any;
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Verify user is a member
    const member = db.prepare(
      'SELECT id FROM org_members WHERE user_id = ? AND organization_id = ? AND status = ?'
    ).get(auth.user.id, org.id, 'active');

    if (!member) {
      return NextResponse.json({ error: 'You do not have access to this organization' }, { status: 403 });
    }

    return NextResponse.json(org);
  } catch (err) {
    console.error('Get org error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
