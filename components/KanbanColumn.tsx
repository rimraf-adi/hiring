'use client';

import { Card } from '@/components/ui/card';

interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  current_stage: string;
}

interface KanbanColumnProps {
  stage: string;
  candidates: Candidate[];
  onDragStart: (candidate: Candidate) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
  onSelectCandidate: (candidate: Candidate) => void;
  canDrag: boolean;
}

const stageLabels: Record<string, { label: string; color: string }> = {
  applied: { label: 'Applied', color: 'bg-blue-50 dark:bg-blue-950' },
  screening: { label: 'Screening', color: 'bg-yellow-50 dark:bg-yellow-950' },
  interview: { label: 'Interview', color: 'bg-purple-50 dark:bg-purple-950' },
  offer: { label: 'Offer', color: 'bg-green-50 dark:bg-green-950' },
  rejected: { label: 'Rejected', color: 'bg-red-50 dark:bg-red-950' },
};

export default function KanbanColumn({
  stage,
  candidates,
  onDragStart,
  onDragOver,
  onDrop,
  onSelectCandidate,
  canDrag,
}: KanbanColumnProps) {
  const { label, color } = stageLabels[stage] || { label: stage, color: 'bg-gray-50' };

  return (
    <div
      className={`p-4 rounded-lg ${color} min-h-96 flex flex-col`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="mb-4">
        <h3 className="font-semibold text-sm">{label}</h3>
        <p className="text-xs text-muted-foreground">{candidates.length} candidate{candidates.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="space-y-2 flex-1">
        {candidates.map(candidate => (
          <Card
            key={candidate.id}
            draggable={canDrag}
            onDragStart={() => onDragStart(candidate)}
            onClick={() => onSelectCandidate(candidate)}
            className={`p-3 cursor-pointer transition-all ${canDrag ? 'cursor-grab active:cursor-grabbing hover:shadow-md' : ''}`}
          >
            <p className="font-medium text-sm">
              {candidate.first_name} {candidate.last_name}
            </p>
            <p className="text-xs text-muted-foreground truncate">{candidate.email}</p>
          </Card>
        ))}
        {candidates.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-8 opacity-50">
            Drop candidates here
          </p>
        )}
      </div>
    </div>
  );
}
