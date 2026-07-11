export interface ExpiringDocument {
  id:        string;
  docName:   string;
  deadline:  string;   // ISO date string
  days_left: number;
}

export interface AnalyticsSummary {
  // Documents
  total_documents:                  number;
  by_status:                        Record<string, number>;
  by_lifecycle:                     Record<string, number>;
  by_format:                        Record<string, number>;
  by_type:                          Record<string, number>;
  by_language:                      Array<{ code: string; name: string; count: number }>;
  // Upload activity
  uploads_last_30_days:             Array<{ date: string; count: number }>;
  uploads_this_week:                number;
  uploads_this_month:               number;
  // Storage
  total_size_bytes:                 number;
  average_size_bytes:               number;
  // AI performance
  high_confidence_rate:             number;   // 0–100
  avg_confidence:                   number;   // 0–1
  // Versions
  total_versions:                   number;
  documents_with_multiple_versions: number;
  // Users
  total_users:                      number;
  active_users_last_7_days:         number;
  // Workflows
  total_workflows:                  number;
  by_workflow_status:               Record<string, number>;
  workflows_completed_this_month:   number;
  avg_completion_time_hours:        number;
  // Expiring soon
  expiring_soon:                    ExpiringDocument[];
  // Meta
  generated_at:                     string;
}
 
   