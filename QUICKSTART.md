# HireBoard Quick Start Guide

Get HireBoard up and running in under 2 minutes!

## Prerequisites

- Node.js 18+ installed

## 1. Install & Run

```bash
npm install
npm run dev
```

Visit http://localhost:3000 — that's it! No database setup needed.

The SQLite database is auto-created at `./data/hireboard.db` on first run.

## 2. Test It Out!

### Test as Admin
1. Sign up with your email and password
2. Create an organization (e.g., "Demo Corp", slug: "demo-corp")
3. You're now admin of your org!

### Create Your First Job & Candidate
1. After signup, you'll see "No job openings yet" on the dashboard
2. Click **"Go to Settings → Create Job Opening"**
3. Create a position (e.g., "Senior Engineer")
4. Click **Dashboard** in the header to go back
5. Click **"+ Add Candidate"**
6. Fill in details and pick your job opening
7. Candidate appears in "Applied" column!

### Try the Kanban Board
- Drag candidate card between columns (only works as Hiring Manager+)
- Click candidate card to see full profile
- Upload resume, leave reviews, add notes
- All activity logged automatically!

### Test as Team Member
1. As admin, go to Settings → Team Members
2. Invite `teammate@example.com` as "Reviewer"
3. Open a private/incognito window
4. Sign up with that same email
5. They auto-join your organization with Reviewer access

### Check Activity Log
- Click **Activity Log** in the header
- See all stage moves, reviews, uploads, etc.
- Each entry shows who did it and when

## Common Questions

**Q: How do I test multiple users?**
A: Use browser private/incognito windows or different browsers. Each user gets their own auth session via cookies.

**Q: Can users sign up by themselves?**
A: Yes! They can create an account and org, or join an existing org if admin invited them by email.

**Q: Where are resumes stored?**
A: In `./data/resumes/`, organized by org and candidate ID.

**Q: Who can see what?**
A:
- Admins: everything in their org
- Hiring Managers: all candidates, can move them between stages
- Reviewers: view candidates and add reviews only

**Q: Are changes logged?**
A: Yes! Every stage move, review, and resume upload is logged. Check Activity Log for full history.

**Q: How do I reset the database?**
A: Delete the `./data/` directory and restart the dev server:
```bash
rm -rf data/
npm run dev
```

## Troubleshooting

**"No job openings" on dashboard**
→ Create a job opening first: Settings → Job Openings tab

**Can't move candidates**
→ Make sure you're Hiring Manager or Admin role

**Can't access Settings**
→ Only Admins can access the Settings page

**Want a fresh start?**
→ Delete `./data/` and restart — database re-creates automatically

Happy hiring! 🚀
