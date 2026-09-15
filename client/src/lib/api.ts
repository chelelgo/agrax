import type {
  Farm,
  Field,
  CropVariety,
  CropCycle,
  CropActivity,
  LivestockBreed,
  LivestockGroup,
  Animal,
  AnimalHealthLog,
  AnimalProduction,
  Harvest,
  HarvestSale,
  InventoryItem,
  InventoryStock,
  InventoryTransaction,
  Supplier,
  PurchaseOrder,
  FinancialTransaction,
  Account,
  Budget,
  BudgetLine,
  Asset,
  Loan,
  Task,
  Worker,
  Attendance,
  Payroll,
  FinancialSummary,
  CropYieldReport,
  LivestockSummary,
  InventoryValuation,
  LaborSummary,
  DashboardReport,
  Apiary,
  Hive,
  HiveInspection,
  ForageLog,
  HoneyExtraction,
  OrchardBlock,
  NurseryStock,
  FruitHarvest,
  Flock,
  EggCollection,
  MarketplaceListing,
} from "./api-types";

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

/** Like `request`, but for endpoints that return text rather than JSON. */
async function requestText(endpoint: string, options: RequestInit = {}): Promise<string> {
  const token = localStorage.getItem("auth_token");

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(response.status, data, data.error || "Request failed");
  }

  return response.text();
}

/** Query params for a domain request. Undefined/null entries are dropped. */
export type Query = Record<string, string | number | boolean | undefined | null>;

