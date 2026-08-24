const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

class ApiError extends Error {
  constructor(public status: number, public data: unknown) {
    super(data instanceof Object && "error" in data ? String(data.error) : "API Error");
    this.name = "ApiError";
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("auth_token");
  
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, data);
  }

  return data as T;
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: "GET" }),
  post: <T>(endpoint: string, body: unknown) => request<T>(endpoint, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(endpoint: string, body: unknown) => request<T>(endpoint, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: "DELETE" }),
};

// Auth
export const authApi = {
  register: (data: { email: string; password: string; fullName?: string }) =>
    api.post<{ user: any; token: string }>("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post<{ user: any; token: string }>("/auth/login", data),
  getMe: () => api.get<any>("/auth/me"),
  updateProfile: (data: { fullName?: string; phone?: string; avatarUrl?: string }) =>
    api.patch<any>("/auth/profile", data),
};

// Organizations
export const organizationApi = {
  list: () => api.get<any[]>("/organizations"),
  get: (id: string) => api.get<any>(`/organizations/${id}`),
  create: (data: { name: string; slug: string; country?: string; currency?: string; timezone?: string }) =>
    api.post<any>("/organizations", data),
  update: (id: string, data: { name?: string; country?: string; currency?: string; timezone?: string; logoUrl?: string }) =>
    api.patch<any>(`/organizations/${id}`, data),
  delete: (id: string) => api.delete<void>(`/organizations/${id}`),
  switch: (id: string) => api.post<any>(`/organizations/${id}/switch`, {}),
};

// Profiles
export const profileApi = {
  getMe: () => api.get<any>("/profiles/me"),
  updateMe: (data: { fullName?: string; phone?: string; avatarUrl?: string; activeOrganizationId?: string }) =>
    api.patch<any>("/profiles/me", data),
  listByOrganization: (orgId: string) => api.get<any[]>(`/profiles/organization/${orgId}`),
};

// Members
export const memberApi = {
  list: (orgId: string) => api.get<any[]>(`/members/${orgId}`),
  invite: (orgId: string, data: { email: string; role?: string }) =>
    api.post<any>(`/members/${orgId}/invite`, data),
  update: (orgId: string, memberId: string, data: { role: string }) =>
    api.patch<any>(`/members/${orgId}/${memberId}`, data),
  remove: (orgId: string, memberId: string) => api.delete<void>(`/members/${orgId}/${memberId}`),
  leave: (orgId: string) => api.post<void>(`/members/${orgId}/leave`, {}),
};

export { ApiError };
export type { };