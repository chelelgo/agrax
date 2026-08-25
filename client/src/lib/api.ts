const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

class ApiError extends Error {
  constructor(
    public status: number,
    public data: any,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem("auth_token");

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, data, data.error || "Request failed");
  }

  return data;
}

export const api = {
  auth: {
    register: (data: { email: string; password: string; fullName?: string }) =>
      request<{ user: any; accessToken: string; refreshToken: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    login: (data: { email: string; password: string }) =>
      request<{ user: any; accessToken: string; refreshToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    refresh: (refreshToken: string) =>
      request<{ accessToken: string; refreshToken: string }>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }),

    logout: (refreshToken: string) =>
      request<void>("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }),

    me: () => request<any>("/auth/me"),

    updateProfile: (data: { fullName?: string; phone?: string; avatarUrl?: string; activeOrganizationId?: string }) =>
      request<any>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),

    forgotPassword: (email: string) =>
      request<{ message: string; resetToken?: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),

    resetPassword: (token: string, password: string) =>
      request<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      }),

    verifyEmail: (token: string) =>
      request<{ message: string }>("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ token }),
      }),

    resendVerification: (email: string) =>
      request<{ message: string }>("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
  },

  organizations: {
    list: () => request<any[]>("/organizations"),

    get: (id: string) => request<any>(`/organizations/${id}`),

    create: (data: { name: string; slug: string; country?: string; currency?: string; timezone?: string }) =>
      request<any>("/organizations", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: string, data: { name?: string; country?: string; currency?: string; timezone?: string; logoUrl?: string }) =>
      request<any>(`/organizations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),

    delete: (id: string) => request<void>(`/organizations/${id}`, { method: "DELETE" }),

    switch: (id: string) =>
      request<any>(`/organizations/${id}/switch`, { method: "POST" }),
  },

  profiles: {
    me: () => request<any>("/profiles/me"),

    update: (data: { fullName?: string; phone?: string; avatarUrl?: string; activeOrganizationId?: string }) =>
      request<any>("/profiles/me", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),

    listInOrganization: (organizationId: string) =>
      request<any[]>(`/profiles/organization/${organizationId}`),
  },

  members: {
    list: (organizationId: string) => request<any[]>(`/members/${organizationId}`),

    invite: (organizationId: string, data: { email: string; role: string }) =>
      request<any>(`/members/${organizationId}/invite`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    updateRole: (organizationId: string, memberId: string, role: string) =>
      request<any>(`/members/${organizationId}/${memberId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),

    remove: (organizationId: string, memberId: string) =>
      request<void>(`/members/${organizationId}/${memberId}`, { method: "DELETE" }),

    leave: (organizationId: string) =>
      request<void>(`/members/${organizationId}/leave`, { method: "POST" }),
  },
};

export { ApiError };

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("auth_token", token);
  } else {
    localStorage.removeItem("auth_token");
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem("auth_token");
}

export function setRefreshToken(token: string | null) {
  if (token) {
    localStorage.setItem("refresh_token", token);
  } else {
    localStorage.removeItem("refresh_token");
  }
}

export function getRefreshToken(): string | null {
  return localStorage.getItem("refresh_token");
}

export function clearAuth() {
  localStorage.removeItem("auth_token");
  localStorage.removeItem("refresh_token");
}