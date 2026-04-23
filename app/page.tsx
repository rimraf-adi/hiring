'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const router = useRouter();
  const { user, orgSlug, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user && orgSlug) {
        router.push(`/dashboard/${orgSlug}`);
      } else if (user && !orgSlug) {
        // User is logged in but has no org — send to signup to create one
        router.push('/auth/signup?step=org');
      }
    }
  }, [user, orgSlug, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // If user is logged in, we're redirecting — show loading
  if (user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Redirecting to dashboard...</p>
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
