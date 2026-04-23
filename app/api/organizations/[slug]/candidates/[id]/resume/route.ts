import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '@/lib/db';
import { getAuthUser, requireOrgAccess } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

function getOrgBySlug(slug: string) {
  const db = getDb();
  return db.prepare('SELECT id, name, slug FROM organizations WHERE slug = ?').get(slug) as { id: string } | undefined;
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

    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Validate file type
    if (!file.type.includes('pdf') && !file.type.includes('document')) {
      return NextResponse.json({ error: 'Only PDF and document files are allowed' }, { status: 400 });
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File size must be less than 10MB' }, { status: 400 });
    }

    // Create storage directory
    const resumeDir = path.join(process.cwd(), 'data', 'resumes', org.id, id);
    fs.mkdirSync(resumeDir, { recursive: true });

    // Save file
    const fileName = `${Date.now()}_${file.name}`;
    const filePath = path.join(resumeDir, fileName);
    const bytes = await file.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(bytes));

    // Log activity
    const db = getDb();
    const activityLogId = uuidv4();
    db.prepare(
      'INSERT INTO activity_logs (id, organization_id, candidate_id, actor_id, action_type, action_details) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      activityLogId, org.id, id, auth.user.id, 'resume_uploaded',
      JSON.stringify({ file_name: file.name, file_size: file.size })
    );

    // Return a URL to download
    const resumeUrl = `/api/organizations/${slug}/candidates/${id}/resume?file=${encodeURIComponent(fileName)}`;

    return NextResponse.json({ resumeUrl, fileName: file.name });
  } catch (err) {
    console.error('Upload resume error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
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

    const url = new URL(request.url);
    const fileName = url.searchParams.get('file');

    if (!fileName) {
      return NextResponse.json({ error: 'File name is required' }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), 'data', 'resumes', org.id, id, fileName);

    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const buffer = fs.readFileSync(filePath);
    const headers = new Headers();
    headers.set('Content-Type', 'application/octet-stream');
    headers.set('Content-Disposition', `attachment; filename="${fileName}"`);

    return new NextResponse(buffer, { headers });
  } catch (err) {
    console.error('Get resume error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
