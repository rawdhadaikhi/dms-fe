import { useEffect, useRef } from "react";
import { useToast } from "@chakra-ui/react";
import { notificationService } from "../services/notification.service";
import { API_BASE_URL } from "../services/api.services";
import type { AppNotification } from "../types/notifications";

const RECONNECT_DELAY_MS = 5_000;

const URGENT_TYPES = new Set([
  "deadline_reminder",
  "document_expired",
  "document_archived",
]);

// Toast IDs so we never stack duplicate toasts for the same notification
const _shownToastIds = new Set<string>();

export function useSSENotifications(): void {
  const toast     = useToast();
  const esRef     = useRef<EventSource | null>(null);
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(true);

  // FIX: was new Date().toISOString() — any notification older than mount time
  // was silently filtered out by fetchMissed, so expiry notifications that fired
  // while the user was away never triggered toasts.
  // Now initialised to epoch so ALL unread urgent notifications get toasted on connect.
  const lastSeenAtRef = useRef<string>("1970-01-01T00:00:00.000Z");

  useEffect(() => {
    activeRef.current = true;

    async function fetchAndToastUnread(): Promise<void> {
      try {
        const res = await notificationService.list({ limit: 100 });
        const notifications: AppNotification[] = res.notifications ?? [];

        // Update badge count
        const unreadCount = notifications.filter(n => !n.is_read).length;
        window.dispatchEvent(new CustomEvent("notif:unread", { detail: unreadCount }));

        // Dispatch ALL unread as notif:new so NotificationsPage list stays fresh
        const unread = notifications.filter(n => !n.is_read);
        unread.forEach(n =>
          window.dispatchEvent(new CustomEvent("notif:new", { detail: n }))
        );

        // Show toasts for unread URGENT notifications not yet toasted this session
        const urgentUnread = unread.filter(n => URGENT_TYPES.has(n.notif_type));
        urgentUnread.forEach(n => showToast(n));

        // Advance watermark to newest so live SSE events still deduplicate correctly
        if (notifications.length > 0) {
          lastSeenAtRef.current = notifications[0].created_at; // sorted newest-first
        }
      } catch { /* best effort */ }
    }

    function showToast(notif: AppNotification): void {
      // Deduplicate — never show the same notification toast twice in one session
      if (_shownToastIds.has(notif.id)) return;
      _shownToastIds.add(notif.id);

      const isExpiry = notif.notif_type === "document_expired";

      toast({
        id:          notif.id,   // Chakra deduplicates by id too
        title:       notif.title,
        description: notif.message,
        status:      isExpiry ? "error" : "warning",
        duration:    isExpiry ? null : 10_000,  // expiry stays until dismissed
        isClosable:  true,
        position:    "top-right",
      });
    }

    function connect(): void {
      const token = localStorage.getItem("idms.token");
      if (!token || !activeRef.current) return;

      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }

      const url = `${API_BASE_URL.replace(/\/$/, "")}/sse/notifications?token=${encodeURIComponent(token)}`;
      console.debug("[SSE] connecting to", url);

      const es = new EventSource(url);
      esRef.current = es;

      es.addEventListener("connected", async () => {
        console.debug("[SSE] connected ✓");
        // On every connect (including reconnects after token expiry),
        // fetch all unread and toast any urgent ones missed while disconnected.
        await fetchAndToastUnread();
      });

      es.addEventListener("notification", (e: MessageEvent) => {
        try {
          const notif = JSON.parse(e.data) as AppNotification;
          console.debug("[SSE] live notification →", notif.title);

          // Update watermark
          if (notif.created_at > lastSeenAtRef.current) {
            lastSeenAtRef.current = notif.created_at;
          }

          // Dispatch to NotificationsPage and badge
          window.dispatchEvent(new CustomEvent("notif:new", { detail: notif }));

          // Toast for urgent types
          showToast(notif);

          // Sync badge count
          notificationService
            .getUnreadCount()
            .then(({ unread_count }) =>
              window.dispatchEvent(new CustomEvent("notif:unread", { detail: unread_count }))
            )
            .catch(() => {});
        } catch { /* malformed JSON */ }
      });

      es.addEventListener("heartbeat", () => {
        console.debug("[SSE] heartbeat ♥");
      });

      es.onerror = (err) => {
        console.warn("[SSE] error, readyState=", es.readyState, err);
        if (!activeRef.current) return;
        if (es.readyState === EventSource.CLOSED) {
          es.close();
          esRef.current = null;
          console.debug(`[SSE] closed — reconnecting in ${RECONNECT_DELAY_MS}ms`);
          timerRef.current = setTimeout(() => {
            if (activeRef.current) connect();
          }, RECONNECT_DELAY_MS);
        }
      };
    }

    connect();

    return () => {
      activeRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (esRef.current) { esRef.current.close(); esRef.current = null; }
    };
  }, [toast]);
}