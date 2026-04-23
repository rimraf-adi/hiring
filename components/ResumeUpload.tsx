'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface ResumeUploadProps {
  candidateId: string;
  organizationSlug: string;
}

export default function ResumeUpload({ candidateId, organizationSlug }: ResumeUploadProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.includes('pdf') && !file.type.includes('document')) {
      setError('Only PDF and document files are allowed');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/organizations/${organizationSlug}/candidates/${candidateId}/resume`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to upload resume');

      setResumeUrl(data.resumeUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload resume';
      setError(message);
      console.error('Error uploading resume:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-2 rounded">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          type="file"
          onChange={handleFileSelect}
          disabled={loading}
          accept=".pdf,.doc,.docx"
          className="flex-1"
        />
        {loading && <span className="text-sm text-muted-foreground">Uploading...</span>}
      </div>

      {resumeUrl && (
        <div className="text-sm">
          <a
            href={resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            📄 View Resume
          </a>
        </div>
      )}
    </div>
  );
}
