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
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug, id } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const db = getDb();

    // Get reviews with reviewer info
    const reviews = db.prepare(`
      SELECT cr.id, cr.candidate_id, cr.reviewer_id, cr.rating, cr.notes, cr.created_at,
             u.full_name AS reviewer_name, u.email AS reviewer_email
      FROM candidate_reviews cr
      LEFT JOIN users u ON cr.reviewer_id = u.id
      WHERE cr.candidate_id = ?
      ORDER BY cr.created_at DESC
    `).all(id);

    return NextResponse.json(reviews);
  } catch (err) {
    console.error('Get reviews error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const auth = await getAuthUser();
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug, id } = await params;
    const org = getOrgBySlug(slug);
    if (!org) return NextResponse.json({ error: 'Organization not found' }, { status: 404 });

    const member = requireOrgAccess(auth.user.id, org.id);
    if (!member) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const { rating, notes } = await request.json();

    const db = getDb();

    // Check if user already reviewed
    const existing = db.prepare(
      'SELECT id FROM candidate_reviews WHERE candidate_id = ? AND reviewer_id = ?'
    ).get(id, auth.user.id) as { id: string } | undefined;

    const activityLogId = uuidv4();

    if (existing) {
      // Update
      db.prepare(
        'UPDATE candidate_reviews SET rating = ?, notes = ?, updated_at = datetime(\'now\') WHERE id = ?'
      ).run(rating, notes || null, existing.id);

      db.prepare(
        'INSERT INTO activity_logs (id, organization_id, candidate_id, actor_id, action_type, action_details) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(activityLogId, org.id, id, auth.user.id, 'review_updated', JSON.stringify({ rating, notes }));
    } else {
      // Insert
      const reviewId = uuidv4();
      db.prepare(
        'INSERT INTO candidate_reviews (id, candidate_id, reviewer_id, rating, notes) VALUES (?, ?, ?, ?, ?)'
      ).run(reviewId, id, auth.user.id, rating, notes || null);

      db.prepare(
        'INSERT INTO activity_logs (id, organization_id, candidate_id, actor_id, action_type, action_details) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(activityLogId, org.id, id, auth.user.id, 'review_added', JSON.stringify({ rating, notes }));
    }

    // Re-fetch reviews with user info
    const reviews = db.prepare(`
      SELECT cr.id, cr.candidate_id, cr.reviewer_id, cr.rating, cr.notes, cr.created_at,
             u.full_name AS reviewer_name, u.email AS reviewer_email
      FROM candidate_reviews cr
      LEFT JOIN users u ON cr.reviewer_id = u.id
      WHERE cr.candidate_id = ?
      ORDER BY cr.created_at DESC
    `).all(id);

    return NextResponse.json(reviews);
  } catch (err) {
    console.error('Save review error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
