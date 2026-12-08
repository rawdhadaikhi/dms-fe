// src/services/auth.services.ts
import { api } from "./api.services";

interface LoginResponse {
  access_token: string;
  token_type:   string;
  user_id:      string;
  email:        string;
  role:         string;
  username?:     string;  // ADD
}

export const authService = {

  async register(email: string, password: string, username:string): Promise<void> {
    await api.post("/auth/register", { email, password, username });
  },

  // ── REAL login — replaces the fake btoa() token ──────────────────────────
  async login(email: string, password: string): Promise<{ token: string; email: string }> {
    const { data } = await api.post<LoginResponse>("/auth/login", {
      email,
      password,
    });

    // Persist everything the app needs
    localStorage.setItem("idms.token",  data.access_token);
    localStorage.setItem("idms.email",  data.email);
    localStorage.setItem("idms.role",   data.role);
    localStorage.setItem("idms.userId", data.user_id);
    localStorage.setItem("idms.username", data.username ?? "");  // ADD

    return { token: data.access_token, email: data.email };
  },

  logout(): void {
    localStorage.removeItem("idms.token");
    localStorage.removeItem("idms.email");
    localStorage.removeItem("idms.role");
    localStorage.removeItem("idms.userId");
    localStorage.removeItem("idms.username");  // ADD

  },

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem("idms.token"));
  },

  currentEmail(): string | null {
    return localStorage.getItem("idms.email");
  },

  currentRole(): string | null {
    return localStorage.getItem("idms.role");
  },

  currentUserId(): string | null {
    return localStorage.getItem("idms.userId");
  },

  isAdmin(): boolean {
    return localStorage.getItem("idms.role") === "admin";
  },
  currentUsername(): string | null {
    return localStorage.getItem("idms.username") || null;  // ADD
  },
};