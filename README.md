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
- **Resume Upload**: Upload and store resumes (local filesystem)
- **Multi-Reviewer System**: Multiple team members can rate the same candidate (1-5 stars)
- **Activity Audit Trail**: Complete log of all actions (stage transitions, reviews, uploads)
- **Team Management**: Admin panel to invite team members and manage roles
- **Job Openings**: Create and manage multiple job positions

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui
- **Backend**: Next.js API Routes (Route Handlers)
- **Database**: SQLite via better-sqlite3 (zero config, file-based)
- **Authentication**: Custom bcrypt + JWT (HTTP-only cookies)
- **File Storage**: Local filesystem (`./data/resumes/`)

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

That's it! No database setup, no external services. The SQLite database is automatically created in `./data/hireboard.db` on first run.

## User Flows

### Signup Flow
1. User lands on home page
2. Clicks "Create Account"
3. Creates auth account (email/password) with full name
4. Creates organization (name + slug)
5. Automatically becomes admin of that organization
6. Redirected to dashboard

### First Time Setup
1. Go to Settings → Job Openings tab
2. Create a job position (e.g., "Senior Engineer")
3. Go back to Dashboard
4. Click "+ Add Candidate" to start adding candidates
5. Candidates appear in the "Applied" column

### Invite Team Members
1. Admin goes to Settings → Team Members
2. Enters email and selects role (Hiring Manager or Reviewer)
3. Teammate signs up with same email to join automatically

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

All tables are auto-created in SQLite on first run.

### Core Tables

**users**
- id, email, password_hash, full_name, created_at

**organizations**
- id, name, slug, created_by, created_at, updated_at

**org_members**
- id, organization_id, user_id, role (admin/hiring_manager/reviewer), email, full_name, status (pending/active/inactive)

**job_openings**
- id, organization_id, title, description, status (open/closed/archived), created_by, created_at

**candidates**
- id, organization_id, job_opening_id, first_name, last_name, email, phone, current_stage (applied/screening/interview/offer/rejected)

**candidate_reviews**
- id, candidate_id, reviewer_id, rating (1-5), notes, created_at

**stage_transitions** (Audit Trail)
- id, organization_id, candidate_id, from_stage, to_stage, transitioned_by, created_at

**activity_logs** (Audit Trail)
- id, organization_id, candidate_id, actor_id, action_type, action_details (JSON), created_at

## Security

- **JWT Authentication**: Secure HTTP-only cookies with 7-day expiration
- **Password Hashing**: bcrypt with 12 salt rounds
- **Organization Isolation**: All API routes verify org membership before serving data
- **Role-Based Access**: Each API route checks user roles for write operations
- **Activity Logging**: All state changes are logged in the activity_logs table

## API Routes

All backend logic is handled via Next.js Route Handlers:

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/signin` | Sign in |
| POST | `/api/auth/signout` | Sign out |
| GET | `/api/auth/me` | Current user + org info |
| POST | `/api/organizations` | Create organization |
| GET | `/api/organizations/[slug]` | Get org by slug |
| GET/POST/PATCH/DELETE | `/api/organizations/[slug]/members` | Team management |
| GET/POST | `/api/organizations/[slug]/jobs` | Job openings |
| PATCH/DELETE | `/api/organizations/[slug]/jobs/[id]` | Individual job |
| GET/POST | `/api/organizations/[slug]/candidates` | Candidates |
| PATCH | `/api/organizations/[slug]/candidates/[id]` | Move candidate stage |
| GET/POST | `/api/organizations/[slug]/candidates/[id]/reviews` | Reviews |
| GET/POST | `/api/organizations/[slug]/candidates/[id]/resume` | Resume upload/download |
| GET | `/api/organizations/[slug]/activity` | Activity logs |

## Project Structure

```
/app
  /api                    - API Route Handlers (backend)
    /auth                 - signup, signin, signout, me
    /organizations        - org CRUD, members, jobs, candidates, reviews, activity
  /auth
    /signup               - Account creation + org setup
    /signin               - Sign in page
  /dashboard/[slug]
    /page.tsx             - Main Kanban board
    /activity             - Activity log viewer
    /settings             - Admin panel (team & jobs)
  /context
    /AuthContext.tsx       - Auth state + permission helpers
  /page.tsx               - Landing page with auto-redirect

/components
  /DashboardHeader.tsx    - Navigation header
  /KanbanBoard.tsx        - Main pipeline board
  /KanbanColumn.tsx       - Individual stage column
  /CandidateModal.tsx     - Candidate detail view
  /AddCandidateForm.tsx   - Create candidate modal
  /ReviewsList.tsx        - Display all reviews
  /ResumeUpload.tsx       - File upload
  /ActivityLogViewer.tsx  - Audit trail display
  /TeamManagement.tsx     - Invite & manage users
  /JobOpeningsManagement.tsx - Create & manage jobs
  /ui/*                   - shadcn/ui components

/lib
  /db.ts                  - SQLite database setup + schema
  /auth.ts                - JWT + bcrypt auth utilities

/data (auto-created, gitignored)
  /hireboard.db           - SQLite database
  /resumes/               - Uploaded resume files
```

## Customization

### Styling
- Uses Tailwind CSS v4 with design tokens
- Colors defined in `/app/globals.css`
- All components use shadcn/ui for consistency

### Adding New Stages
Edit `STAGES` constant in `/components/KanbanBoard.tsx` and `stageLabels` in `/components/KanbanColumn.tsx`

### Modifying Roles
Edit role checks in API routes and `lib/auth.ts`. Update database schema CHECK constraint in `lib/db.ts`.

## Future Enhancements

- Email invitations
- Real-time updates with WebSockets
- Bulk candidate import from CSV
- Candidate source tracking
- Interview scheduling
- Email notifications
- Advanced search and filtering
- Custom candidate fields
- Hiring pipeline analytics
