import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json({ user: null, orgMember: null, orgSlug: null });
    }

    // Get org slug if user is a member
    let orgSlug: string | null = null;
    if (auth.orgMember) {
      const db = getDb();
      const org = db.prepare('SELECT slug FROM organizations WHERE id = ?').get(auth.orgMember.organization_id) as { slug: string } | undefined;
      orgSlug = org?.slug || null;
    }

    return NextResponse.json({ ...auth, orgSlug });
  } catch (err) {
    console.error('Auth check error:', err);
    return NextResponse.json({ user: null, orgMember: null, orgSlug: null });
  }
}
