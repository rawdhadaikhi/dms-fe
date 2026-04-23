import { api } from "./api.services";
import type { UserListResponse } from "../types/api";

export const usersService = {
  async list(skip = 0, limit = 100): Promise<UserListResponse> {
    const { data } = await api.get<UserListResponse>("/users", { params: { skip, limit } });
    return data;
  },
};
