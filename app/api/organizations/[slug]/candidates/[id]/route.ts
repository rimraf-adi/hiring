import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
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

    const { currentStage } = await request.json();

    const db = getDb();

    // Get current stage
    const candidate = db.prepare('SELECT current_stage FROM candidates WHERE id = ? AND organization_id = ?').get(id, org.id) as { current_stage: string } | undefined;
    if (!candidate) {
      return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });
    }

    const fromStage = candidate.current_stage;
    const transitionId = uuidv4();
    const activityLogId = uuidv4();

    const transaction = db.transaction(() => {
      // Update candidate
      db.prepare(
        'UPDATE candidates SET current_stage = ?, updated_at = datetime(\'now\') WHERE id = ? AND organization_id = ?'
      ).run(currentStage, id, org.id);

      // Log stage transition
      db.prepare(
        'INSERT INTO stage_transitions (id, organization_id, candidate_id, from_stage, to_stage, transitioned_by) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(transitionId, org.id, id, fromStage, currentStage, auth.user.id);

      // Activity log
      db.prepare(
        'INSERT INTO activity_logs (id, organization_id, candidate_id, actor_id, action_type, action_details) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        activityLogId, org.id, id, auth.user.id, 'stage_transition',
        JSON.stringify({ from_stage: fromStage, to_stage: currentStage })
      );
    });

    transaction();

    const updated = db.prepare('SELECT * FROM candidates WHERE id = ?').get(id);

    return NextResponse.json(updated);
  } catch (err) {
    console.error('Update candidate error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
