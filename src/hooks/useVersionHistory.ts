import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useToast } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { versionsService } from "../services/versionHistory.services";
import { extractErrorMessage } from "../services/api.services";
import type {
  VersionSummary,
  VersionDetail,
  VersionListResponse,
} from "../types/versionHistory";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface VersionGroup {
  label:    string;
  versions: VersionSummary[];
}

// Issue 1 fix: filter type
export type VersionFilter = "all" | "manual" | "auto";

// ── Date grouping helper ──────────────────────────────────────────────────────

function groupVersionsByDate(
  versions: VersionSummary[],
  t: (key: string, fallback: string) => string,
  locale: string
): VersionGroup[] {
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const buckets = new Map<string, VersionSummary[]>();

  for (const v of versions) {
    const d = new Date(v.createdAt);
    let label: string;

    if (d.toDateString() === today.toDateString()) {
      label = t("versionHistory.today", "Today");
    } else if (d.toDateString() === yesterday.toDateString()) {
      label = t("versionHistory.yesterday", "Yesterday");
    } else {
      label = d.toLocaleDateString(locale, { 
        weekday: "long",
        day:     "numeric",
        month:   "long",
      });
    }

    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label)!.push(v);
  }

  return Array.from(buckets.entries()).map(([label, versions]) => ({
    label,
    versions,
  }));
}
// ── Hook ──────────────────────────────────────────────────────────────────────

export interface UseVersionHistoryReturn {
  versions:          VersionSummary[];
  filteredGroups:    VersionGroup[];
  selectedVersion:   VersionDetail | null;
  selectedId:        string;
  totalVersions:     number;
  versionContent:    string | null;
  loading:           boolean;
  detailLoading:     boolean;
  contentLoading:    boolean;
  showDiff:          boolean;
  restoredId:        string | null;
  activeFilter:      VersionFilter;
  setFilter:         (f: VersionFilter) => void;
  selectVersion:     (id: string) => void;
  toggleDiff:        () => void;
  restoreVersion:    (versionId: string) => Promise<void>;
  deleteVersion:     (versionId: string) => Promise<void>;
  renameVersion:     (versionId: string, label: string) => Promise<void>;
  refresh:           () => Promise<void>;
}

