import { api } from "./api.services";
import type {
  DocumentListResponse,
  DocumentUploadResponse,
  ClassificationResponse,
  LanguageDetectionResponse,
  DocumentDetail,
  SimilarityCheckResponse,
  SimpleVersionUploadResponse,
} from "../types/api";
import { authService } from "./auth.services";
import type { AnalyticsSummary } from "../types/analytics";


function getCurrentUserId(): string | undefined {
  return localStorage.getItem("idms.userId") ?? undefined;
}

export function filterVisibleDocs<T extends {
  lifecycle_status?: string;
  status?: string;          // AI pipeline status: "uploaded" | "analyzed" | "to_verify"
  uploadedBy?: string;
}>(docs: T[]): T[] {
  const currentUserId = getCurrentUserId();
  return docs.filter(doc => {
    const lifecycleStatus = doc.lifecycle_status ?? "draft";
    const aiStatus        = doc.status ?? "uploaded";
    const isOwnerOnly =
      lifecycleStatus === "draft" ||
      (aiStatus === "to_verify" && lifecycleStatus !== "active" && lifecycleStatus !== "archived" && lifecycleStatus !== "expired");

    if (!isOwnerOnly) return true;          // non-draft, non-to_verify → always visible
    if (!currentUserId)  return false;       // owner-only but no user context → hide
    return doc.uploadedBy === currentUserId; // show only to the owner
  });
}

export const documentsService = {

  async upload(file: File, uploadedBy?: string, forceNew = false): Promise<DocumentUploadResponse> {
    const form = new FormData();
    form.append("file", file);

    const userId = uploadedBy ?? authService.currentUserId() ?? undefined;
    if (userId) form.append("uploaded_by", userId);

    if (forceNew) form.append("force_new", "true");

    const { data } = await api.post<DocumentUploadResponse>("/documents/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async list(skip = 0, limit = 50): Promise<DocumentListResponse> {
    const { data } = await api.get<DocumentListResponse>("/documents/", {
      params: { skip, limit },
    });
    return data;
  },

  async get(id: string): Promise<DocumentDetail> {
    const { data } = await api.get<DocumentDetail>(`/documents/${id}`);
    return data;
  },

  async delete(id: string): Promise<{ documentId: string; aiResultsDeleted: number; fileRemoved: boolean }> {
    const { data } = await api.delete(`/documents/${id}`);
    return data;
  },

  async verify(
    id: string,
    payload: { type?: string | null; languageCode?: string | null; tags?: string[] }
  ): Promise<DocumentDetail> {
    const { data } = await api.patch<DocumentDetail>(`/documents/${id}/verify`, payload);
    return data;
  },

  async classify(file: File): Promise<ClassificationResponse> {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post<ClassificationResponse>("/ai/classifier/predict", form);
    return data;
  },

  thumbnailUrl(id: string, width = 480): string {
    const base =
      (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
      "http://127.0.0.1:8000";
    return `${base}/documents/${id}/thumbnail?width=${width}`;
  },

  async detectLanguage(file: File): Promise<LanguageDetectionResponse> {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post<LanguageDetectionResponse>("/ai/language/detect", form);
    return data;
  },

  async summarizeDocument(id: string): Promise<{ summary: string }> {
    const { data } = await api.post<{ summary: string }>(`/summarize/document/${id}`);
    console.log("Summary response:", data);
    return data;
  },

  async getSummary(id: string): Promise<{ summary: string }> {
    const { data } = await api.get<{ summary: string }>(`/summarize/${id}`);
    return data;
  },

  async extractInsights(id: string): Promise<{ insights: string }> {
    const { data } = await api.post<{ insights: string }>(`/summarize/${id}/insights`);
    return data;
  },

  async getInsights(id: string): Promise<{ insights: string }> {
    const { data } = await api.get<{ insights: string }>(`/summarize/${id}/get-insights`);
    return data;
  },

  async ask(id: string, question: string): Promise<{ answer: string }> {
    const { data } = await api.post<{ answer: string }>(`/summarize/${id}/ask`, { question });
    return data;
  },

  async getFileText(id: string): Promise<string> {
    const { data } = await api.get(`/documents/${id}/file`, {
      responseType: "arraybuffer",
    });
    const decoder = new TextDecoder("utf-8");
    return decoder.decode(data);
  },

  getFileUrl(id: string): string {
    return `${api.defaults.baseURL}/documents/${id}/file`;
  },

  getPreviewUrl(id: string): string {
    return `${api.defaults.baseURL}/documents/${id}/preview#toolbar=0&navpanes=0&scrollbar=1&view=FitH`;
  },

  async checkSimilarity(file: File): Promise<SimilarityCheckResponse> {
    const form = new FormData();
    form.append("file", file);
    const { data } = await api.post<SimilarityCheckResponse>("/documents/check-similarity", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },

  async simpleVersionUpload(
    documentId: string,
    file: File,
    uploadedBy?: string,
  ): Promise<SimpleVersionUploadResponse> {
    const form = new FormData();
    form.append("file", file);

    const userId = uploadedBy ?? authService.currentUserId() ?? undefined;
    if (userId) form.append("uploaded_by", userId);

    const { data } = await api.post<SimpleVersionUploadResponse>(
      `/documents/${documentId}/versions/simple-upload`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  async getAnalytics(): Promise<AnalyticsSummary> {
    const { data } = await api.get<AnalyticsSummary>("/analytics/summary");
    return data;
  },
};
// ── NEW: client-side upload validation (mirrors backend rules) ───────────────

export const ALLOWED_EXTENSIONS = ["pdf", "docx", "doc", "txt"];
export const MAX_UPLOAD_SIZE_MB = 50;

export function validateFileBeforeUpload(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return `File type '.${ext}' is not allowed. Allowed types: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  const maxBytes = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `File too large: max ${MAX_UPLOAD_SIZE_MB}MB allowed`;
  }
  return null;
}