function qs(params: Query = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

/**
 * Every domain route is organization-scoped: reads take `organizationId` as a
 * query param, writes take it in the body. `organizationId` may be omitted, in
 * which case the backend falls back to the caller's active organization.
 */
function crud<T>(base: string) {
  return {
    list: (params?: Query) => request<T[]>(`${base}${qs(params)}`),
    get: (id: string, params?: Query) => request<T>(`${base}/${id}${qs(params)}`),
    create: (data: Record<string, unknown>) =>
      request<T>(base, { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: Record<string, unknown>) =>
      request<T>(`${base}/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    remove: (id: string, params?: Query) =>
      request<void>(`${base}/${id}${qs(params)}`, { method: "DELETE" }),
  };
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

  // ===== Domain: farms & fields =====
  farms: {
    ...crud<Farm>("/farms"),
    fieldsOfFarm: (farmId: string, params?: Query) =>
      request<Field[]>(`/farms/${farmId}/fields${qs(params)}`),
    fields: {
      get: (fieldId: string, params?: Query) =>
        request<Field>(`/farms/fields/${fieldId}${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<Field>("/farms/fields", { method: "POST", body: JSON.stringify(data) }),
      update: (fieldId: string, data: Record<string, unknown>) =>
        request<Field>(`/farms/fields/${fieldId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      remove: (fieldId: string, params?: Query) =>
        request<void>(`/farms/fields/${fieldId}${qs(params)}`, { method: "DELETE" }),
    },
  },

  // ===== Domain: crops =====
  crops: {
    varieties: crud<CropVariety>("/crops/varieties"),
    cycles: {
      ...crud<CropCycle>("/crops/cycles"),
      activities: (cycleId: string, params?: Query) =>
        request<CropActivity[]>(`/crops/cycles/${cycleId}/activities${qs(params)}`),
    },
    activities: {
      create: (data: Record<string, unknown>) =>
        request<CropActivity>("/crops/activities", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (activityId: string, data: Record<string, unknown>) =>
        request<CropActivity>(`/crops/activities/${activityId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      remove: (activityId: string, params?: Query) =>
        request<void>(`/crops/activities/${activityId}${qs(params)}`, { method: "DELETE" }),
    },
  },

  // ===== Domain: livestock =====
  livestock: {
    breeds: crud<LivestockBreed>("/livestock/breeds"),
    groups: crud<LivestockGroup>("/livestock/groups"),
    animals: {
      ...crud<Animal>("/livestock/animals"),
      healthLogs: (animalId: string, params?: Query) =>
        request<AnimalHealthLog[]>(`/livestock/animals/${animalId}/health-logs${qs(params)}`),
      // New logs and production records are created on the org-wide routes,
      // with the animal named in the body; there is no per-animal POST.
      addHealthLog: (animalId: string, data: Record<string, unknown>) =>
        request<AnimalHealthLog>("/livestock/health-logs", {
          method: "POST",
          body: JSON.stringify({ ...data, animalId }),
        }),
      production: (animalId: string, params?: Query) =>
        request<AnimalProduction[]>(`/livestock/animals/${animalId}/production${qs(params)}`),
      addProduction: (animalId: string, data: Record<string, unknown>) =>
        request<AnimalProduction>("/livestock/production", {
          method: "POST",
          body: JSON.stringify({ ...data, animalId }),
        }),
    },
    healthLogs: (params?: Query) =>
      request<AnimalHealthLog[]>(`/livestock/health-logs${qs(params)}`),
    production: (params?: Query) =>
      request<AnimalProduction[]>(`/livestock/production${qs(params)}`),
  },

  // ===== Domain: harvests =====
  harvests: {
    ...crud<Harvest>("/harvests"),
    sales: crud<HarvestSale>("/harvests/sales"),
  },

  // ===== Domain: inventory =====
  inventory: {
    items: crud<InventoryItem>("/inventory/items"),
    stocks: crud<InventoryStock>("/inventory/stocks"),
    transactions: {
      list: (params?: Query) =>
        request<InventoryTransaction[]>(`/inventory/transactions${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<InventoryTransaction>("/inventory/transactions", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    suppliers: crud<Supplier>("/inventory/suppliers"),
    purchaseOrders: {
      ...crud<PurchaseOrder>("/inventory/purchase-orders"),
      addItem: (orderId: string, data: Record<string, unknown>) =>
        request<PurchaseOrder>(`/inventory/purchase-orders/${orderId}/items`, {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
  },

  // ===== Domain: finances =====
  finances: {
    transactions: crud<FinancialTransaction>("/finances/transactions"),
    accounts: crud<Account>("/finances/accounts"),
    budgets: {
      ...crud<Budget>("/finances/budgets"),
      addLine: (budgetId: string, data: Record<string, unknown>) =>
        request<BudgetLine>(`/finances/budgets/${budgetId}/lines`, {
          method: "POST",
          body: JSON.stringify(data),
        }),
      updateLine: (budgetId: string, lineId: string, data: Record<string, unknown>) =>
        request<BudgetLine>(`/finances/budgets/${budgetId}/lines/${lineId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      removeLine: (budgetId: string, lineId: string, params?: Query) =>
        request<void>(`/finances/budgets/${budgetId}/lines/${lineId}${qs(params)}`, {
          method: "DELETE",
        }),
    },
    assets: crud<Asset>("/finances/assets"),
    loans: crud<Loan>("/finances/loans"),
  },

  // ===== Domain: tasks, workers & payroll =====
  tasks: {
    ...crud<Task>("/tasks"),
    timeLogs: (taskId: string, params?: Query) =>
      request<unknown[]>(`/tasks/${taskId}/time-logs${qs(params)}`),
    addTimeLog: (taskId: string, data: Record<string, unknown>) =>
      request<unknown>(`/tasks/${taskId}/time-logs`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    workers: crud<Worker>("/tasks/workers"),
    attendance: {
      list: (params?: Query) => request<Attendance[]>(`/tasks/attendance${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<Attendance>("/tasks/attendance", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (id: string, data: Record<string, unknown>) =>
        request<Attendance>(`/tasks/attendance/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      remove: (id: string, params?: Query) =>
        request<void>(`/tasks/attendance/${id}${qs(params)}`, { method: "DELETE" }),
    },
    payrolls: crud<Payroll>("/tasks/payrolls"),
  },

  // ===== Domain: reports =====
  reports: {
    financialSummary: (params?: Query) =>
      request<FinancialSummary>(`/reports/financial-summary${qs(params)}`),
    cropYield: (params?: Query) => request<CropYieldReport>(`/reports/crop-yield${qs(params)}`),
    livestockSummary: (params?: Query) =>
      request<LivestockSummary>(`/reports/livestock-summary${qs(params)}`),
    inventoryValuation: (params?: Query) =>
      request<InventoryValuation>(`/reports/inventory-valuation${qs(params)}`),
    laborSummary: (params?: Query) =>
      request<LaborSummary>(`/reports/labor-summary${qs(params)}`),
    dashboard: (params?: Query) => request<DashboardReport>(`/reports/dashboard${qs(params)}`),
  },

  // ===== Domain: apiary =====
  apiary: {
    ...crud<Apiary>("/apiary"),
    hives: {
      list: (params?: Query) => request<Hive[]>(`/apiary/hives${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<Hive>("/apiary/hives", { method: "POST", body: JSON.stringify(data) }),
      update: (hiveId: string, data: Record<string, unknown>) =>
        request<Hive>(`/apiary/hives/${hiveId}`, { method: "PATCH", body: JSON.stringify(data) }),
      remove: (hiveId: string, params?: Query) =>
        request<void>(`/apiary/hives/${hiveId}${qs(params)}`, { method: "DELETE" }),
    },
    inspections: {
      list: (params?: Query) => request<HiveInspection[]>(`/apiary/inspections${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<HiveInspection>("/apiary/inspections", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
    forageLogs: {
      list: (params?: Query) => request<ForageLog[]>(`/apiary/forage-logs${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<ForageLog>("/apiary/forage-logs", { method: "POST", body: JSON.stringify(data) }),
    },
    extractions: {
      list: (params?: Query) => request<HoneyExtraction[]>(`/apiary/extractions${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<HoneyExtraction>("/apiary/extractions", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
  },

  // ===== Domain: orchards & nursery =====
  orchards: {
    ...crud<OrchardBlock>("/orchards"),
    nursery: {
      list: (params?: Query) => request<NurseryStock[]>(`/orchards/nursery${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<NurseryStock>("/orchards/nursery", { method: "POST", body: JSON.stringify(data) }),
      update: (stockId: string, data: Record<string, unknown>) =>
        request<NurseryStock>(`/orchards/nursery/${stockId}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      remove: (stockId: string, params?: Query) =>
        request<void>(`/orchards/nursery/${stockId}${qs(params)}`, { method: "DELETE" }),
    },
    fruitHarvests: {
      list: (params?: Query) => request<FruitHarvest[]>(`/orchards/fruit-harvests${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<FruitHarvest>("/orchards/fruit-harvests", {
          method: "POST",
          body: JSON.stringify(data),
        }),
    },
  },

  // ===== Domain: poultry =====
  poultry: {
    ...crud<Flock>("/poultry"),
    eggCollections: {
      list: (params?: Query) => request<EggCollection[]>(`/poultry/egg-collections${qs(params)}`),
      create: (data: Record<string, unknown>) =>
        request<EggCollection>("/poultry/egg-collections", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      update: (id: string, data: Record<string, unknown>) =>
        request<EggCollection>(`/poultry/egg-collections/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        }),
      remove: (id: string, params?: Query) =>
        request<void>(`/poultry/egg-collections/${id}${qs(params)}`, { method: "DELETE" }),
    },
  },

  // ===== Domain: marketplace listings =====
  marketplace: {
    listings: crud<MarketplaceListing>("/marketplace/listings"),
  },

  // ===== Export & bulk import =====
  exports: {
    /** Lists exportable resources and their columns. */
    list: (params?: Query) =>
      request<{
        resources: Array<{ resource: string; columns: string[]; csv: string; json: string }>;
      }>(`/exports${qs(params)}`),

    rows: (resource: string, params?: Query) =>
      request<{ resource: string; count: number; rows: Record<string, unknown>[] }>(
        `/exports/${resource}${qs(params)}`,
      ),

    /** Fetches a resource as CSV text. `downloadCsv` turns this into a file. */
    csv: (resource: string, params?: Query) => requestText(`/exports/${resource}.csv${qs(params)}`),
  },

  bulk: {
    importJson: (resource: string, rows: Record<string, unknown>[], params?: Query) =>
      request<BulkResult>(`/bulk/${resource}${qs(params)}`, {
        method: "POST",
        body: JSON.stringify({ rows }),
      }),

    importCsv: (resource: string, csv: string, params?: Query) =>
      request<BulkResult>(`/bulk/${resource}${qs(params)}`, {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: csv,
      }),
  },
};

export interface BulkResult {
  resource: string;
  received: number;
  created: number;
  errors: Array<{ row: number; message: string }>;
}

/** Saves an exported resource to the user's machine as a .csv file. */
export async function downloadCsv(resource: string, params?: Query): Promise<void> {
  const csv = await api.exports.csv(resource, params);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${resource}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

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