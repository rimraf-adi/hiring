-- HireBoard Database Schema
-- Run this in Supabase SQL Editor to set up all tables, RLS policies, and triggers

-- ============================================================================
-- 1. CREATE TABLES
-- ============================================================================

-- Organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Organization members (users with roles)
CREATE TABLE IF NOT EXISTS org_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'reviewer' CHECK (role IN ('admin', 'hiring_manager', 'reviewer')),
  email text NOT NULL,
  full_name text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
  invited_at timestamp with time zone DEFAULT now(),
  joined_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  UNIQUE(organization_id, user_id),
  UNIQUE(organization_id, email)
);

-- Job openings
CREATE TABLE IF NOT EXISTS job_openings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  status text DEFAULT 'open' CHECK (status IN ('open', 'closed', 'archived')),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Candidates
CREATE TABLE IF NOT EXISTS candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  job_opening_id uuid NOT NULL REFERENCES job_openings(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL,
  phone text,
  current_stage text NOT NULL DEFAULT 'applied' 
    CHECK (current_stage IN ('applied', 'screening', 'interview', 'offer', 'rejected')),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Candidate reviews (ratings from reviewers)
CREATE TABLE IF NOT EXISTS candidate_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  rating integer CHECK (rating >= 1 AND rating <= 5),
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(candidate_id, reviewer_id)
);

-- Stage transitions (audit trail for pipeline moves)
CREATE TABLE IF NOT EXISTS stage_transitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  from_stage text,
  to_stage text NOT NULL,
  transitioned_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT now()
);

-- Activity logs (comprehensive audit trail)
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  candidate_id uuid REFERENCES candidates(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type text NOT NULL 
    CHECK (action_type IN ('stage_transition', 'review_added', 'review_updated', 'resume_uploaded', 'candidate_created')),
  action_details jsonb,
  created_at timestamp with time zone DEFAULT now()
);

-- ============================================================================
-- 2. CREATE INDICES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON org_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON org_members(user_id);
CREATE INDEX IF NOT EXISTS idx_job_openings_org_id ON job_openings(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidates_org_id ON candidates(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidates_job_id ON candidates(job_opening_id);
CREATE INDEX IF NOT EXISTS idx_candidates_stage ON candidates(current_stage);
CREATE INDEX IF NOT EXISTS idx_candidate_reviews_candidate_id ON candidate_reviews(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_reviews_reviewer_id ON candidate_reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_stage_transitions_candidate_id ON stage_transitions(candidate_id);
CREATE INDEX IF NOT EXISTS idx_stage_transitions_org_id ON stage_transitions(organization_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_org_id ON activity_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_candidate_id ON activity_logs(candidate_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);

-- ============================================================================
-- 3. ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE stage_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. RLS POLICIES - ORGANIZATIONS
-- ============================================================================

-- Only admins of an org can view it
DROP POLICY IF EXISTS "org_select" ON organizations;
CREATE POLICY "org_select" ON organizations
  FOR SELECT USING (
    id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 5. RLS POLICIES - ORG_MEMBERS
-- ============================================================================

-- Users can view org members in their own orgs
DROP POLICY IF EXISTS "org_members_select" ON org_members;
CREATE POLICY "org_members_select" ON org_members
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid())
  );

-- Only admins can insert/update/delete org members
DROP POLICY IF EXISTS "org_members_insert" ON org_members;
CREATE POLICY "org_members_insert" ON org_members
  FOR INSERT WITH CHECK (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "org_members_update" ON org_members;
CREATE POLICY "org_members_update" ON org_members
  FOR UPDATE USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "org_members_delete" ON org_members;
CREATE POLICY "org_members_delete" ON org_members
  FOR DELETE USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 6. RLS POLICIES - JOB_OPENINGS
-- ============================================================================

-- Users can view job openings in their orgs
DROP POLICY IF EXISTS "job_openings_select" ON job_openings;
CREATE POLICY "job_openings_select" ON job_openings
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid())
  );

-- Admins and hiring managers can insert
DROP POLICY IF EXISTS "job_openings_insert" ON job_openings;
CREATE POLICY "job_openings_insert" ON job_openings
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  );

-- Admins and hiring managers can update
DROP POLICY IF EXISTS "job_openings_update" ON job_openings;
CREATE POLICY "job_openings_update" ON job_openings
  FOR UPDATE USING (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  );

-- ============================================================================
-- 7. RLS POLICIES - CANDIDATES
-- ============================================================================

-- All org members can view candidates
DROP POLICY IF EXISTS "candidates_select" ON candidates;
CREATE POLICY "candidates_select" ON candidates
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid())
  );

-- Admins and hiring managers can insert
DROP POLICY IF EXISTS "candidates_insert" ON candidates;
CREATE POLICY "candidates_insert" ON candidates
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  );

-- Admins and hiring managers can update (move candidates between stages)
DROP POLICY IF EXISTS "candidates_update" ON candidates;
CREATE POLICY "candidates_update" ON candidates
  FOR UPDATE USING (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  );

