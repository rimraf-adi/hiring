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
    const jobs = db.prepare(
      'SELECT id, organization_id, title, description, status, created_by, created_at, updated_at FROM job_openings WHERE organization_id = ? ORDER BY created_at DESC'
    ).all(org.id);

    return NextResponse.json(jobs);
  } catch (err) {
    console.error('Get jobs error:', err);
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

    const member = requireOrgAccess(auth.user.id, org.id, ['admin', 'hiring_manager']);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const { title, description } = await request.json();
    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const db = getDb();
    const jobId = uuidv4();

    db.prepare(
      'INSERT INTO job_openings (id, organization_id, title, description, status, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(jobId, org.id, title, description || null, 'open', auth.user.id);

    const job = db.prepare('SELECT * FROM job_openings WHERE id = ?').get(jobId);

    return NextResponse.json(job);
  } catch (err) {
    console.error('Create job error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
