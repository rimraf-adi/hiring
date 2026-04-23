# HireBoard Quick Start Guide

Get HireBoard up and running in 5 minutes!

## Prerequisites

- Supabase project (create one at https://supabase.com)
- Node.js 18+ and pnpm installed

## 1. Setup Supabase Connection

Your Supabase integration should already have these env vars set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

If not, add them manually in your project settings.

## 2. Create Database Schema (2 min)

1. Go to your Supabase dashboard
2. Open **SQL Editor**
3. Create new query
4. Copy content from `/scripts/01_create_schema.sql`
5. Paste and click **Run**

Boom! Your database is ready with all tables, indexes, RLS policies, and triggers.

## 3. Create Storage Bucket (1 min)

1. Go to **Storage** in Supabase
2. Click **New Bucket**
3. Name: `resumes`
4. Privacy: **Private**
5. Create!

## 4. Start the App (2 min)

```bash
pnpm install
pnpm dev
```

Visit http://localhost:3000

## 5. Test It Out!

### Test as Admin
1. Sign up with your email
2. Create an organization (e.g., "Demo Corp")
3. You're now admin of your org!
4. Go to Settings to invite teammates

### Test as Team Member
1. Open another browser/private window
2. In Settings, invite teammate@example.com as "Reviewer"
3. Sign up in new window with that email
4. You can now view & review candidates but can't move them

### Create Your First Job & Candidate
1. As admin, go to Settings → Job Openings
2. Create a position (e.g., "Senior Engineer")
3. Go back to Dashboard
4. Click "+ Add Candidate"
5. Fill in details and pick your job opening
6. Candidate appears in "Applied" column!

### Try the Kanban Board
- Drag candidate card between columns (only works as Hiring Manager+)
- Click candidate card to see full profile
- Upload resume, leave reviews, add notes
- All activity logged automatically!

### Check Activity Log
- Click "Activity Log" in header
- See all stage moves, reviews, uploads, etc.
- Each entry shows who did it and when

## Common First Questions

**Q: How do I test multiple users?**
A: Use browser private/incognito windows or different browsers. Each user gets their own auth session.

**Q: Can users sign up by themselves?**
A: Yes! They can create an account and org, or join an existing org if admin invited them.

**Q: Where are the resumes stored?**
A: In your Supabase `resumes` storage bucket, organized by org and candidate.

**Q: Who can see what?**
A: - Admins: everything in their org
- Hiring Managers: all candidates, can move them
- Reviewers: view candidates and reviews only

**Q: Are changes logged?**
A: Yes! Every stage move, review, resume upload is logged. Check Activity Log for full history.

**Q: How do I add more job positions?**
A: Settings → Job Openings → "Create Job Opening"

**Q: Can I export candidate data?**
A: Not yet, but you can query the database directly via Supabase.

## Next Steps

1. **Customize**: Edit `/app/globals.css` to change colors
2. **Add more stages**: Edit STAGES in `/components/KanbanBoard.tsx`
3. **Deploy**: Use Vercel or any Next.js host
4. **Integrate email**: Add email notifications for invites

## Troubleshooting

**"No job openings" error**
→ Create a job opening first (Settings → Job Openings)

**Can't move candidates**
→ Make sure you're Hiring Manager or Admin role

**Resume upload fails**
→ Check that `resumes` bucket exists and is Private

**Auth errors**
→ Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set

## Support

Check `README.md` for detailed documentation or `SETUP.md` for database setup help.

Happy hiring! 🚀
