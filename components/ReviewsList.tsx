'use client';

import { Card } from '@/components/ui/card';

interface Review {
  id: string;
  reviewer_id: string;
  rating: number;
  notes: string;
  created_at: string;
  reviewer_name?: string;
  reviewer_email?: string;
}

interface ReviewsListProps {
  reviews: Review[];
}

export default function ReviewsList({ reviews }: ReviewsListProps) {
  if (reviews.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No reviews yet</p>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map(review => (
        <Card key={review.id} className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="font-medium text-sm">
                {review.reviewer_name || 'Unknown Reviewer'}
              </p>
              <p className="text-xs text-muted-foreground">
                {review.reviewer_email}
              </p>
            </div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(i => (
                <span
                  key={i}
                  className={`text-lg ${i <= review.rating ? 'text-yellow-500' : 'text-gray-300'}`}
                >
                  ★
                </span>
              ))}
            </div>
          </div>
          {review.notes && (
            <p className="text-sm text-foreground">{review.notes}</p>
          )}
          <p className="text-xs text-muted-foreground mt-2">
            {new Date(review.created_at).toLocaleDateString()}
          </p>
        </Card>
      ))}
    </div>
  );
}
