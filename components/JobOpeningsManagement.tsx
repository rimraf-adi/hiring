'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface JobOpening {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'closed' | 'archived';
  created_at: string;
}

interface JobOpeningsManagementProps {
  organizationId: string;
  organizationSlug: string;
}

export default function JobOpeningsManagement({ organizationId, organizationSlug }: JobOpeningsManagementProps) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Fetch job openings
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/organizations/${organizationSlug}/jobs`);
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || 'Failed to load job openings');
        setJobs(data);
      } catch (err) {
        console.error('Error fetching jobs:', err);
        setError(err instanceof Error ? err.message : 'Failed to load job openings');
      } finally {
        setLoading(false);
      }
    };

    if (organizationSlug) {
      fetchJobs();
    }
  }, [organizationSlug]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setCreating(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch(`/api/organizations/${organizationSlug}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description: description || null }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create job opening');

      setJobs([data, ...jobs]);
      setTitle('');
      setDescription('');
      setMessage(`Job opening "${title}" created successfully`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create job opening';
      setError(message);
      console.error('Error creating job:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (jobId: string, newStatus: string) => {
    try {
      setError(null);
      const res = await fetch(`/api/organizations/${organizationSlug}/jobs/${jobId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');

      setJobs(jobs.map(j => 
        j.id === jobId ? { ...j, status: newStatus as any } : j
      ));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update status';
      setError(message);
      console.error('Error updating job:', err);
    }
  };

  const handleDelete = async (jobId: string) => {
    if (!confirm('Are you sure? All associated candidates will be unlinked.')) return;

    try {
      setError(null);
      const res = await fetch(`/api/organizations/${organizationSlug}/jobs/${jobId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete job opening');

      setJobs(jobs.filter(j => j.id !== jobId));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete job opening';
      setError(message);
      console.error('Error deleting job:', err);
    }
  };

  if (loading) {
    return <p className="text-muted-foreground">Loading job openings...</p>;
  }

  return (
    <div className="space-y-6">
      {/* Create Job Form */}
      <Card>
        <CardHeader>
          <CardTitle>Create Job Opening</CardTitle>
          <CardDescription>Add a new position to hire for</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded text-destructive text-sm">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded text-green-700 dark:text-green-300 text-sm">
              {message}
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="text-sm font-medium">Position Title</label>
              <Input
                type="text"
                placeholder="e.g., Senior Software Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={creating}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Description (optional)</label>
              <textarea
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
                placeholder="Job description, requirements, etc."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                disabled={creating}
              />
            </div>

            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Job Opening'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Job Openings List */}
      <Card>
        <CardHeader>
          <CardTitle>Job Openings</CardTitle>
          <CardDescription>{jobs.length} position{jobs.length !== 1 ? 's' : ''}</CardDescription>
        </CardHeader>
        <CardContent>
          {jobs.length === 0 ? (
            <p className="text-muted-foreground text-sm">No job openings yet</p>
          ) : (
            <div className="space-y-3">
              {jobs.map(job => (
                <div key={job.id} className="p-4 border border-border rounded-lg space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm">{job.title}</h3>
                      {job.description && (
                        <p className="text-xs text-muted-foreground mt-1">{job.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        className="text-sm border border-input rounded px-2 py-1 bg-background"
                        value={job.status}
                        onChange={(e) => handleStatusChange(job.id, e.target.value)}
                      >
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        onClick={() => handleDelete(job.id)}
                        className="text-xs text-destructive hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Created {new Date(job.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
