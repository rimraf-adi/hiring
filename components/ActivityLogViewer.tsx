'use client';

import { Card } from '@/components/ui/card';

interface ActivityLog {
  id: string;
  candidate_id: string;
  actor_id: string;
  action_type: string;
  action_details: Record<string, any>;
  created_at: string;
  candidate_first_name?: string;
  candidate_last_name?: string;
  actor_name?: string;
  actor_email?: string;
}

interface ActivityLogViewerProps {
  logs: ActivityLog[];
}

const actionDescriptions: Record<string, (details: any) => string> = {
  stage_transition: (details) => `moved from ${details.from_stage} to ${details.to_stage}`,
  review_added: (details) => `received a new review: ${details.rating} stars`,
  review_updated: (details) => `updated review: ${details.rating} stars`,
  resume_uploaded: (details) => `uploaded resume: ${details.file_name}`,
  candidate_created: (details) => `was added as a new candidate`,
};

export default function ActivityLogViewer({ logs }: ActivityLogViewerProps) {
  return (
    <div className="space-y-3">
      {logs.map(log => {
        const description = actionDescriptions[log.action_type]?.(log.action_details) || log.action_type;

        return (
          <Card key={log.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-medium text-sm">
                  {log.candidate_first_name ? (
                    <>
                      <span className="font-semibold">{log.candidate_first_name} {log.candidate_last_name}</span>
                      {' '}{description}
                    </>
                  ) : (
                    <span className="text-muted-foreground">Candidate {log.candidate_id}</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  By: {log.actor_name || log.actor_email || 'System'}
                </p>
              </div>
              <div className="text-right text-xs text-muted-foreground whitespace-nowrap ml-4">
                {new Date(log.created_at).toLocaleString()}
              </div>
            </div>

            {log.action_details && Object.keys(log.action_details).length > 0 && (
              <details className="mt-2 text-xs">
                <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                  Details
                </summary>
                <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
                  {JSON.stringify(log.action_details, null, 2)}
                </pre>
              </details>
            )}
          </Card>
        );
      })}
    </div>
  );
}
