export interface User {
  _id: string;
  email: string;
  username?: string | null;
  role: "admin" | "user";
  is_active: boolean;
  storage_used_bytes: number;
  storage_quota_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  total: number;
  users: User[];
}

export interface DocumentSummary {
  id: string;
  docName: string;
  format: string;
  size: number;
  uploadDate: string;
  type: string | null;
  status: "uploaded" | "processing" | "analyzed" | "to_verify" | "failed";
  languageCode: string | null;
  languageName: string | null;
  lifecycle_status?: "draft" | "active" | "archived" | "expired";
  deadline?:         string | null;
  last_viewed_at?:   string | null;
  uploadedBy?:      string | null;
  
}

export interface DocumentListResponse {
  total: number;
  documents: DocumentSummary[];
}

export interface PredictionInfo {
  type: string;
  confidence: number;
}

export interface LanguageInfo {
  code: string;
  confidence: number;
  languageId: string | null;
}

export interface TagInfo {
  label: string;
  score: number;
}

export interface DocumentUploadResponse {
  documentId: string;
  docName: string;
  docPath: string;
  size: number;
  format: string;
  uploadDate: string;
  status: string;
  prediction: PredictionInfo;
  language: LanguageInfo;
  tags: TagInfo[];
  aiResultId: string;
  correlationId: string;
}

export interface LogStep {
  name: string;
  ok: boolean;
  durationMs: number;
  [key: string]: unknown;
}

export interface LogError {
  type: string;
  message: string;
  traceback?: string;
}

export interface LogEntry {
  _id: string;
  timestamp: string;
  correlationId: string | null;
  action: string;
  status: "success" | "partial" | "failed";
  documentId: string | null;
  filename: string | null;
  fileSize: number | null;
  fileFormat: string | null;
  totalDurationMs: number | null;
  prediction: PredictionInfo | null;
  language: LanguageInfo | null;
  steps?: LogStep[] | null;
  tags?: Array<{ label: string; score: number }> | null;
  error?: LogError | null;
}

export interface LogListResponse {
  total: number;
  logs: LogEntry[];
}

export interface DocumentDetailLanguage {
  id: string;
  code: string;
  name: string;
}

export interface DocumentDetailTag {
  id: string;
  label: string;
}

export interface DocumentDetailAiResult {
  id: string;
  processedAt: string;
  aiType: { predictedType: string; confidenceScore: number } | null;
  aiLanguage: { predictedLanguage: string; confidenceScore: number } | null;
  tags: DocumentDetailTag[];
  summarize: string | null;
  extractData: string | null;
}

export interface DocumentDetail {
  id: string;
  docName: string;
  docPath: string;
  size: number;
  format: string;
  type: string | null;
  status: string;
  uploadDate: string;
  uploadedBy: string | null;
  latestAiResultId: string | null;
  language: DocumentDetailLanguage | null;
  aiResult: DocumentDetailAiResult | null;
}

export interface ClassificationResponse {
  type: string;
  confidence: number;
}

export interface LanguageDetectionResponse {
  language: string;
  confidence: number;
}

export interface ApiError {
  message: string;
}

export interface SimilarityMatch {
  documentId:    string;
  docName:       string;
  displayTitle:  string;
  similarity:    number;
  versionNumber?: string | number;
  uploadedBy?:   string | null;
  lastModified?: string | null;
}

export interface SimilarityCheckResponse {
  matches:  SimilarityMatch[];
  hasMatch: boolean;
}
 
export interface SimpleVersionUploadResponse {
  documentId: string;
  versionId: string;
  versionNumber: string;
}

// ── admin user management payloads ──────────────────────────────────────

export interface AdminUserCreatePayload {
  email: string;
  password: string;
  username?: string;
  role?: "admin" | "user";
  storage_quota_bytes?: number;
}

export interface AdminUserUpdatePayload {
  username?: string;
  role?: "admin" | "user";
  is_active?: boolean;
  storage_quota_bytes?: number;
}