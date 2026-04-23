'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import DashboardHeader from '@/components/DashboardHeader';
import ActivityLogViewer from '@/components/ActivityLogViewer';
import { Card } from '@/components/ui/card';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

interface ActivityLog {
  id: string;
  candidate_id: string;
  actor_id: string;
  action_type: string;
  action_details: Record<string, any>;
  created_at: string;
  candidate_first_name?: string;
  candidate_last_name?: string;
  actor_name?: string;
  actor_email?: string;
}

export default function ActivityLogsPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const { user, loading } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/signin');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setPageLoading(true);
        setError(null);

        // Fetch organization
        const orgRes = await fetch(`/api/organizations/${slug}`);
        const orgData = await orgRes.json();

        if (!orgRes.ok) {
          setError(orgData.error || 'Failed to load organization');
          return;
        }

        setOrganization(orgData);

        // Fetch activity logs
        const logsRes = await fetch(`/api/organizations/${slug}/activity`);
        const logsData = await logsRes.json();

        if (!logsRes.ok) {
          setError(logsData.error || 'Failed to load activity logs');
          return;
        }

        setActivityLogs(logsData);
      } catch (err) {
        console.error('Error fetching activity logs:', err);
        setError(err instanceof Error ? err.message : 'Failed to load activity logs');
      } finally {
        setPageLoading(false);
      }
    };

    if (user && slug) {
      fetchData();
    }
  }, [user, slug]);

  if (loading || pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!user || !organization) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader organization={organization} />
      <main className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h2 className="text-2xl font-bold">Activity Log</h2>
            <p className="text-muted-foreground">Audit trail of all hiring pipeline changes</p>
          </div>

          {error && (
            <Card className="mb-6 p-4 bg-destructive/10 text-destructive border-destructive/20">
              {error}
            </Card>
          )}

          {activityLogs.length === 0 ? (
            <Card className="p-8 text-center text-muted-foreground">
              <p>No activity yet</p>
            </Card>
          ) : (
            <ActivityLogViewer logs={activityLogs} />
          )}
        </div>
      </main>
    </div>
  );
}
