// services/versionHistory.services.ts
// API service for document version history.
// Full route map:
//   GET    /documentHistory/{docId}/versions                        → list
//   GET    /documentHistory/{docId}/versions/{verId}               → get (with diff)
//   GET    /documentHistory/{docId}/versions/{verId}/content       → getContent
//   POST   /documentHistory/{docId}/versions                       → create
//   PATCH  /documentHistory/{docId}/versions/{verId}               → updateLabel
//   POST   /documentHistory/{docId}/versions/{verId}/restore       → restore
//   DELETE /documentHistory/{docId}/versions/{verId}               → delete

import { api } from "./api.services";
import type {
  CreateVersionRequest,
  DeleteVersionResponse,
  RestoreVersionResponse,
  UpdateVersionLabelRequest,
  VersionDetail,
  VersionListResponse,
} from "../types/versionHistory";

// ── Base path ─────────────────────────────────────────────────────────────────

const BASE = (documentId: string) =>
  `/documentHistory/${documentId}/versions`;

const VER = (documentId: string, versionId: string) =>
  `${BASE(documentId)}/${versionId}`;

// ── Service ───────────────────────────────────────────────────────────────────

export const versionsService = {
  /**
   * GET /documentHistory/{docId}/versions
   * Returns paginated list of versions, newest first.
   * Diff lines excluded — use `get` for those.
   */
  list: (
    documentId: string,
    params?: { skip?: number; limit?: number },
  ): Promise<VersionListResponse> =>
    api
      .get(BASE(documentId), { params })
      .then((r) => r.data),

  /**
   * GET /documentHistory/{docId}/versions/{verId}
   * Returns full version record including diff[].
   */
  get: (
    documentId: string,
    versionId: string,
  ): Promise<VersionDetail> =>
    api
      .get(VER(documentId, versionId))
      .then((r) => r.data),

  /**
   * GET /documentHistory/{docId}/versions/{verId}/content
   * Decrypts the version file and returns extracted plain text.
   * Used for: current version, restored version, empty diff.
   */
  getContent: (
    documentId: string,
    versionId: string,
  ): Promise<string> =>
    api
      .get(`${VER(documentId, versionId)}/content`)
      .then((r) => r.data.content as string),

  /**
   * POST /documentHistory/{docId}/versions
   * Manually save a new named version.
   * 409 if content unchanged.
   */
  create: (
    documentId: string,
    payload: CreateVersionRequest,
  ): Promise<VersionDetail> =>
    api
      .post(BASE(documentId), payload)
      .then((r) => r.data),

  /**
   * PATCH /documentHistory/{docId}/versions/{verId}
   * Rename a version label.
   */
  updateLabel: (
    documentId: string,
    versionId: string,
    payload: UpdateVersionLabelRequest,
  ): Promise<VersionDetail> =>
    api
      .patch(VER(documentId, versionId), payload)
      .then((r) => r.data),

  /**
   * POST /documentHistory/{docId}/versions/{verId}/restore
   * Restore document to a previous version.
   * Always sends {} as body — FastAPI requires a JSON body even if
   * all fields are optional (avoids 422 Unprocessable Entity).
   */
  restore: (
    documentId: string,
    versionId: string,
    payload?: { userId?: string },
  ): Promise<RestoreVersionResponse> =>
    api
      .post(`${VER(documentId, versionId)}/restore`, payload ?? {})
      .then((r) => r.data),

  /**
   * DELETE /documentHistory/{docId}/versions/{verId}
   * Delete a version. 400 if current or only version.
   */
  delete: (
    documentId: string,
    versionId: string,
  ): Promise<DeleteVersionResponse> =>
    api
      .delete(VER(documentId, versionId))
      .then((r) => r.data),
};