# Agrax Server

Backend API for Agrax agricultural management platform.

## Quick Start

### Prerequisites
- Node.js 20+
- Neon PostgreSQL database (or local Postgres)

### Installation
```bash
cd server
npm install
```

### Configuration
Copy `.env.example` to `.env` and fill in values:
```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` - Neon PostgreSQL connection string
- `JWT_SECRET` - Strong random string (32+ chars)
- `FRONTEND_URL` - Frontend origin for CORS

### Database Setup
```bash
# Run migrations
npm run migration:run

# Or generate new migration after entity changes
npm run migration:generate -- -n MigrationName
```

### Development
```bash
# Start with hot reload
npm run dev

# Build for production
npm run build

# Start production
npm start
```

## Project Structure
```
src/
├── config/          # Database, environment config
├── entities/        # TypeORM entities
├── migrations/      # Database migrations
├── middleware/      # Express middleware
├── routes/          # API route handlers
├── services/        # Business logic (to be added)
├── repositories/    # Data access (to be added)
├── types/           # Shared types
├── utils/           # Helpers
└── index.ts         # Entry point
```

## API Documentation
See [backend-architecture.md](../docs/backend-architecture.md) for full API reference.

## Key Features
- **Type-safe ORM**: TypeORM with strict TypeScript
- **Authentication**: JWT with role-based access control
- **Authorization**: Platform roles (admin/user) + Org roles (owner/manager/worker/etc)
- **Validation**: Zod schemas for all inputs
- **Error Handling**: Centralized with proper HTTP codes
- **Security**: Helmet, CORS, rate limiting
- **Migrations**: Version-controlled schema changes

## Scripts
| Command | Description |
|---------|-------------|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Compile TypeScript to dist/ |
| `npm start` | Run production build |
| `npm run migration:run` | Apply pending migrations |
| `npm run migration:generate` | Create new migration |
| `npm run migration:revert` | Rollback last migration |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |

## Environment Variables
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| PORT | No | 3001 | Server port |
| NODE_ENV | No | development | Environment |
| JWT_SECRET | Yes | - | JWT signing secret |
| JWT_EXPIRES_IN | No | 7d | Token expiration |
| FRONTEND_URL | No | http://localhost:5173 | CORS origin |

## Deployment
1. Provision Neon PostgreSQL database
2. Set environment variables
3. Run `npm run migration:run`
4. Run `npm run build`
5. Deploy `dist/` folder (Node.js 20+)

## Testing
```bash
# TODO: Add test setup
# npm test
```

## License
Private - Agrax Project