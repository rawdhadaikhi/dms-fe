import { api } from "./api.services";
import type { AdminUserCreatePayload, AdminUserUpdatePayload, User, UserListResponse } from "../types/api";

export const usersService = {
  async list(skip = 0, limit = 100): Promise<UserListResponse> {
    const { data } = await api.get<UserListResponse>("/users", { params: { skip, limit } });
    return data;
  },
  async getMe(): Promise<User> {
    const { data } = await api.get<User>("/users/me");
    return data;
  },

  async get(userId: string): Promise<User> {
    const { data } = await api.get<User>(`/users/${userId}`);
    return data;
  },

  async create(payload: AdminUserCreatePayload): Promise<User> {
    const { data } = await api.post<User>("/users", payload);
    return data;
  },

  async update(userId: string, payload: AdminUserUpdatePayload): Promise<User> {
    const { data } = await api.patch<User>(`/users/${userId}`, payload);
    return data;
  },

  async remove(userId: string): Promise<{ deleted: boolean; userId: string }> {
    const { data } = await api.delete<{ deleted: boolean; userId: string }>(`/users/${userId}`);
    return data;
  },
};
