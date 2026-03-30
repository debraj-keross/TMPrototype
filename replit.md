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

A full-stack task management system with 5 primary modules, dark theme, ShadCN UI components throughout.

### Modules

1. **Dashboard** (`/`) — Summary overview with project stats, task completion, hours tracking, charts
2. **Projects** (`/projects`) — Project list and detail views with hierarchical task structure (Epic → Sprint → Task)
   - **Task List View** — Hierarchical expand/collapse tree with full CRUD (create/edit/delete) for all entity levels
   - **Board View** — Kanban board with 4 columns (To Do, In Progress, Done, Blocked)
   - **Backlog** — Tasks belonging to a project but not yet assigned to any sprint
   - **Bulk Upload** — CSV-based bulk import of epics, sprints, and tasks via dialog with paste/file upload, preview table, and import results
   - **Search & Filtering** — By keyword, status, priority, type, sprint status
   - **Sprint Management** — Status lifecycle (Planned/Active/Completed/Cancelled), quick actions
2b. **My Tasks** (`/my-tasks`) — Standalone tasks not associated with any project, with stats cards, filtering, and full CRUD
3. **Resource Utilization** (`/resources`) — Team capacity tracking, assigned vs actual hours, utilization percentages
4. **Project Status Reports** (`/reports`) — Executive summary table, detailed report per project (`/reports/:id`) with sprint breakdowns
5. **Configuration** (`/settings`) — User management with roles (admin, project_manager, team_member, viewer)

### Database Schema

- `users` — name, email, role, available_hours_per_week
- `projects` — name, description, status, start/end dates
- `epics` — belongs to project, has ownerId (FK to users)
- `sprints` — belongs to epic, has status (planned/active/completed/cancelled), start/end dates
- `tasks` — nullable projectId (FK to projects), nullable sprintId (FK to sprints); type (task/bug/story/improvement), status (todo/in_progress/done/blocked), priority (low/medium/high/critical), ownerId, estimatedHours, startDate, endDate, plannedDuration. Tasks can be: in a sprint (sprintId set), in a project backlog (projectId set, sprintId null), or standalone (both null)
- `time_logs` — tracks actual hours logged against tasks by users

### API Endpoints

- `/api/projects` — CRUD for projects
- `/api/projects/:id/epics` — CRUD for epics (with ownerName join)
- `/api/epics/:id/sprints` — CRUD for sprints (with status management)
- `/api/tasks` — GET/POST for standalone tasks (no project/sprint)
- `/api/projects/:projectId/backlog` — GET/POST for project backlog tasks (projectId set, sprintId null)
- `/api/sprints/:id/tasks` — CRUD for tasks (with type, dates, assignee)
- `/api/users` — CRUD for users
- `/api/time-logs` — Create/delete time logs
- `/api/dashboard/summary` — Dashboard summary data
- `/api/dashboard/resource-utilization` — Resource utilization metrics (global)
- `/api/dashboard/resource-utilization/:projectId` — Resource utilization for a specific project
- `/api/dashboard/project-status` — Project status report data
- `/api/dashboard/project-status/:id` — Detailed project status with sprint breakdowns

### UI Theme

- Dark theme always on (class="dark" on HTML root element)
- ShadCN components: Button, Input, Textarea, Label, Select, Dialog, Table, Card, Tabs, DropdownMenu, AlertDialog, Badge
- Custom BadgeCustom component for status/priority badges
- CSS variables: background `224 71% 4%`, sidebar `222 47% 6%`, secondary `215 28% 17%`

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
