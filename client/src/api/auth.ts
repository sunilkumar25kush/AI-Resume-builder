import { apiClient, setAuthToken } from "./client";
import type {
  ApiEnvelope,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  User,
} from "@/types";

interface UserPayload {
  user: User;
  token?: string;
}

interface MePayload {
  user: User | null;
}

export const authApi = {
  async register(data: RegisterInput): Promise<User> {
    const res = await apiClient.post<ApiEnvelope<UserPayload>>("/auth/register", data);
    if (res.data.data.token) setAuthToken(res.data.data.token);
    return res.data.data.user;
  },

  async login(data: LoginInput): Promise<User> {
    const res = await apiClient.post<ApiEnvelope<UserPayload>>("/auth/login", data);
    if (res.data.data.token) setAuthToken(res.data.data.token);
    return res.data.data.user;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post<ApiEnvelope<null>>("/auth/logout");
    } finally {
      setAuthToken(null);
    }
  },

  async me(): Promise<User | null> {
    const res = await apiClient.get<ApiEnvelope<MePayload>>("/auth/me");
    if (!res.data.data.user) {
      setAuthToken(null);
    }
    return res.data.data.user;
  },

  async forgotPassword(data: ForgotPasswordInput): Promise<void> {
    await apiClient.post<ApiEnvelope<null>>("/auth/forgot-password", data);
  },

  async validateResetToken(token: string): Promise<{ valid: boolean }> {
    const res = await apiClient.get<ApiEnvelope<{ valid: boolean }>>("/auth/reset-password/validate", {
      params: { token },
    });
    return res.data.data;
  },

  async resetPassword(data: ResetPasswordInput): Promise<void> {
    await apiClient.post<ApiEnvelope<null>>("/auth/reset-password", data);
    setAuthToken(null);
  },

  async googleLogin(credential: string): Promise<User> {
    const res = await apiClient.post<ApiEnvelope<UserPayload>>("/auth/google", { credential });
    if (res.data.data.token) setAuthToken(res.data.data.token);
    return res.data.data.user;
  },

  async getProfile(): Promise<User | null> {
    const res = await apiClient.get<ApiEnvelope<MePayload>>("/users/me");
    return res.data.data.user;
  },

  async updateProfile(data: import("@/types").UpdateProfileInput): Promise<User> {
    const res = await apiClient.patch<ApiEnvelope<UserPayload>>("/users/me", data);
    return res.data.data.user;
  },

  async uploadAvatar(file: File): Promise<User> {
    const form = new FormData();
    form.append("avatar", file);
    const res = await apiClient.patch<ApiEnvelope<UserPayload>>("/users/me/avatar", form);
    return res.data.data.user;
  },
};
