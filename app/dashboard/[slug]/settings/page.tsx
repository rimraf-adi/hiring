'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import DashboardHeader from '@/components/DashboardHeader';
import TeamManagement from '@/components/TeamManagement';
import JobOpeningsManagement from '@/components/JobOpeningsManagement';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

function SettingsContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const defaultTab = searchParams.get('tab') === 'jobs' ? 'jobs' : 'team';

  const { user, loading, isAdmin } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/signin');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchOrg = async () => {
      try {
        setPageLoading(true);

        if (!isAdmin) {
          setError('You do not have permission to access settings');
          setPageLoading(false);
          return;
        }

        const res = await fetch(`/api/organizations/${slug}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Failed to load settings');
          return;
        }

        setOrganization(data);
      } catch (err) {
        console.error('Error fetching organization:', err);
        setError(err instanceof Error ? err.message : 'Failed to load settings');
      } finally {
        setPageLoading(false);
      }
    };

    if (user && slug && isAdmin) {
      fetchOrg();
    }
  }, [user, slug, isAdmin]);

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

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardHeader organization={organization} />
        <main className="p-6">
          <Card className="max-w-4xl mx-auto p-4 bg-destructive/10 text-destructive border-destructive/20">
            {error}
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader organization={organization} />
      <main className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Manage your organization and team</p>
          </div>

          <Tabs defaultValue={defaultTab} className="space-y-4">
            <TabsList>
              <TabsTrigger value="team">Team Members</TabsTrigger>
              <TabsTrigger value="jobs">Job Openings</TabsTrigger>
            </TabsList>

            <TabsContent value="team" className="space-y-4">
              <TeamManagement organizationId={organization.id} organizationSlug={organization.slug} />
            </TabsContent>

            <TabsContent value="jobs" className="space-y-4">
              <JobOpeningsManagement organizationId={organization.id} organizationSlug={organization.slug} />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Loading settings...</p></div>}>
      <SettingsContent />
    </Suspense>
  );
}
