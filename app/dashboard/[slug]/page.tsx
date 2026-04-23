'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import KanbanBoard from '@/components/KanbanBoard';
import DashboardHeader from '@/components/DashboardHeader';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  
  const { user, loading, orgMember, canModifyCandidates } = useAuth();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push('/auth/signin');
        return;
      }
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchOrganization = async () => {
      try {
        setOrgLoading(true);
        
        const res = await fetch(`/api/organizations/${slug}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || 'Failed to load organization');
          return;
        }

        setOrganization(data);
      } catch (err) {
        console.error('Error fetching organization:', err);
        setError(err instanceof Error ? err.message : 'Failed to load organization');
      } finally {
        setOrgLoading(false);
      }
    };

    if (user && slug) {
      fetchOrganization();
    }
  }, [user, slug]);

  if (loading || orgLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-destructive mb-4">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="text-primary hover:underline"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Organization not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader organization={organization} />
      <main className="p-6">
        <KanbanBoard 
          organizationId={organization.id}
          organizationSlug={organization.slug}
          canModifyCandidates={canModifyCandidates}
        />
      </main>
    </div>
  );
}
