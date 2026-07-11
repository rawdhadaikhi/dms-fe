import type { LifecycleStatus } from "../types/notifications";
 
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function computeEffectiveStatus(
    dbStatus: LifecycleStatus | undefined | null,
    deadline: string | null | undefined,
  ): LifecycleStatus {
    const status = dbStatus ?? "draft";
    if (status === "active" && deadline) {
      const deadlineMs = new Date(deadline).getTime();
      if (deadlineMs < Date.now()) return "expired";
    }
    return status;
  }

export function isExpiringSoon(
    dbStatus: LifecycleStatus | undefined | null,
    deadline: string | null | undefined,
  ): boolean {
    const status = dbStatus ?? "draft";
    if (status !== "active" || !deadline) return false;
    const deadlineMs = new Date(deadline).getTime();
    const now = Date.now();
    return deadlineMs >= now && deadlineMs - now < SEVEN_DAYS_MS;
  }


  export function isDeadlinePast(
    dbStatus: LifecycleStatus | undefined | null,
    deadline: string | null | undefined,
  ): boolean {
    const status = dbStatus ?? "draft";
    if (status !== "active" || !deadline) return false;
    return new Date(deadline).getTime() < Date.now();
  }