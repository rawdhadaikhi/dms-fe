// src/types/versionHistory.ts
// TypeScript types mirroring the backend schemas/version.py exactly.
// Follows the same style as the existing types in types/api.ts.

// ── Sub-types ─────────────────────────────────────────────────────────────────

export interface VersionAuthor {
  userId: string | null;
  name:   string | null;
  email:  string | null;
}

export interface VersionChangeCount {
  additions:     number;
  deletions:     number;
  modifications: number;
}

export type DiffLineType = "addition" | "deletion" | "modification" | "unchanged";

export interface DiffLine {
  lineNumber:  number;
  type:        DiffLineType;
  content:     string;
  oldContent:  string | null;   // only present on "modification" lines
}

// ── Response types (match backend schemas exactly) ────────────────────────────

export interface VersionSummary {
  _id:           string;
  documentId:    string;
  versionNumber: string;
  label:         string | null;
  summary:       string | null;
  contentHash:   string;
  charCount:     number;
  wordCount:     number;
  changeCount:   VersionChangeCount;
  author:        VersionAuthor;
  isCurrent:     boolean;
  isAutoSave:    boolean;
  createdAt:     string;         // ISO datetime string
}

export interface VersionDetail extends VersionSummary {
  diff: DiffLine[];
}

export interface VersionListResponse {
  total:      number;
  documentId: string;
  versions:   VersionSummary[];
}

export interface RestoreVersionResponse {
  restoredVersionId: string;
  newVersionId:      string;
  versionNumber:     string;
  documentId:        string;
  message:           string;
}

export interface DeleteVersionResponse {
  deletedVersionId: string;
  documentId:       string;
  message:          string;
}

// ── Request types ─────────────────────────────────────────────────────────────

export interface CreateVersionRequest {
  label?:   string;
  summary?: string;
  userId?:  string;
}

export interface RestoreVersionRequest {
  userId?: string;
}

export interface UpdateVersionLabelRequest {
  label: string;
}