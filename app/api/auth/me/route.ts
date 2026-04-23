import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';

export async function GET() {
  try {
    const auth = await getAuthUser();

    if (!auth) {
      return NextResponse.json({ user: null, orgMember: null });
    }

    return NextResponse.json(auth);
  } catch (err) {
    console.error('Auth check error:', err);
    return NextResponse.json({ user: null, orgMember: null });
  }
}
