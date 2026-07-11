
// ── Notification types (mirror backend NotifType enum) ───────────────────────

export type NotifType =
  | "document_uploaded"
  | "version_uploaded"
  | "version_restored"
  | "version_renamed"
  | "document_updated"
  | "status_changed"
  | "deadline_reminder"
  | "document_expired"
  | "document_archived";

// ── Document lifecycle ────────────────────────────────────────────────────────

export type LifecycleStatus =
  | "draft"
  | "active"
  | "archived"
  | "expired";

// ── Notification object ───────────────────────────────────────────────────────

export interface AppNotification {
  id:           string;
  notif_type:   NotifType;
  title:        string;
  message:      string;
  document_id:  string | null;
  is_read:      boolean;
  created_at:   string;   // ISO string
}

// ── API response shapes ───────────────────────────────────────────────────────

export interface NotificationListResponse {
  notifications: AppNotification[];
  total:         number;
  unread_count:  number;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface BulkReadResponse {
  marked_read: number;
}

// ── Document lifecycle update payloads ────────────────────────────────────────

export interface LifecycleUpdatePayload {
  lifecycle_status: LifecycleStatus;
}

export interface DeadlineUpdatePayload {
  deadline: string | null;   // ISO string or null to clear
}