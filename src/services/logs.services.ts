import { api } from "./api.services";
import type { LogEntry, LogListResponse } from "../types/api";

export const logsService = {
  async list(params: {
    skip?: number;
    limit?: number;
    status?: string;
    action?: string;
    correlationId?: string;
  } = {}): Promise<LogListResponse> {
    const { data } = await api.get<LogListResponse>("/logs/", {
      params: {
        skip: params.skip ?? 0,
        limit: params.limit ?? 50,
        status: params.status,
        action: params.action,
        correlation_id: params.correlationId,
      },
    });
    return data;
  },

  async get(id: string): Promise<LogEntry> {
    const { data } = await api.get<LogEntry>(`/logs/${id}`);
    return data;
  },
};
