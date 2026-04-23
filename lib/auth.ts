import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { getDb } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'hireboard-dev-secret-change-in-production';
const COOKIE_NAME = 'hireboard_token';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function createToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch {
    return null;
  }
}

export async function setAuthCookie(userId: string) {
  const token = createToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string | null;
}

export interface OrgMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: 'admin' | 'hiring_manager' | 'reviewer';
  email: string;
  full_name: string | null;
  status: 'pending' | 'active' | 'inactive';
}

export async function getAuthUser(): Promise<{ user: AuthUser; orgMember: OrgMember | null } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const db = getDb();

  const user = db.prepare('SELECT id, email, full_name FROM users WHERE id = ?').get(payload.userId) as AuthUser | undefined;
  if (!user) return null;

  const orgMember = db.prepare(
    'SELECT id, organization_id, user_id, role, email, full_name, status FROM org_members WHERE user_id = ? AND status = ? LIMIT 1'
  ).get(user.id, 'active') as OrgMember | undefined;

  return { user, orgMember: orgMember || null };
}

/**
 * Check if user is a member of the given org and optionally require specific roles.
 */
export function requireOrgAccess(
  userId: string,
  organizationId: string,
  requiredRoles?: string[]
): OrgMember | null {
  const db = getDb();
  const member = db.prepare(
    'SELECT id, organization_id, user_id, role, email, full_name, status FROM org_members WHERE user_id = ? AND organization_id = ? AND status = ?'
  ).get(userId, organizationId, 'active') as OrgMember | undefined;

  if (!member) return null;
  if (requiredRoles && !requiredRoles.includes(member.role)) return null;

  return member;
}
