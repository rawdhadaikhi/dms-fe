import { api } from "./api.services";
import type {
  AppNotification,
  NotificationListResponse,
  UnreadCountResponse,
  BulkReadResponse,
  LifecycleUpdatePayload,
  DeadlineUpdatePayload,
} from "../types/notifications";

const BASE = "/notifications";

// ── Notification REST service ─────────────────────────────────────────────────

export const notificationService = {

  async list(params?: {
    skip?:        number;
    limit?:       number;
    unread_only?: boolean;
  }): Promise<NotificationListResponse> {
    const { data } = await api.get<NotificationListResponse>(BASE, { params });
    return data;
  },

  async getUnreadCount(): Promise<UnreadCountResponse> {
    const { data } = await api.get<UnreadCountResponse>(`${BASE}/unread`);
    return data;
  },

  async markRead(id: string): Promise<void> {
    await api.patch(`${BASE}/${id}/read`);
  },

  async markAllRead(): Promise<BulkReadResponse> {
    const { data } = await api.patch<BulkReadResponse>(`${BASE}/read-all`);
    return data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${BASE}/${id}`);
  },

  // ── SSE real-time connection ──────────────────────────────────────────────
  //
  // Opens a persistent EventSource to /sse/notifications?token=<jwt>.
  // Calls onNotification whenever a new notification arrives.
  // Calls onCountChange whenever the unread count changes (connect + each event).
  //
  // Returns a cleanup function — call it on component unmount.
  //
  // Usage:
  //   const cleanup = notificationService.connectSSE(token, {
  //     onNotification: (n)     => setNotifications(prev => [n, ...prev]),
  //     onCountChange:  (count) => setUnread(count),
  //     onError:        (err)   => console.warn(err),
  //   });
  //   return () => cleanup();

  connectSSE(
    token: string,
    callbacks: {
      onNotification?: (notification: AppNotification) => void;
      onCountChange?:  (unreadCount: number)           => void;
      onError?:        (error: Event)                  => void;
    },
  ): () => void {
    // Build the SSE URL — token goes in query param because browsers
    // cannot set Authorization headers on EventSource connections
    const baseUrl = (api.defaults.baseURL ?? "").replace(/\/$/, "");
    const url     = `${baseUrl}/sse/notifications?token=${encodeURIComponent(token)}`;

    const es = new EventSource(url);

    // ── connected: fetch current unread count once the stream is live ────────
    es.addEventListener("connected", async () => {
      try {
        const { unread_count } = await notificationService.getUnreadCount();
        callbacks.onCountChange?.(unread_count);
      } catch {
        // ignore — SSE is live even if REST fails
      }
    });

    // ── notification: new notification pushed by the backend ──────────────────
    es.addEventListener("notification", (e: MessageEvent) => {
      try {
        const notif = JSON.parse(e.data) as AppNotification;
        callbacks.onNotification?.(notif);
        // Every incoming notification is unread — increment the badge
        // We re-fetch the real count to stay in sync (handles race conditions)
        notificationService
          .getUnreadCount()
          .then(({ unread_count }) => callbacks.onCountChange?.(unread_count))
          .catch(() => {});
      } catch {
        // malformed JSON — ignore
      }
    });

    // ── heartbeat: server keepalive every ~25 s — nothing to do ─────────────
    es.addEventListener("heartbeat", () => {});

    // ── error: connection dropped — browser will auto-reconnect ──────────────
    es.onerror = (err) => {
      callbacks.onError?.(err);
    };

    // Return cleanup — caller must invoke this on unmount
    return () => {
      es.close();
    };
  },
};

// ── Document lifecycle + deadline ─────────────────────────────────────────────

export const documentLifecycleService = {

  async setLifecycle(documentId: string, payload: LifecycleUpdatePayload): Promise<void> {
    await api.patch(`/documents/${documentId}/lifecycle`, payload);
  },

  async setDeadline(documentId: string, deadline: string | null): Promise<void> {
    const payload: DeadlineUpdatePayload = { deadline };
    await api.patch(`/documents/${documentId}/deadline`, payload);
  },
};