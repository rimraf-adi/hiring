'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const router = useRouter();
  const { user, orgMember, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user && orgMember?.organization_id) {
        router.push(`/dashboard/${orgMember.organization_id}`);
      }
    }
  }, [user, orgMember, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-background to-muted">
      <div className="text-center max-w-2xl px-4">
        <h1 className="text-5xl font-bold mb-4">HireBoard</h1>
        <p className="text-xl text-muted-foreground mb-8">
          Collaborative hiring pipeline for teams that want to hire smarter
        </p>
        
        <div className="space-y-4">
          <p className="text-lg">
            Organize your candidates, collaborate with your team, and make better hiring decisions.
          </p>
          
          <div className="flex gap-4 justify-center pt-8">
            <Link href="/auth/signin">
              <Button size="lg">
                Sign In
              </Button>
            </Link>
            <Link href="/auth/signup">
              <Button size="lg" variant="outline">
                Create Account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
