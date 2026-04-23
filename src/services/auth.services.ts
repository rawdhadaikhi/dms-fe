import { api } from "./api.services";

export const authService = {
  async register(email: string, password: string): Promise<void> {
    await api.post("/auth/register", { email, password });
  },

  async login(email: string, _password: string): Promise<{ token: string; email: string }> {
    // NOTE: backend does not yet expose /auth/login — generate a local dev token.
    // Replace with a real JWT call once the endpoint exists.
    const fakeToken = btoa(`${email}:${Date.now()}`);
    localStorage.setItem("idms.token", fakeToken);
    localStorage.setItem("idms.email", email);
    return { token: fakeToken, email };
  },

  logout(): void {
    localStorage.removeItem("idms.token");
    localStorage.removeItem("idms.email");
  },

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem("idms.token"));
  },

  currentEmail(): string | null {
    return localStorage.getItem("idms.email");
  },
};
