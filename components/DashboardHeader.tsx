'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface DashboardHeaderProps {
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}

export default function DashboardHeader({ organization }: DashboardHeaderProps) {
  const router = useRouter();
  const { signOut, orgMember, isAdmin } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  return (
    <header className="border-b border-border bg-card">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href={`/dashboard/${organization.slug}`} className="text-xl font-bold text-primary">
            HireBoard
          </Link>
          <div>
            <h1 className="text-lg font-semibold">{organization.name}</h1>
            <p className="text-sm text-muted-foreground">
              Role: {orgMember?.role === 'hiring_manager' ? 'Hiring Manager' : orgMember?.role === 'admin' ? 'Admin' : 'Reviewer'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/dashboard/${organization.slug}`}>
            <Button variant="ghost" size="sm">
              Dashboard
            </Button>
          </Link>
          <Link href={`/dashboard/${organization.slug}/activity`}>
            <Button variant="outline" size="sm">
              Activity Log
            </Button>
          </Link>
          {isAdmin && (
            <Link href={`/dashboard/${organization.slug}/settings`}>
              <Button variant="outline" size="sm">
                Settings
              </Button>
            </Link>
          )}
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>
      </div>
    </header>
  );
}
