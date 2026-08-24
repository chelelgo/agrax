# Agrax Backend Architecture

## Overview
Backend API for Agrax agricultural management platform. Built with Node.js, Express, TypeORM, and PostgreSQL (Neon).

## Tech Stack
- **Runtime**: Node.js 20+ (ESM)
- **Framework**: Express.js
- **ORM**: TypeORM 0.3+
- **Database**: PostgreSQL (Neon serverless)
- **Auth**: JWT-based authentication
- **Validation**: Zod
- **Language**: TypeScript (strict mode)

## Project Structure
```
server/
├── src/
│   ├── config/           # Configuration (database, env)
│   ├── entities/         # TypeORM entities
│   ├── migrations/       # Database migrations
│   ├── middleware/       # Express middleware
│   ├── routes/           # API route handlers
│   ├── services/         # Business logic
│   ├── repositories/     # Data access layer
│   ├── types/            # TypeScript types
│   ├── utils/            # Utility functions
│   └── index.ts          # Application entry point
├── package.json
├── tsconfig.json
└── .env.example
```

## Database Schema

### Core Tables
1. **organizations** - Farms/organizations
2. **profiles** - User profiles
3. **organization_members** - User-org relationships with roles
4. **user_roles** - Platform-level roles (admin/user)

### Enums
- `app_role`: admin, user
- `org_role`: owner, manager, worker, accountant, vet, viewer

### Relationships
- Organization 1:N OrganizationMember
- OrganizationMember N:1 Profile (via userId)
- Profile N:1 Organization (active_organization_id)
- User 1:N UserRole

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user + organization
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/profile` - Update profile

### Organizations
- `GET /api/organizations` - List user's organizations
- `GET /api/organizations/:id` - Get organization
- `POST /api/organizations` - Create organization
- `PATCH /api/organizations/:id` - Update organization (owner/manager)
- `DELETE /api/organizations/:id` - Delete organization (owner)
- `POST /api/organizations/:id/switch` - Switch active organization

### Profiles
- `GET /api/profiles/me` - Get current profile
- `PATCH /api/profiles/me` - Update profile
- `GET /api/profiles/organization/:orgId` - Get org members with profiles

### Members
- `GET /api/members/:orgId` - List organization members
- `POST /api/members/:orgId/invite` - Invite member (owner/manager)
- `PATCH /api/members/:orgId/:memberId` - Update member role (owner/manager)
- `DELETE /api/members/:orgId/:memberId` - Remove member (owner/manager)
- `POST /api/members/:orgId/leave` - Leave organization

## Authentication & Authorization

### JWT Token
- Issued on login/register
- Contains: userId, email
- Expires in 7 days (configurable)
- Sent in Authorization header: `Bearer <token>`

### Role-Based Access Control
- **Platform roles**: Admin (full access), User (default)
- **Organization roles**:
  - Owner: Full org control, transfer ownership, delete org
  - Manager: Manage members, update org, manage resources
  - Worker: Read/write operational data
  - Accountant: Financial data access
  - Vet: Livestock health access
  - Viewer: Read-only access

### Middleware
- `authMiddleware` - Validates JWT, attaches user to request
- `requirePlatformRole(...roles)` - Platform-level role check
- `requireOrgRole(orgId, ...roles)` - Organization-level role check

## Migration from Supabase

### Phase 1: Infrastructure (Current)
- [x] Set up TypeORM with Neon PostgreSQL
- [x] Create entities matching Supabase schema
- [x] Create initial migration
- [x] Set up Express server with auth middleware
- [x] Implement core API routes

### Phase 2: Data Migration
- [ ] Export data from Supabase
- [ ] Transform data for Neon
- [ ] Import into Neon
- [ ] Verify data integrity

### Phase 3: Frontend Integration
- [ ] Update frontend API client
- [ ] Replace Supabase client with fetch/axios
- [ ] Update auth flow
- [ ] Test all features

### Phase 4: Advanced Features
- [ ] Real-time subscriptions (WebSocket)
- [ ] File storage (S3-compatible)
- [ ] Background jobs (BullMQ)
- [ ] API documentation (OpenAPI/Swagger)

## Environment Variables
```env
DATABASE_URL=postgresql://user:pass@host/db?sslmode=require
PORT=3001
NODE_ENV=development
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

## Development Commands
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Run migrations
npm run migration:run

# Generate new migration
npm run migration:generate -- -n MigrationName

# Revert last migration
npm run migration:revert
```

## Deployment
1. Set up Neon PostgreSQL database
2. Configure environment variables
3. Run migrations: `npm run migration:run`
4. Build: `npm run build`
5. Start: `npm start`

## Security Considerations
- Helmet.js for security headers
- CORS configured for frontend origin
- Rate limiting on API routes
- JWT tokens with expiration
- Password hashing with bcrypt (to be implemented)
- Input validation with Zod
- SQL injection prevention via TypeORM

## Future Enhancements
- Refresh token rotation
- Multi-factor authentication
- Audit logging
- API versioning
- GraphQL endpoint
- Event-driven architecture