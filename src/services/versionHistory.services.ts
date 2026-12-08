import { api } from "./api.services";
import { authService } from "./auth.services";
import type {
  CreateVersionRequest,
  DeleteVersionResponse,
  RestoreVersionResponse,
  UpdateVersionLabelRequest,
  VersionDetail,
  VersionListResponse,
} from "../types/versionHistory";

const BASE = (documentId: string) => `/documentHistory/${documentId}/versions`;
const VER = (documentId: string, versionId: string) => `${BASE(documentId)}/${versionId}`;

const currentUserId = (): string | undefined =>
  authService.currentUserId() ?? undefined;

export const versionsService = {

  list: (
    documentId: string,
    params?: { skip?: number; limit?: number },
  ): Promise<VersionListResponse> =>
    api.get(BASE(documentId), { params }).then((r) => r.data),

  get: (
    documentId: string,
    versionId: string,
  ): Promise<VersionDetail> =>
    api.get(VER(documentId, versionId)).then((r) => r.data),

  getContent: (
    documentId: string,
    versionId: string,
  ): Promise<string> =>
    api.get(`${VER(documentId, versionId)}/content`).then((r) => r.data.content as string),

  create: (
    documentId: string,
    payload: CreateVersionRequest,
  ): Promise<VersionDetail> =>
    api
      .post(BASE(documentId), {
        ...payload,
        userId: payload.userId ?? currentUserId(),   // ← always send userId
      })
      .then((r) => r.data),

  updateLabel: (
    documentId: string,
    versionId: string,
    payload: UpdateVersionLabelRequest,
  ): Promise<VersionDetail> =>
    api
      .patch(VER(documentId, versionId), {
        ...payload,
        userId: (payload as any).userId ?? currentUserId(),  // ← always send userId
      })
      .then((r) => r.data),

  restore: (
    documentId: string,
    versionId: string,
    payload?: { userId?: string },
  ): Promise<RestoreVersionResponse> =>
    api
      .post(`${VER(documentId, versionId)}/restore`, {
        userId: currentUserId(),   // ← always send userId
        ...payload,
      })
      .then((r) => r.data),

  delete: (
    documentId: string,
    versionId: string,
  ): Promise<DeleteVersionResponse> =>
    api.delete(VER(documentId, versionId)).then((r) => r.data),

    simpleVersionUpload: async (
      documentId: string,
      file: File,
      uploadedBy?: string,
    ): Promise<{ documentId: string; versionId: string; versionNumber: string }> => {
      const formData = new FormData();
      formData.append("file", file);
    
      // Send userId (ObjectId), not email
      const userId = uploadedBy ?? currentUserId() ?? undefined;
      if (userId) formData.append("uploaded_by", userId);
    
      const response = await api.post(
        `/documents/${documentId}/versions/simple-upload`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return response.data;
    }
};