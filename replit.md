# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + ShadCN UI + Recharts

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── task-manager/       # React + Vite task management frontend
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Application: Task Management System (TaskSync)

A full-stack task management system with 5 primary modules:

### Modules

1. **Dashboard** (`/`) — Summary overview with project stats, task completion, hours tracking, charts
2. **Projects** (`/projects`) — Project list and detail views with hierarchical task structure (Epic → Sprint → Task → Sub-task)
3. **Resource Utilization** (`/resources`) — Team capacity tracking, assigned vs actual hours, utilization percentages
4. **Project Status Reports** (`/reports`) — Project-wise progress with completion %, variance analysis, timeline comparison
5. **Configuration** (`/settings`) — User management with roles (admin, project_manager, team_member, viewer)

### Database Schema

- `users` — name, email, role, available_hours_per_week
- `projects` — name, description, status, start/end dates
- `epics` — belongs to project
- `sprints` — belongs to epic, has start/end dates
- `tasks` — belongs to sprint, has status/priority/owner/estimated_hours
- `subtasks` — belongs to task, similar fields
- `time_logs` — tracks actual hours logged against tasks/subtasks by users

### API Endpoints

- `/api/projects` — CRUD for projects
- `/api/projects/:id/epics` — CRUD for epics
- `/api/epics/:id/sprints` — CRUD for sprints
- `/api/sprints/:id/tasks` — CRUD for tasks
- `/api/tasks/:id/subtasks` — CRUD for subtasks
- `/api/users` — CRUD for users
- `/api/time-logs` — Create/delete time logs
- `/api/dashboard/summary` — Dashboard summary data
- `/api/dashboard/resource-utilization` — Resource utilization metrics
- `/api/dashboard/project-status` — Project status report data

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server with all task management routes.

### `artifacts/task-manager` (`@workspace/task-manager`)

React + Vite frontend with sidebar navigation, ShadCN UI components, Recharts for analytics.

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec and Orval codegen config. Run: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec.
