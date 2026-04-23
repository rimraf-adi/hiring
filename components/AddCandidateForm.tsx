'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface JobOpening {
  id: string;
  title: string;
}

interface AddCandidateFormProps {
  organizationId: string;
  organizationSlug: string;
  jobOpenings: JobOpening[];
  onClose: () => void;
  onCandidateAdded: (candidate: any) => void;
}

export default function AddCandidateForm({
  organizationId,
  organizationSlug,
  jobOpenings,
  onClose,
  onCandidateAdded,
}: AddCandidateFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    jobOpeningId: jobOpenings[0]?.id || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!formData.jobOpeningId) {
        throw new Error('Please select a job opening');
      }

      const res = await fetch(`/api/organizations/${organizationSlug}/candidates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone || null,
          jobOpeningId: formData.jobOpeningId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add candidate');

      onCandidateAdded(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add candidate';
      setError(message);
      console.error('Error adding candidate:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md p-6">
        <h2 className="text-lg font-bold mb-4">Add Candidate</h2>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded text-destructive text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">First Name</label>
              <Input
                type="text"
                placeholder="John"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Last Name</label>
              <Input
                type="text"
                placeholder="Doe"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="text-sm font-medium">Phone (optional)</label>
            <Input
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              disabled={loading}
            />
          </div>

          <div>
            <label className="text-sm font-medium">Job Opening</label>
            <select
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
              value={formData.jobOpeningId}
              onChange={(e) => setFormData({ ...formData, jobOpeningId: e.target.value })}
              required
              disabled={loading}
            >
              <option value="">Select a job opening</option>
              {jobOpenings.map(job => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Adding...' : 'Add Candidate'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
