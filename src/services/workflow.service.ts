import { api } from "./api.services";
import type {
  TemplateListResponse,
  WorkflowTemplate,
  TemplateCreatePayload,
  TemplateUpdatePayload,
  WorkflowListResponse,
  WorkflowInstance,
  InstanceCreatePayload,
  StepActionPayload,
  NotificationListResponse,
  UnreadCountResponse,
} from "../types/workflow";

const BASE_WF    = "/api/v1/workflows";
const BASE_NOTIF = "/api/v1/notifications";

// ── Templates ─────────────────────────────────────────────────────────────────

export const workflowTemplatesService = {

  async list(params?: { skip?: number; limit?: number; active_only?: boolean }): Promise<TemplateListResponse> {
    const { data } = await api.get<TemplateListResponse>(`${BASE_WF}/templates`, { params });
    return data;
  },

  async get(id: string): Promise<WorkflowTemplate> {
    const { data } = await api.get<WorkflowTemplate>(`${BASE_WF}/templates/${id}`);
    return data;
  },

  async create(payload: TemplateCreatePayload): Promise<WorkflowTemplate> {
    const { data } = await api.post<WorkflowTemplate>(`${BASE_WF}/templates`, payload);
    return data;
  },

  async update(id: string, payload: TemplateUpdatePayload): Promise<WorkflowTemplate> {
    const { data } = await api.patch<WorkflowTemplate>(`${BASE_WF}/templates/${id}`, payload);
    return data;
  },

  async deactivate(id: string): Promise<void> {
    await api.delete(`${BASE_WF}/templates/${id}`);
  },
};

// ── Instances ─────────────────────────────────────────────────────────────────

export const workflowInstancesService = {

  async listMine(params?: { skip?: number; limit?: number }): Promise<WorkflowListResponse> {
    const { data } = await api.get<WorkflowListResponse>(`${BASE_WF}/instances/my`, { params });
    return data;
  },

  async listForDocument(documentId: string, params?: { skip?: number; limit?: number }): Promise<WorkflowListResponse> {
    const { data } = await api.get<WorkflowListResponse>(
      `${BASE_WF}/instances/document/${documentId}`,
      { params }
    );
    return data;
  },

  async get(id: string): Promise<WorkflowInstance> {
    const { data } = await api.get<WorkflowInstance>(`${BASE_WF}/instances/${id}`);
    return data;
  },

  async start(payload: InstanceCreatePayload): Promise<WorkflowInstance> {
    const { data } = await api.post<WorkflowInstance>(`${BASE_WF}/instances`, payload);
    return data;
  },

  async action(id: string, payload: StepActionPayload): Promise<WorkflowInstance> {
    const { data } = await api.post<WorkflowInstance>(
      `${BASE_WF}/instances/${id}/action`,
      payload
    );
    return data;
  },

  async cancel(id: string, reason?: string): Promise<void> {
    await api.post(
      `${BASE_WF}/instances/${id}/cancel`,
      null,
      { params: reason ? { reason } : undefined }
    );
  },
};

// ── Notifications ─────────────────────────────────────────────────────────────

export const notificationsService = {

  async list(params?: {
    skip?:        number;
    limit?:       number;
    unread_only?: boolean;
  }): Promise<NotificationListResponse> {
    const { data } = await api.get<NotificationListResponse>(BASE_NOTIF, { params });
    return data;
  },

  async getUnreadCount(): Promise<UnreadCountResponse> {
    const { data } = await api.get<UnreadCountResponse>(`${BASE_NOTIF}/unread`);
    return data;
  },

  async markRead(id: string): Promise<void> {
    await api.patch(`${BASE_NOTIF}/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await api.patch(`${BASE_NOTIF}/read-all`);
  },

  async delete(id: string): Promise<void> {
    await api.delete(`${BASE_NOTIF}/${id}`);
  },
};