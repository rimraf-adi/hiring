import { NextRequest, NextResponse } from 'next/server';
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

    // Get activity logs with candidate and actor info joined
    const logs = db.prepare(`
      SELECT
        al.id, al.candidate_id, al.actor_id, al.action_type, al.action_details, al.created_at,
        c.first_name AS candidate_first_name, c.last_name AS candidate_last_name,
        u.full_name AS actor_name, u.email AS actor_email
      FROM activity_logs al
      LEFT JOIN candidates c ON al.candidate_id = c.id
      LEFT JOIN users u ON al.actor_id = u.id
      WHERE al.organization_id = ?
      ORDER BY al.created_at DESC
      LIMIT 200
    `).all(org.id);

    // Parse action_details JSON strings
    const parsedLogs = (logs as any[]).map(log => ({
      ...log,
      action_details: log.action_details ? JSON.parse(log.action_details) : {},
    }));

    return NextResponse.json(parsedLogs);
  } catch (err) {
    console.error('Get activity logs error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
