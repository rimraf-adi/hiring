import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthUser, requireOrgAccess } from '@/lib/auth';

function getOrgBySlug(slug: string) {
  const db = getDb();
  return db.prepare('SELECT id, name, slug FROM organizations WHERE slug = ?').get(slug) as { id: string } | undefined;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug, id } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id, ['admin', 'hiring_manager']);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const { status } = await request.json();

    const db = getDb();
    db.prepare(
      'UPDATE job_openings SET status = ?, updated_at = datetime(\'now\') WHERE id = ? AND organization_id = ?'
    ).run(status, id, org.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Update job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug, id } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id, ['admin', 'hiring_manager']);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const db = getDb();
    db.prepare('DELETE FROM job_openings WHERE id = ? AND organization_id = ?').run(id, org.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('Delete job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
