import { api } from "./api.services";
import type {
  DocumentListResponse,
  DocumentUploadResponse,
  ClassificationResponse,
  LanguageDetectionResponse,
  DocumentDetail,
} from "../types/api";

export const documentsService = {
  // async upload(file: File, uploadedBy?: string): Promise<DocumentUploadResponse> {
  //   const form = new FormData();
  //   form.append("file", file);

  //   // Use explicitly passed uploadedBy, or fall back to the logged-in user's email.
  //   // The backend stores this on the document and on every version created,
  //   // so version history shows the correct uploader permanently.
  //   const uploader = uploadedBy ?? localStorage.getItem("idms.email") ?? undefined;
  //   if (uploader) form.append("uploaded_by", uploader);

  //   const { data } = await api.post<DocumentUploadResponse>("/documents/upload", form, {
  //     headers: { "Content-Type": "multipart/form-data" },
  //   });
  //   return data;
  // },
  async upload(file: File, uploadedBy?: string): Promise<DocumentUploadResponse> {
    const form = new FormData();
    form.append("file", file);
  
    // Robust uploader lookup — tries argument first, then stored user object, then fallback key
    const uploadedEmailFromArg = uploadedBy ?? undefined;
  
    let storedUserEmail: string | undefined;
    const storedUser = localStorage.getItem("idms.user"); // ← change this key if your auth stores user differently
    if (storedUser) {
      try {
        const userObj = JSON.parse(storedUser);
        storedUserEmail = userObj?.email;
      } catch {
        // ignore parse errors
      }
    }
  
    const fallbackEmail = localStorage.getItem("idms.email");
  
    const uploader =
      uploadedEmailFromArg ?? storedUserEmail ?? fallbackEmail ?? undefined;
  
    if (uploader) {
      form.append("uploadedBy", uploader); // ← IMPORTANT: camelCase (matches DB field)
    }
  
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
};