# HireBoard - Collaborative Hiring Pipeline

A modern SaaS platform for managing your team's hiring process with collaboration, role-based access control, and complete audit trails.

## Features

- **Organization-Level Auth**: Sign up, create an organization, and invite team members
- **Kanban Pipeline**: Drag-and-drop candidates across stages: Applied → Screening → Interview → Offer → Rejected
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Full access to all features and settings
  - **Hiring Manager**: Can manage candidates and move them between stages
  - **Reviewer**: Can view candidates and add/update reviews and ratings
- **Candidate Profiles**: Store candidate information, phone, email, and ratings
- **Resume Upload**: Upload and store resumes in Supabase Storage
- **Multi-Reviewer System**: Multiple team members can rate the same candidate (1-5 stars)
- **Activity Audit Trail**: Complete log of all actions (stage transitions, reviews, uploads)
- **Team Management**: Admin panel to invite team members and manage roles
- **Job Openings**: Create and manage multiple job positions

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API routes
- **Database**: Supabase (PostgreSQL) with Row-Level Security
- **Authentication**: Supabase Auth
- **File Storage**: Supabase Storage (for resumes)
- **Real-time**: Regular polling (no subscriptions)

## Getting Started

### 1. Database Setup

First, create the database schema in your Supabase project:

1. Go to your Supabase dashboard
2. Navigate to **SQL Editor**
3. Create a new query
4. Copy the entire contents of `/scripts/01_create_schema.sql`
5. Paste into the SQL Editor
6. Click **Run**

This will create:
- Tables: organizations, org_members, job_openings, candidates, candidate_reviews, stage_transitions, activity_logs
- Indexes for performance
- RLS policies for security
- Triggers for automatic activity logging

### 2. Create Storage Bucket

1. Go to **Storage** in your Supabase dashboard
2. Click **Create a new bucket**
3. Name it `resumes`
4. Set it to **Private**
5. Click **Create bucket**

### 3. Environment Variables

Your Supabase integration will automatically set these environment variables:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 4. Install Dependencies

```bash
pnpm install
```

### 5. Start Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## User Flows

### Signup Flow
1. User lands on home page
2. Clicks "Create Account"
3. Creates auth account (email/password) with full name
4. Creates organization (name + slug)
5. Automatically becomes admin of that organization
6. Redirected to dashboard

### Invite Team Members
1. Admin goes to Settings → Team Members
2. Enters email and selects role (Hiring Manager or Reviewer)
3. System sends invitation (note: this is a pending invite in v1)
4. Teammate signs up with same email to join

### Add and Manage Candidates
1. Go to Dashboard
2. Click "+ Add Candidate"
3. Fill in name, email, phone, and select job opening
4. Candidate appears in "Applied" column
5. Drag candidate to move between stages (requires Hiring Manager+ role)
6. Click candidate card to open profile modal

### Review Candidates
1. Click candidate card to open profile
2. Upload resume (PDF or document)
3. Leave a star rating (1-5) and written notes
4. See all team reviews on the profile
5. Update your own review anytime

### Activity Tracking
1. Go to Dashboard → Activity Log
2. See chronological list of all actions:
   - Stage transitions with who moved them
   - Reviews added/updated with ratings
   - Resume uploads with file info
   - Candidate creation
3. Click "Details" to see full event data

### Settings & Admin
1. Go to Settings (Admins only)
2. **Team Members tab**: Invite new members, change roles, remove members
3. **Job Openings tab**: Create positions, change status (Open/Closed/Archived)

## Database Schema

### Core Tables

**organizations**
- id, name, slug, created_by, created_at, updated_at

**org_members**
- id, organization_id, user_id, role (admin/hiring_manager/reviewer), email, full_name, status (pending/active/inactive), invited_at, joined_at

**job_openings**
- id, organization_id, title, description, status (open/closed/archived), created_by, created_at, updated_at

**candidates**
- id, organization_id, job_opening_id, first_name, last_name, email, phone, current_stage (applied/screening/interview/offer/rejected), created_at, updated_at

**candidate_reviews**
- id, candidate_id, reviewer_id, rating (1-5), notes, created_at, updated_at

**stage_transitions** (Audit Trail)
- id, organization_id, candidate_id, from_stage, to_stage, transitioned_by, created_at

**activity_logs** (Audit Trail)
- id, organization_id, candidate_id, actor_id, action_type (stage_transition/review_added/review_updated/resume_uploaded/candidate_created), action_details (JSON), created_at

## Security

- **RLS Policies**: Database-level security enforces organization isolation and role-based access
- **Row-Level Security**: Each user can only see and modify data within their organization
- **Activity Logging**: Database triggers automatically log all changes for audit trails
- **Service Role**: Supabase service role key only used server-side for logging and admin operations
- **Auth Context**: React context provider manages user state and permission checks throughout the app

## API Routes Used

All operations use Supabase client directly (no custom API routes needed):

- Candidate CRUD: `/from('candidates').select/insert/update`
- Reviews: `/from('candidate_reviews').select/insert/update`
- Stage Transitions: `/from('stage_transitions').insert`
- Activity Logs: `/from('activity_logs').select/insert` (via triggers)
- Team Management: `/from('org_members').select/insert/update/delete`
- Job Openings: `/from('job_openings').select/insert/update/delete`

## Project Structure

```
/app
  /auth
    /signup - Account creation + org setup
    /signin - Sign in page
  /dashboard/[slug]
    /page.tsx - Main Kanban board
    /activity - Activity log viewer
    /settings - Admin panel (team & jobs)
  /context
    /AuthContext.tsx - Auth state + permission helpers
  /page.tsx - Landing page redirect

/components
  /DashboardHeader.tsx - Navigation header
  /KanbanBoard.tsx - Main pipeline board
  /KanbanColumn.tsx - Individual stage column
  /CandidateModal.tsx - Candidate detail view
  /AddCandidateForm.tsx - Create candidate modal
  /ReviewsList.tsx - Display all reviews
  /ResumeUpload.tsx - File upload
  /ActivityLogViewer.tsx - Audit trail display
  /TeamManagement.tsx - Invite & manage users
  /JobOpeningsManagement.tsx - Create & manage jobs
  /ui/* - shadcn/ui components

/lib
  /supabase.ts - Supabase client setup

/scripts
  /01_create_schema.sql - Database migration
```

## Customization

### Styling
- Uses Tailwind CSS v4 with design tokens
- Colors defined in `/app/globals.css`
- All components use shadcn/ui for consistency

### Adding New Stages
Edit `STAGES` constant in `/components/KanbanBoard.tsx` and `stageLabels` in `/components/KanbanColumn.tsx`

### Modifying Roles
Edit role checks throughout (currently: admin, hiring_manager, reviewer). Update database schema CHECK constraint and RLS policies if changing roles.

## Future Enhancements

- Email invitations instead of pending invites
- Real-time updates with Supabase subscriptions
- Bulk candidate import from CSV
- Candidate source tracking
- Interview scheduling
- Email notifications
- Advanced search and filtering
- Custom candidate fields
- Hiring pipeline analytics
- Integration with email

## Support

For issues or questions, check the SETUP.md file or review the database schema to understand data relationships better.
