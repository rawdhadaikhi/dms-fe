// src/types/workflow.ts

// ── Enums (mirror backend exactly) ───────────────────────────────────────────

export type StepStatus =
  | "pending"
  | "in_progress"
  | "approved"
  | "rejected";

export type WorkflowStatus =
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";

export type StepAction =
  | "approve"
  | "reject"
  | "request_changes";

export type NotificationType =
  | "approval_request"
  | "workflow_completed"
  | "workflow_rejected"
  | "workflow_cancelled"
  | "step_approved"
  | "step_rejected"
  | "deadline_approaching"
  | "deadline_overdue";

// ── Template types ────────────────────────────────────────────────────────────

export interface StepTemplateResponse {
  step_order:    number;
  name:          string;
  description:   string | null;
  deadline_days: number;
}

export interface WorkflowTemplate {
  id:          string;
  name:        string;
  description: string | null;
  steps:       StepTemplateResponse[];
  created_by:  string;
  is_active:   boolean;
  created_at:  string;
  updated_at:  string;
}

export interface TemplateListResponse {
  items: WorkflowTemplate[];
  total: number;
  skip:  number;
  limit: number;
}

// ── Create/Update payloads ────────────────────────────────────────────────────

export interface StepTemplateCreate {
  step_order:    number;
  name:          string;
  description?:  string;
  deadline_days: number;
}

export interface TemplateCreatePayload {
  name:         string;
  description?: string;
  steps:        StepTemplateCreate[];
}

export interface TemplateUpdatePayload {
  name?:        string;
  description?: string;
  steps?:       StepTemplateCreate[];
  is_active?:   boolean;
}

// ── Instance types ────────────────────────────────────────────────────────────

export interface WorkflowStep {
  step_order:    number;
  name:          string;
  deadline_days: number;
  assignee_id:   string | null;
  due_date:      string | null;
  status:        StepStatus;
  action_by:     string | null;
  action_at:     string | null;
  comment:       string | null;
}

export interface WorkflowInstance {
  id:                  string;
  template_id:         string | null;
  document_id:         string;
  document_name:       string;
  name:                string;
  initiated_by:        string;
  current_step_index:  number;
  status:              WorkflowStatus;
  steps:               WorkflowStep[];
  started_at:          string;
  completed_at:        string | null;
  overall_due_date:    string | null;
  rejection_reason:    string | null;
}

export interface WorkflowSummary {
  id:                  string;
  document_id:         string;
  document_name:       string;
  name:                string;
  status:              WorkflowStatus;
  current_step_index:  number;
  total_steps:         number;
  current_step_name:   string | null;
  started_at:          string;
  overall_due_date:    string | null;
}

export interface WorkflowListResponse {
  items: WorkflowSummary[];
  total: number;
  skip:  number;
  limit: number;
}

// ── Create instance payload ───────────────────────────────────────────────────

export interface StepAssignee {
  step_order: number;
  user_id:    string;
}

export interface InstanceCreatePayload {
  document_id:       string;
  document_name:     string;
  name:              string;
  template_id?:      string;
  steps?:            StepTemplateCreate[];
  assignees:         StepAssignee[];
  overall_due_date?: string;
}

export interface StepActionPayload {
  action:   StepAction;
  comment?: string;
}

// ── Notification types ────────────────────────────────────────────────────────

export interface WorkflowNotification {
  id:                   string;
  notification_type:    NotificationType;
  title:                string;
  message:              string;
  related_workflow_id:  string | null;
  related_document_id:  string | null;
  related_step_index:   number | null;
  is_read:              boolean;
  read_at:              string | null;
  created_at:           string;
}

export interface NotificationListResponse {
  notifications: WorkflowNotification[];
  total:         number;
  unread_count:  number;
}

export interface UnreadCountResponse {
  unread_count: number;
}