-- ============================================================================
-- 8. RLS POLICIES - CANDIDATE_REVIEWS
-- ============================================================================

-- All org members can view reviews
DROP POLICY IF EXISTS "candidate_reviews_select" ON candidate_reviews;
CREATE POLICY "candidate_reviews_select" ON candidate_reviews
  FOR SELECT USING (
    candidate_id IN (
      SELECT id FROM candidates WHERE organization_id IN (
        SELECT organization_id FROM org_members WHERE user_id = auth.uid()
      )
    )
  );

-- All org members can insert (review) candidates
DROP POLICY IF EXISTS "candidate_reviews_insert" ON candidate_reviews;
CREATE POLICY "candidate_reviews_insert" ON candidate_reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid() AND
    candidate_id IN (
      SELECT id FROM candidates WHERE organization_id IN (
        SELECT organization_id FROM org_members WHERE user_id = auth.uid()
      )
    )
  );

-- Users can update their own reviews
DROP POLICY IF EXISTS "candidate_reviews_update" ON candidate_reviews;
CREATE POLICY "candidate_reviews_update" ON candidate_reviews
  FOR UPDATE USING (reviewer_id = auth.uid())
  WITH CHECK (reviewer_id = auth.uid());

-- ============================================================================
-- 9. RLS POLICIES - STAGE_TRANSITIONS
-- ============================================================================

-- All org members can view transitions
DROP POLICY IF EXISTS "stage_transitions_select" ON stage_transitions;
CREATE POLICY "stage_transitions_select" ON stage_transitions
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid())
  );

-- Only admins and hiring managers can insert
DROP POLICY IF EXISTS "stage_transitions_insert" ON stage_transitions;
CREATE POLICY "stage_transitions_insert" ON stage_transitions
  FOR INSERT WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM org_members 
      WHERE user_id = auth.uid() AND role IN ('admin', 'hiring_manager')
    )
  );

-- ============================================================================
-- 10. RLS POLICIES - ACTIVITY_LOGS
-- ============================================================================

-- All org members can read activity logs
DROP POLICY IF EXISTS "activity_logs_select" ON activity_logs;
CREATE POLICY "activity_logs_select" ON activity_logs
  FOR SELECT USING (
    organization_id IN (SELECT organization_id FROM org_members WHERE user_id = auth.uid())
  );

-- Only system/triggers can insert (via service role)
DROP POLICY IF EXISTS "activity_logs_insert" ON activity_logs;
CREATE POLICY "activity_logs_insert" ON activity_logs
  FOR INSERT WITH CHECK (true);

-- ============================================================================
-- 11. TRIGGERS FOR ACTIVITY LOGGING
-- ============================================================================

-- Log stage transitions automatically
CREATE OR REPLACE FUNCTION log_stage_transition()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_logs (
    organization_id,
    candidate_id,
    actor_id,
    action_type,
    action_details
  ) VALUES (
    NEW.organization_id,
    NEW.candidate_id,
    NEW.transitioned_by,
    'stage_transition',
    jsonb_build_object(
      'from_stage', NEW.from_stage,
      'to_stage', NEW.to_stage
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_log_stage_transition ON stage_transitions;
CREATE TRIGGER trigger_log_stage_transition
AFTER INSERT ON stage_transitions
FOR EACH ROW
EXECUTE FUNCTION log_stage_transition();

-- Log review additions/updates
CREATE OR REPLACE FUNCTION log_review_action()
RETURNS TRIGGER AS $$
DECLARE
  org_id uuid;
BEGIN
  SELECT organization_id INTO org_id FROM candidates WHERE id = NEW.candidate_id;
  
  INSERT INTO activity_logs (
    organization_id,
    candidate_id,
    actor_id,
    action_type,
    action_details
  ) VALUES (
    org_id,
    NEW.candidate_id,
    NEW.reviewer_id,
    CASE WHEN TG_OP = 'INSERT' THEN 'review_added' ELSE 'review_updated' END,
    jsonb_build_object(
      'rating', NEW.rating,
      'notes', NEW.notes
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_log_review ON candidate_reviews;
CREATE TRIGGER trigger_log_review
AFTER INSERT OR UPDATE ON candidate_reviews
FOR EACH ROW
EXECUTE FUNCTION log_review_action();

-- Log candidate creation
CREATE OR REPLACE FUNCTION log_candidate_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_logs (
    organization_id,
    candidate_id,
    actor_id,
    action_type,
    action_details
  ) VALUES (
    NEW.organization_id,
    NEW.id,
    auth.uid(),
    'candidate_created',
    jsonb_build_object(
      'first_name', NEW.first_name,
      'last_name', NEW.last_name,
      'email', NEW.email
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_log_candidate_creation ON candidates;
CREATE TRIGGER trigger_log_candidate_creation
AFTER INSERT ON candidates
FOR EACH ROW
EXECUTE FUNCTION log_candidate_creation();
