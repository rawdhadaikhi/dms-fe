// ─────────────────────────────────────────────────────────────────────────────
// components/VersionHistory/utils.ts
// Pure helper functions — no React, no Chakra, easy to unit-test.
// ─────────────────────────────────────────────────────────────────────────────

import type { DocumentVersion, VersionGroup } from "../../types/versionHistory";

/**
 * Groups an array of versions into date-labelled buckets.
 * Buckets: "Aujourd'hui" | "Hier" | "<weekday> <day> <month>" (fr-FR)
 */
export function groupVersionsByDate(versions: DocumentVersion[]): VersionGroup[] {
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const buckets = new Map<string, DocumentVersion[]>();

  for (const v of versions) {
    const d = v.timestamp;
    let label: string;

    if (d.toDateString() === today.toDateString()) {
      label = "Aujourd'hui";
    } else if (d.toDateString() === yesterday.toDateString()) {
      label = "Hier";
    } else {
      label = d.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
    }

    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label)!.push(v);
  }

  return Array.from(buckets.entries()).map(([label, vers]) => ({ label, versions: vers }));
}

/**
 * Formats a Date to "HH:MM" in fr-FR locale.
 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}