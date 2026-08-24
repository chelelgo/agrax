# Frontend Migration Guide: Supabase → Custom Backend

## Overview
This guide covers migrating the frontend from Supabase client to the new custom backend API.

## Current State
- Frontend uses `@supabase/supabase-js` for all data operations
- Auth handled by Supabase Auth
- Real-time subscriptions via Supabase Realtime
- Row Level Security (RLS) policies on database

## Target State
- Frontend uses custom API client (`client/src/lib/api.ts`)
- Auth handled by JWT tokens from backend
- Real-time via WebSocket (future) or polling
- Authorization in backend middleware

## Migration Steps

### 1. Environment Variables
Replace Supabase env vars with backend URL:
```env
# Old (remove)
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...

# New (add)
VITE_API_URL=http://localhost:3001/api
```

### 2. Authentication Flow

#### Before (Supabase)
```typescript
import { supabase } from "@/integrations/supabase/client";

const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password,
});
```

#### After (Custom Backend)
```typescript
import { authApi } from "@/lib/api";

const { user, token } = await authApi.login({ email, password });
localStorage.setItem("auth_token", token);
```

### 3. Data Fetching

#### Before (Supabase)
```typescript
const { data, error } = await supabase
  .from("organizations")
  .select("*")
  .eq("id", orgId);
```

#### After (Custom Backend)
```typescript
import { organizationApi } from "@/lib/api";

const organization = await organizationApi.get(orgId);
```

### 4. Mutations

#### Before (Supabase)
```typescript
const { data, error } = await supabase
  .from("organizations")
  .insert({ name: "New Farm", slug: "new-farm" });
```

#### After (Custom Backend)
```typescript
import { organizationApi } from "@/lib/api";

const organization = await organizationApi.create({
  name: "New Farm",
  slug: "new-farm",
});
```

### 5. Authorization

#### Before (RLS)
Policies enforced at database level automatically.

#### After (Backend Middleware)
```typescript
// Backend handles auth automatically via middleware
// Frontend just needs valid JWT token
```

### 6. Real-time Updates

#### Before (Supabase Realtime)
```typescript
const channel = supabase
  .channel("organizations")
  .on("postgres_changes", { event: "*", schema: "public", table: "organizations" }, callback)
  .subscribe();
```

#### After (Polling/WebSocket)
```typescript
// Option 1: Polling (immediate)
setInterval(() => fetchData(), 30000);

// Option 2: WebSocket (future)
// const ws = new WebSocket("ws://localhost:3001/ws");
```

## Component Migration Checklist

### Auth Components
- [ ] `src/routes/auth.tsx` - Login/register forms
- [ ] `src/lib/auth-hooks.ts` - Auth state management
- [ ] `src/integrations/supabase/auth-attacher.ts` - Remove
- [ ] `src/integrations/supabase/auth-middleware.ts` - Remove

### Organization Components
- [ ] `src/routes/_authenticated.farm.*` - Farm management
- [ ] Organization switching logic
- [ ] Member management

### Data Hooks
- [ ] Replace `useSupabaseQuery` with custom hooks using `api.ts`
- [ ] Update TanStack Query keys
- [ ] Handle new error formats

## API Client Usage Examples

### Authentication
```typescript
// Register
const { user, token } = await authApi.register({
  email: "user@example.com",
  password: "securepass",
  fullName: "John Farmer",
});

// Login
const { user, token } = await authApi.login({
  email: "user@example.com",
  password: "securepass",
});

// Token stored in localStorage automatically by api client
```

### Organizations
```typescript
// List user's organizations
const orgs = await organizationApi.list();

// Get single organization
const org = await organizationApi.get(orgId);

// Create organization
const newOrg = await organizationApi.create({
  name: "My Farm",
  slug: "my-farm",
  country: "US",
  currency: "USD",
  timezone: "America/New_York",
});

// Switch active organization
await organizationApi.switch(orgId);
```

### Profiles
```typescript
// Get current user profile
const profile = await profileApi.getMe();

// Update profile
await profileApi.updateMe({
  fullName: "John Farmer",
  phone: "+1234567890",
});

// Get all members in organization
const members = await profileApi.listByOrganization(orgId);
```

### Members
```typescript
// List organization members
const members = await memberApi.list(orgId);

// Invite member
await memberApi.invite(orgId, { email: "new@user.com", role: "worker" });

// Update member role
await memberApi.update(orgId, memberId, { role: "manager" });

// Remove member
await memberApi.remove(orgId, memberId);

// Leave organization
await memberApi.leave(orgId);
```

## Error Handling

### Supabase Errors
```typescript
if (error) {
  // error.message, error.code, error.details
}
```

### Custom API Errors
```typescript
import { ApiError } from "@/lib/api";

try {
  await organizationApi.create(data);
} catch (err) {
  if (err instanceof ApiError) {
    // err.status: 400, 401, 403, 404, 409, 500
    // err.data: { error: "...", details: [...] }
  }
}
```

## TanStack Query Integration

```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { organizationApi } from "@/lib/api";

export function useOrganizations() {
  return useQuery({
    queryKey: ["organizations"],
    queryFn: () => organizationApi.list(),
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: organizationApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
    },
  });
}
```

## Testing Checklist

- [ ] User registration works
- [ ] User login works
- [ ] JWT token stored and sent with requests
- [ ] Organization CRUD works
- [ ] Profile management works
- [ ] Member management works
- [ ] Role-based access works (owner/manager/worker)
- [ ] Error handling works
- [ ] Loading states work
- [ ] No Supabase imports remain

## Rollback Plan

If issues arise:
1. Keep Supabase client installed temporarily
2. Use feature flag to switch between APIs
3. Run both in parallel during transition
4. Monitor error rates
5. Full rollback: revert env vars and imports

## Timeline

| Phase | Duration | Tasks |
|-------|----------|-------|
| Setup | 1 day | Create API client, update env |
| Auth | 2 days | Migrate login/register, token handling |
| Organizations | 2 days | Migrate org CRUD, switching |
| Profiles/Members | 2 days | Migrate profile & member management |
| Testing | 2 days | E2E testing, bug fixes |
| Cleanup | 1 day | Remove Supabase code, deps |

Total: ~10 days