export function useVersionHistory(documentId: string): UseVersionHistoryReturn {
  const toast = useToast();
  const { t , i18n} = useTranslation();

  const [versions,        setVersions]        = useState<VersionSummary[]>([]);
  const [selectedId,      setSelectedId]      = useState<string>("");
  const [selectedVersion, setSelectedVersion] = useState<VersionDetail | null>(null);
  const [totalVersions,   setTotalVersions]   = useState(0);
  const [loading,         setLoading]         = useState(true);
  const [detailLoading,   setDetailLoading]   = useState(false);
  const [contentLoading,  setContentLoading]  = useState(false);
  const [versionContent,  setVersionContent]  = useState<string | null>(null);
  const [showDiff,        setShowDiff]        = useState(false);
  const [restoredId,      setRestoredId]      = useState<string | null>(null);
  const [activeFilter,    setActiveFilter]    = useState<VersionFilter>("all");

  const selectedIdRef = useRef<string>("");

  // ── Issue 1: filtered groups ─────────────────────────────────────────────
  const filteredGroups = useMemo(() => {
    let filtered = versions;
    if (activeFilter === "manual") {
      filtered = versions.filter((v) => !v.isAutoSave);
    } else if (activeFilter === "auto") {
      filtered = versions.filter((v) => v.isAutoSave);
    }
    return groupVersionsByDate(filtered,t, i18n.language);
  }, [versions, activeFilter, t]);

  const setFilter = useCallback((f: VersionFilter) => {
    setActiveFilter(f);
  }, []);

  // ── Fetch list ────────────────────────────────────────────────────────────
  const fetchList = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const res: VersionListResponse = await versionsService.list(documentId);
      setVersions(res.versions);
      setTotalVersions(res.total);

      if (res.versions.length && !selectedIdRef.current) {
        const current = res.versions.find((v) => v.isCurrent) ?? res.versions[0];
        selectedIdRef.current = current._id;
        setSelectedId(current._id);
        setShowDiff(false);
      }
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  }, [documentId, toast, t]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  useEffect(() => {
    if (!selectedId || !documentId) return;

    selectedIdRef.current = selectedId;
    const requestedId = selectedId;

    setDetailLoading(true);
    setVersionContent(null);

    const run = async () => {
      try {
        const detail = await versionsService.get(documentId, requestedId);

        if (selectedIdRef.current !== requestedId) return;

        setSelectedVersion(detail);

        const needsPlainText =
          detail.isCurrent ||
          (detail.label ?? "").startsWith("Restored from") ||
          detail.diff.length === 0;

        if (needsPlainText) {
          setContentLoading(true);
          try {
            const text = await versionsService.getContent(documentId, requestedId);
            if (selectedIdRef.current !== requestedId) return;
            setVersionContent(typeof text === "string" ? text : null);
          } catch {
            if (selectedIdRef.current === requestedId) {
              setVersionContent(null);
            }
          } finally {
            if (selectedIdRef.current === requestedId) {
              setContentLoading(false);
            }
          }
        }
      } catch (err) {
        if (selectedIdRef.current !== requestedId) return;
        toast({
          title: extractErrorMessage(err, t("errors.serverError")),
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        if (selectedIdRef.current === requestedId) {
          setDetailLoading(false);
        }
      }
    };

    void run();
  }, [selectedId, documentId, toast, t]);

  const selectVersion = useCallback((id: string) => {
    setSelectedId(id);
    selectedIdRef.current = id;
  }, []);

  const toggleDiff = useCallback(() => setShowDiff((p) => !p), []);

  const restoreVersion = useCallback(
    async (versionId: string) => {
      try {
        const res = await versionsService.restore(documentId, versionId);
        await fetchList();
        selectedIdRef.current = res.newVersionId;
        setSelectedId(res.newVersionId);
        setShowDiff(false);
        setRestoredId(res.newVersionId);
        setTimeout(() => setRestoredId(null), 2500);
        toast({
          title: t("versionHistory.restoreSuccess", "Version restored"),
          description: `Restored to v${res.versionNumber}`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } catch (err) {
        toast({
          title: extractErrorMessage(err, t("errors.serverError")),
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    },
    [documentId, fetchList, toast, t],
  );

  const deleteVersion = useCallback(
    async (versionId: string) => {
      try {
        await versionsService.delete(documentId, versionId);
        setVersions((prev) => prev.filter((v) => v._id !== versionId));
        setTotalVersions((n) => n - 1);
        if (selectedId === versionId) {
          const fallback =
            versions.find((v) => v._id !== versionId && v.isCurrent) ??
            versions.find((v) => v._id !== versionId);
          if (fallback) {
            selectedIdRef.current = fallback._id;
            setSelectedId(fallback._id);
          }
        }
        toast({
          title: t("versionHistory.deleteSuccess", "Version deleted"),
          status: "success",
          duration: 2500,
          isClosable: true,
        });
      } catch (err) {
        toast({
          title: extractErrorMessage(err, t("errors.serverError")),
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    },
    [documentId, selectedId, versions, toast, t],
  );

  const renameVersion = useCallback(
    async (versionId: string, label: string) => {
      try {
        await versionsService.updateLabel(documentId, versionId, { label });
        setVersions((prev) =>
          prev.map((v) => (v._id === versionId ? { ...v, label } : v)),
        );
        setSelectedVersion((prev) =>
          prev?._id === versionId ? { ...prev, label } : prev,
        );
        toast({
          title: t("versionHistory.renameSuccess", "Version renamed"),
          status: "success",
          duration: 2000,
          isClosable: true,
        });
      } catch (err) {
        toast({
          title: extractErrorMessage(err, t("errors.serverError")),
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    },
    [documentId, toast, t],
  );

  return {
    versions,
    filteredGroups,
    selectedVersion,
    selectedId,
    totalVersions,
    versionContent,
    loading,
    detailLoading,
    contentLoading,
    showDiff,
    restoredId,
    activeFilter,
    setFilter,
    selectVersion,
    toggleDiff,
    restoreVersion,
    deleteVersion,
    renameVersion,
    refresh: fetchList,
  };
}