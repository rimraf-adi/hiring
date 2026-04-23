'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import KanbanColumn from '@/components/KanbanColumn';
import CandidateModal from '@/components/CandidateModal';
import { Button } from '@/components/ui/button';
import AddCandidateForm from '@/components/AddCandidateForm';

interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  current_stage: 'applied' | 'screening' | 'interview' | 'offer' | 'rejected';
  job_opening_id: string;
  organization_id: string;
  created_at: string;
}

interface JobOpening {
  id: string;
  title: string;
  organization_id: string;
}

const STAGES = ['applied', 'screening', 'interview', 'offer', 'rejected'] as const;

interface KanbanBoardProps {
  organizationId: string;
  organizationSlug: string;
  canModifyCandidates: boolean;
}

export default function KanbanBoard({ organizationId, organizationSlug, canModifyCandidates }: KanbanBoardProps) {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<Record<string, Candidate[]>>({
    applied: [],
    screening: [],
    interview: [],
    offer: [],
    rejected: [],
  });
  const [jobOpenings, setJobOpenings] = useState<JobOpening[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [draggedCandidate, setDraggedCandidate] = useState<Candidate | null>(null);

  // Fetch candidates and job openings
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch job openings
        const jobsRes = await fetch(`/api/organizations/${organizationSlug}/jobs`);
        const jobsData = await jobsRes.json();
        if (!jobsRes.ok) throw new Error(jobsData.error || 'Failed to load jobs');
        setJobOpenings(jobsData);

        // Fetch candidates
        const candsRes = await fetch(`/api/organizations/${organizationSlug}/candidates`);
        const candsData = await candsRes.json();
        if (!candsRes.ok) throw new Error(candsData.error || 'Failed to load candidates');

        // Group candidates by stage
        const grouped = STAGES.reduce((acc, stage) => {
          acc[stage] = (candsData || []).filter((c: Candidate) => c.current_stage === stage);
          return acc;
        }, {} as Record<string, Candidate[]>);

        setCandidates(grouped);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    if (organizationSlug) {
      fetchData();
    }
  }, [organizationSlug]);

  const handleDragStart = (candidate: Candidate) => {
    setDraggedCandidate(candidate);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropOnColumn = async (toStage: string) => {
    if (!draggedCandidate || !canModifyCandidates || draggedCandidate.current_stage === toStage) {
      setDraggedCandidate(null);
      return;
    }

    try {
      const fromStage = draggedCandidate.current_stage;

      const res = await fetch(`/api/organizations/${organizationSlug}/candidates/${draggedCandidate.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentStage: toStage }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to move candidate');
      }

      // Update local state
      const updatedCandidate = { ...draggedCandidate, current_stage: toStage as any };
      setCandidates(prev => ({
        ...prev,
        [fromStage]: prev[fromStage as keyof typeof prev].filter(c => c.id !== draggedCandidate.id),
        [toStage]: [...(prev[toStage as keyof typeof prev] || []), updatedCandidate],
      }));
    } catch (err) {
      console.error('Error moving candidate:', err);
      setError(err instanceof Error ? err.message : 'Failed to move candidate');
    } finally {
      setDraggedCandidate(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted-foreground">Loading pipeline...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded">
        {error}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Hiring Pipeline</h2>
        {canModifyCandidates && jobOpenings.length > 0 && (
          <Button onClick={() => setShowAddForm(true)}>
            + Add Candidate
          </Button>
        )}
      </div>

      {jobOpenings.length === 0 && (
        <div className="text-center py-16 text-muted-foreground border-2 border-dashed border-border rounded-lg">
          <p className="text-lg mb-2">No job openings yet</p>
          <p className="text-sm mb-6">Create a job opening first to start tracking candidates.</p>
          {canModifyCandidates && (
            <a href={`/dashboard/${organizationSlug}/settings?tab=jobs`}>
              <Button size="lg">
                Go to Settings → Create Job Opening
              </Button>
            </a>
          )}
        </div>
      )}

      {jobOpenings.length > 0 && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {STAGES.map(stage => (
              <KanbanColumn
                key={stage}
                stage={stage}
                candidates={candidates[stage] || []}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDrop={() => handleDropOnColumn(stage)}
                onSelectCandidate={setSelectedCandidate}
                canDrag={canModifyCandidates}
              />
            ))}
          </div>
        </>
      )}

      {showAddForm && (
        <AddCandidateForm
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          jobOpenings={jobOpenings}
          onClose={() => setShowAddForm(false)}
          onCandidateAdded={(candidate) => {
            setCandidates(prev => ({
              ...prev,
              applied: [candidate, ...prev.applied],
            }));
            setShowAddForm(false);
          }}
        />
      )}

      {selectedCandidate && (
        <CandidateModal
          candidate={selectedCandidate}
          organizationId={organizationId}
          organizationSlug={organizationSlug}
          onClose={() => setSelectedCandidate(null)}
          onUpdate={(updated) => {
            setCandidates(prev => ({
              ...prev,
              [selectedCandidate.current_stage]: prev[selectedCandidate.current_stage as keyof typeof prev].map(
                c => c.id === selectedCandidate.id ? updated : c
              ),
            }));
            setSelectedCandidate(updated);
          }}
        />
      )}
    </div>
  );
}
