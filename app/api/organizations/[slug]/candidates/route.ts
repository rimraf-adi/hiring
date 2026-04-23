import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { getAuthUser, requireOrgAccess } from '@/lib/auth';

function getOrgBySlug(slug: string) {
  const db = getDb();
  return db.prepare('SELECT id, name, slug FROM organizations WHERE slug = ?').get(slug) as { id: string } | undefined;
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
    const candidates = db.prepare(
      'SELECT * FROM candidates WHERE organization_id = ? ORDER BY created_at DESC'
    ).all(org.id);

    return NextResponse.json(candidates);
  } catch (err) {
    console.error('Get candidates error:', err);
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

    const { firstName, lastName, email, phone, jobOpeningId } = await request.json();

    if (!firstName || !lastName || !email || !jobOpeningId) {
      return NextResponse.json({ error: 'First name, last name, email, and job opening are required' }, { status: 400 });
    }

    const db = getDb();
    const candidateId = uuidv4();
    const activityLogId = uuidv4();

    const transaction = db.transaction(() => {
      db.prepare(
        'INSERT INTO candidates (id, organization_id, job_opening_id, first_name, last_name, email, phone, current_stage) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(candidateId, org.id, jobOpeningId, firstName, lastName, email, phone || null, 'applied');

      // Log candidate creation
      db.prepare(
        'INSERT INTO activity_logs (id, organization_id, candidate_id, actor_id, action_type, action_details) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        activityLogId, org.id, candidateId, auth.user.id, 'candidate_created',
        JSON.stringify({ first_name: firstName, last_name: lastName, email })
      );
    });

    transaction();

    const candidate = db.prepare('SELECT * FROM candidates WHERE id = ?').get(candidateId);

    return NextResponse.json(candidate);
  } catch (err) {
    console.error('Create candidate error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
