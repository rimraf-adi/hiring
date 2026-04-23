'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/app/context/AuthContext';
import ReviewsList from '@/components/ReviewsList';
import ResumeUpload from '@/components/ResumeUpload';

interface Review {
  id: string;
  reviewer_id: string;
  rating: number;
  notes: string;
  created_at: string;
  reviewer_name?: string;
  reviewer_email?: string;
}

interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  current_stage: string;
  organization_id: string;
}

interface CandidateModalProps {
  candidate: Candidate;
  organizationId: string;
  organizationSlug: string;
  onClose: () => void;
  onUpdate: (candidate: Candidate) => void;
}

export default function CandidateModal({
  candidate,
  organizationId,
  organizationSlug,
  onClose,
  onUpdate,
}: CandidateModalProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [userReview, setUserReview] = useState<Review | null>(null);

  // Fetch reviews
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/organizations/${organizationSlug}/candidates/${candidate.id}/reviews`);
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Failed to load reviews');

        setReviews(data);

        // Find current user's review
        if (user) {
          const myReview = data.find((r: Review) => r.reviewer_id === user.id);
          setUserReview(myReview || null);
          if (myReview) {
            setNotes(myReview.notes || '');
          }
        }
      } catch (err) {
        console.error('Error fetching reviews:', err);
        setError(err instanceof Error ? err.message : 'Failed to load reviews');
      } finally {
        setLoading(false);
      }
    };

    if (candidate.id) {
      fetchReviews();
    }
  }, [candidate.id, user, organizationSlug]);

  const handleAddOrUpdateReview = async (rating: number) => {
    if (!user) return;

    try {
      const res = await fetch(`/api/organizations/${organizationSlug}/candidates/${candidate.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, notes }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save review');

      setReviews(data);

      const myReview = data.find((r: Review) => r.reviewer_id === user.id);
      setUserReview(myReview || null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save review';
      setError(message);
      console.error('Error saving review:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">
              {candidate.first_name} {candidate.last_name}
            </h2>
            <p className="text-muted-foreground">{candidate.email}</p>
            {candidate.phone && <p className="text-muted-foreground text-sm">{candidate.phone}</p>}
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-xl"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded text-destructive text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Resume Upload */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-2">Resume</h3>
            <ResumeUpload
              candidateId={candidate.id}
              organizationSlug={organizationSlug}
            />
          </div>

          {/* My Review */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">My Review</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">Rating</label>
                <div className="flex gap-2 mt-2">
                  {[1, 2, 3, 4, 5].map(rating => (
                    <button
                      key={rating}
                      onClick={() => handleAddOrUpdateReview(rating)}
                      className={`px-3 py-2 rounded border transition-all ${
                        userReview?.rating === rating
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-input hover:border-primary'
                      }`}
                    >
                      {rating}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Notes</label>
                <textarea
                  className="w-full mt-2 px-3 py-2 border border-input rounded-md text-sm bg-background"
                  rows={3}
                  placeholder="Your feedback on this candidate..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button
                onClick={() => handleAddOrUpdateReview(userReview?.rating || 3)}
                disabled={loading}
              >
                {userReview ? 'Update' : 'Save'} Review
              </Button>
            </div>
          </div>

          {/* Other Reviews */}
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-3">All Reviews</h3>
            <ReviewsList reviews={reviews} />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </Card>
    </div>
  );
}
