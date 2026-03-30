import { db, projectsTable, epicsTable, sprintsTable, tasksTable, usersTable, timeLogsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

async function seed() {
  console.log("Clearing existing data...");
  await db.delete(timeLogsTable);
  await db.delete(tasksTable);
  await db.delete(sprintsTable);
  await db.delete(epicsTable);
  await db.delete(projectsTable);
  await db.delete(usersTable);

  await db.execute(sql`ALTER SEQUENCE users_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE projects_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE epics_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE sprints_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE tasks_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE time_logs_id_seq RESTART WITH 1`);

  console.log("Seeding users...");
  const users = await db.insert(usersTable).values([
    { name: "Alice Johnson", email: "alice@tasksync.io", role: "admin" },
    { name: "Bob Smith", email: "bob@tasksync.io", role: "project_manager" },
    { name: "Carol Williams", email: "carol@tasksync.io", role: "team_member" },
    { name: "Dave Brown", email: "dave@tasksync.io", role: "team_member" },
    { name: "Eve Davis", email: "eve@tasksync.io", role: "team_member" },
    { name: "Frank Miller", email: "frank@tasksync.io", role: "team_member" },
    { name: "Grace Lee", email: "grace@tasksync.io", role: "project_manager" },
    { name: "Henry Wilson", email: "henry@tasksync.io", role: "team_member" },
  ]).returning();
  console.log(`  Created ${users.length} users`);

  console.log("Seeding projects...");
  const projects = await db.insert(projectsTable).values([
    {
      name: "Website Redesign",
      description: "Complete redesign of the company website with modern UI/UX, improved performance, and mobile-first approach",
      status: "in_progress",
      startDate: "2026-01-15",
      endDate: "2026-06-30",
      ownerId: 1,
    },
    {
      name: "Mobile App Development",
      description: "Native mobile application for iOS and Android with real-time sync, push notifications, and offline support",
      status: "in_progress",
      startDate: "2026-02-01",
      endDate: "2026-08-31",
      ownerId: 2,
    },
    {
      name: "API Integration Platform",
      description: "Build a unified API gateway with rate limiting, authentication, webhook management, and developer portal",
      status: "in_progress",
      startDate: "2026-03-01",
      endDate: "2026-09-30",
      ownerId: 7,
    },
    {
      name: "Data Analytics Dashboard",
      description: "Real-time analytics platform with custom report builder, automated insights, and executive summaries",
      status: "not_started",
      startDate: "2026-05-01",
      endDate: "2026-11-30",
      ownerId: 2,
    },
    {
      name: "DevOps Pipeline Upgrade",
      description: "Modernize CI/CD infrastructure with containerization, automated testing, blue-green deployments, and monitoring",
      status: "completed",
      startDate: "2025-10-01",
      endDate: "2026-02-28",
      ownerId: 1,
    },
  ]).returning();
  console.log(`  Created ${projects.length} projects`);

  console.log("Seeding epics...");
  const epics = await db.insert(epicsTable).values([
    // Project 1: Website Redesign
    { name: "Frontend Redesign", description: "Redesign all frontend pages with new design system", projectId: 1, ownerId: 1 },
    { name: "Backend Optimization", description: "Optimize backend performance and API response times", projectId: 1, ownerId: 4 },
    { name: "Content Migration", description: "Migrate and restructure all existing content", projectId: 1, ownerId: 3 },
    // Project 2: Mobile App
    { name: "Core Features", description: "Authentication, user profiles, and core navigation", projectId: 2, ownerId: 2 },
    { name: "Push Notifications", description: "Real-time push notification system", projectId: 2, ownerId: 5 },
    { name: "Offline Mode", description: "Offline-first data sync and caching", projectId: 2, ownerId: 4 },
    // Project 3: API Platform
    { name: "API Gateway", description: "Core gateway with routing, rate limiting, and auth", projectId: 3, ownerId: 7 },
    { name: "Developer Portal", description: "Self-service developer documentation and API keys", projectId: 3, ownerId: 6 },
    { name: "Webhook Engine", description: "Event-driven webhook delivery system", projectId: 3, ownerId: 8 },
    // Project 4: Analytics
    { name: "Data Pipeline", description: "ETL pipeline and data warehouse setup", projectId: 4, ownerId: 2 },
    { name: "Report Builder", description: "Custom drag-and-drop report builder", projectId: 4, ownerId: 3 },
    // Project 5: DevOps
    { name: "CI/CD Modernization", description: "Container-based build and deploy pipeline", projectId: 5, ownerId: 1 },
    { name: "Monitoring & Alerts", description: "Comprehensive monitoring, logging, and alerting", projectId: 5, ownerId: 8 },
  ]).returning();
  console.log(`  Created ${epics.length} epics`);

  console.log("Seeding sprints...");
  const sprints = await db.insert(sprintsTable).values([
    // Epic 1: Frontend Redesign (Project 1)
    { name: "Sprint 1 - Design System", epicId: 1, status: "completed", startDate: "2026-01-15", endDate: "2026-01-28" },
    { name: "Sprint 2 - Homepage", epicId: 1, status: "completed", startDate: "2026-01-29", endDate: "2026-02-11" },
    { name: "Sprint 3 - Inner Pages", epicId: 1, status: "active", startDate: "2026-02-12", endDate: "2026-02-25" },
    { name: "Sprint 4 - Forms & Interactions", epicId: 1, status: "planned", startDate: "2026-02-26", endDate: "2026-03-11" },
    // Epic 2: Backend Optimization (Project 1)
    { name: "Sprint 1 - DB Optimization", epicId: 2, status: "completed", startDate: "2026-01-15", endDate: "2026-01-28" },
    { name: "Sprint 2 - API Caching", epicId: 2, status: "active", startDate: "2026-01-29", endDate: "2026-02-11" },
    // Epic 3: Content Migration (Project 1)
    { name: "Sprint 1 - Content Audit", epicId: 3, status: "active", startDate: "2026-03-01", endDate: "2026-03-14" },
    // Epic 4: Core Features (Project 2)
    { name: "Sprint 1 - Auth & Profile", epicId: 4, status: "completed", startDate: "2026-02-01", endDate: "2026-02-14" },
    { name: "Sprint 2 - Dashboard", epicId: 4, status: "active", startDate: "2026-02-15", endDate: "2026-02-28" },
    { name: "Sprint 3 - Settings", epicId: 4, status: "planned", startDate: "2026-03-01", endDate: "2026-03-14" },
    // Epic 5: Push Notifications (Project 2)
    { name: "Sprint 1 - Infrastructure", epicId: 5, status: "active", startDate: "2026-03-01", endDate: "2026-03-14" },
    { name: "Sprint 2 - UI & Preferences", epicId: 5, status: "planned", startDate: "2026-03-15", endDate: "2026-03-28" },
    // Epic 6: Offline Mode (Project 2)
    { name: "Sprint 1 - Local Storage", epicId: 6, status: "planned", startDate: "2026-04-01", endDate: "2026-04-14" },
    // Epic 7: API Gateway (Project 3)
    { name: "Sprint 1 - Core Routing", epicId: 7, status: "completed", startDate: "2026-03-01", endDate: "2026-03-14" },
    { name: "Sprint 2 - Auth & Rate Limiting", epicId: 7, status: "active", startDate: "2026-03-15", endDate: "2026-03-28" },
    // Epic 8: Developer Portal (Project 3)
    { name: "Sprint 1 - Portal Setup", epicId: 8, status: "planned", startDate: "2026-04-01", endDate: "2026-04-14" },
    // Epic 9: Webhook Engine (Project 3)
    { name: "Sprint 1 - Event System", epicId: 9, status: "planned", startDate: "2026-04-15", endDate: "2026-04-28" },
    // Epic 10: Data Pipeline (Project 4)
    { name: "Sprint 1 - ETL Setup", epicId: 10, status: "planned", startDate: "2026-05-01", endDate: "2026-05-14" },
    // Epic 11: Report Builder (Project 4)
    { name: "Sprint 1 - UI Framework", epicId: 11, status: "planned", startDate: "2026-06-01", endDate: "2026-06-14" },
    // Epic 12: CI/CD (Project 5)
    { name: "Sprint 1 - Docker Setup", epicId: 12, status: "completed", startDate: "2025-10-01", endDate: "2025-10-14" },
    { name: "Sprint 2 - Pipeline Config", epicId: 12, status: "completed", startDate: "2025-10-15", endDate: "2025-10-28" },
    { name: "Sprint 3 - Blue-Green Deploy", epicId: 12, status: "completed", startDate: "2025-10-29", endDate: "2025-11-11" },
    // Epic 13: Monitoring (Project 5)
    { name: "Sprint 1 - Logging", epicId: 13, status: "completed", startDate: "2025-11-12", endDate: "2025-11-25" },
    { name: "Sprint 2 - Alerting", epicId: 13, status: "completed", startDate: "2025-11-26", endDate: "2025-12-09" },
  ]).returning();
  console.log(`  Created ${sprints.length} sprints`);

  console.log("Seeding tasks...");
  const taskData = [
    // === Project 1: Website Redesign ===
    // Sprint 1 - Design System (completed)
    { title: "Create color palette and typography", type: "story", status: "done", priority: "critical", estimatedHours: 6, ownerId: 1, sprintId: 1, projectId: 1, startDate: "2026-01-15", endDate: "2026-01-17" },
    { title: "Build button component variants", type: "task", status: "done", priority: "high", estimatedHours: 4, ownerId: 3, sprintId: 1, projectId: 1, startDate: "2026-01-17", endDate: "2026-01-19" },
    { title: "Design form input components", type: "task", status: "done", priority: "high", estimatedHours: 5, ownerId: 3, sprintId: 1, projectId: 1, startDate: "2026-01-19", endDate: "2026-01-21" },
    { title: "Create card and modal components", type: "task", status: "done", priority: "medium", estimatedHours: 8, ownerId: 5, sprintId: 1, projectId: 1, startDate: "2026-01-21", endDate: "2026-01-25" },
    { title: "Design navigation and sidebar patterns", type: "story", status: "done", priority: "high", estimatedHours: 6, ownerId: 1, sprintId: 1, projectId: 1, startDate: "2026-01-22", endDate: "2026-01-26" },
    // Sprint 2 - Homepage (completed)
    { title: "Design homepage hero section", type: "story", status: "done", priority: "critical", estimatedHours: 8, ownerId: 1, sprintId: 2, projectId: 1, startDate: "2026-01-29", endDate: "2026-02-02" },
    { title: "Implement responsive hero section", type: "task", status: "done", priority: "high", estimatedHours: 12, ownerId: 3, sprintId: 2, projectId: 1, startDate: "2026-02-02", endDate: "2026-02-06" },
    { title: "Build feature showcase grid", type: "task", status: "done", priority: "medium", estimatedHours: 6, ownerId: 5, sprintId: 2, projectId: 1, startDate: "2026-02-04", endDate: "2026-02-07" },
    { title: "Create testimonials carousel", type: "task", status: "done", priority: "low", estimatedHours: 5, ownerId: 3, sprintId: 2, projectId: 1, startDate: "2026-02-07", endDate: "2026-02-10" },
    { title: "Fix hero image loading on mobile", type: "bug", status: "done", priority: "high", estimatedHours: 3, ownerId: 5, sprintId: 2, projectId: 1, startDate: "2026-02-09", endDate: "2026-02-10" },
    // Sprint 3 - Inner Pages (active)
    { title: "Design about page layout", type: "story", status: "done", priority: "medium", estimatedHours: 4, ownerId: 1, sprintId: 3, projectId: 1, startDate: "2026-02-12", endDate: "2026-02-14" },
    { title: "Implement about page", type: "task", status: "done", priority: "medium", estimatedHours: 8, ownerId: 3, sprintId: 3, projectId: 1, startDate: "2026-02-14", endDate: "2026-02-18" },
    { title: "Build pricing page with toggle", type: "task", status: "in_progress", priority: "high", estimatedHours: 10, ownerId: 5, sprintId: 3, projectId: 1, startDate: "2026-02-16", endDate: "2026-02-23" },
    { title: "Create contact form with validation", type: "task", status: "in_progress", priority: "high", estimatedHours: 6, ownerId: 3, sprintId: 3, projectId: 1, startDate: "2026-02-18" },
    { title: "Blog listing page layout", type: "task", status: "todo", priority: "medium", estimatedHours: 8, ownerId: 1 , sprintId: 3, projectId: 1 },
    { title: "Blog post detail template", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: 5, sprintId: 3, projectId: 1 },
    { title: "Fix broken responsive layout on tablets", type: "bug", status: "in_progress", priority: "critical", estimatedHours: 3, ownerId: 3, sprintId: 3, projectId: 1, startDate: "2026-02-20" },
    // Sprint 4 - Forms (planned)
    { title: "Multi-step registration form", type: "story", status: "todo", priority: "high", estimatedHours: 16, ownerId: 1, sprintId: 4, projectId: 1 },
    { title: "Search with autocomplete", type: "task", status: "todo", priority: "medium", estimatedHours: 10, ownerId: 5, sprintId: 4, projectId: 1 },
    { title: "Dark mode toggle implementation", type: "improvement", status: "todo", priority: "low", estimatedHours: 4, ownerId: 3, sprintId: 4, projectId: 1 },
    // Sprint 5 - DB Optimization (completed)
    { title: "Add database connection pooling", type: "task", status: "done", priority: "critical", estimatedHours: 6, ownerId: 4, sprintId: 5, projectId: 1, startDate: "2026-01-15", endDate: "2026-01-19" },
    { title: "Optimize N+1 query patterns", type: "improvement", status: "done", priority: "high", estimatedHours: 12, ownerId: 4, sprintId: 5, projectId: 1, startDate: "2026-01-17", endDate: "2026-01-24" },
    { title: "Add composite database indexes", type: "task", status: "done", priority: "high", estimatedHours: 4, ownerId: 4, sprintId: 5, projectId: 1, startDate: "2026-01-22", endDate: "2026-01-24" },
    { title: "Fix memory leak in query cache", type: "bug", status: "done", priority: "critical", estimatedHours: 8, ownerId: 6, sprintId: 5, projectId: 1, startDate: "2026-01-20", endDate: "2026-01-25" },
    // Sprint 6 - API Caching (active)
    { title: "Implement Redis caching layer", type: "task", status: "done", priority: "high", estimatedHours: 10, ownerId: 4, sprintId: 6, projectId: 1, startDate: "2026-01-29", endDate: "2026-02-04" },
    { title: "Add cache invalidation strategy", type: "task", status: "in_progress", priority: "high", estimatedHours: 8, ownerId: 4, sprintId: 6, projectId: 1, startDate: "2026-02-04" },
    { title: "Benchmark API response times", type: "task", status: "todo", priority: "medium", estimatedHours: 4, ownerId: 6, sprintId: 6, projectId: 1 },
    // Sprint 7 - Content Audit (active)
    { title: "Inventory all existing pages", type: "task", status: "done", priority: "high", estimatedHours: 6, ownerId: 3, sprintId: 7, projectId: 1, startDate: "2026-03-01", endDate: "2026-03-04" },
    { title: "Map content to new site structure", type: "task", status: "in_progress", priority: "high", estimatedHours: 8, ownerId: 3, sprintId: 7, projectId: 1, startDate: "2026-03-04" },
    { title: "Identify outdated content for removal", type: "task", status: "todo", priority: "medium", estimatedHours: 4, ownerId: 5, sprintId: 7, projectId: 1 },
    // Backlog tasks for Project 1
    { title: "Accessibility audit and WCAG compliance", type: "story", status: "todo", priority: "high", estimatedHours: 20, ownerId: 1, sprintId: null, projectId: 1 },
    { title: "SEO optimization for all pages", type: "improvement", status: "todo", priority: "medium", estimatedHours: 12, ownerId: null, sprintId: null, projectId: 1 },
    { title: "Performance audit with Lighthouse", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: null, sprintId: null, projectId: 1 },
    { title: "Set up A/B testing framework", type: "task", status: "todo", priority: "low", estimatedHours: 10, ownerId: null, sprintId: null, projectId: 1 },

    // === Project 2: Mobile App ===
    // Sprint 8 - Auth & Profile (completed)
    { title: "Implement OAuth 2.0 login flow", type: "task", status: "done", priority: "critical", estimatedHours: 12, ownerId: 2, sprintId: 8, projectId: 2, startDate: "2026-02-01", endDate: "2026-02-07" },
    { title: "Build user profile screen", type: "task", status: "done", priority: "high", estimatedHours: 8, ownerId: 5, sprintId: 8, projectId: 2, startDate: "2026-02-05", endDate: "2026-02-10" },
    { title: "Add biometric authentication", type: "task", status: "done", priority: "medium", estimatedHours: 6, ownerId: 2, sprintId: 8, projectId: 2, startDate: "2026-02-08", endDate: "2026-02-12" },
    { title: "Profile image upload and crop", type: "task", status: "done", priority: "low", estimatedHours: 5, ownerId: 5, sprintId: 8, projectId: 2, startDate: "2026-02-10", endDate: "2026-02-13" },
    { title: "Fix token refresh race condition", type: "bug", status: "done", priority: "critical", estimatedHours: 4, ownerId: 2, sprintId: 8, projectId: 2, startDate: "2026-02-12", endDate: "2026-02-13" },
    // Sprint 9 - Dashboard (active)
    { title: "Design mobile dashboard layout", type: "story", status: "done", priority: "high", estimatedHours: 6, ownerId: 1, sprintId: 9, projectId: 2, startDate: "2026-02-15", endDate: "2026-02-18" },
    { title: "Build dashboard stats widgets", type: "task", status: "done", priority: "high", estimatedHours: 10, ownerId: 5, sprintId: 9, projectId: 2, startDate: "2026-02-18", endDate: "2026-02-24" },
    { title: "Implement pull-to-refresh", type: "task", status: "in_progress", priority: "medium", estimatedHours: 4, ownerId: 4, sprintId: 9, projectId: 2, startDate: "2026-02-24" },
    { title: "Charts and data visualization", type: "task", status: "in_progress", priority: "high", estimatedHours: 12, ownerId: 5, sprintId: 9, projectId: 2, startDate: "2026-02-22" },
    { title: "Bottom navigation with animations", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: 4, sprintId: 9, projectId: 2 },
    { title: "Dashboard loading skeleton", type: "improvement", status: "todo", priority: "low", estimatedHours: 3, ownerId: null, sprintId: 9, projectId: 2 },
    // Sprint 10 - Settings (planned)
    { title: "App settings screen", type: "task", status: "todo", priority: "high", estimatedHours: 8, ownerId: 5, sprintId: 10, projectId: 2 },
    { title: "Theme customization options", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: 4, sprintId: 10, projectId: 2 },
    { title: "Notification preferences", type: "task", status: "todo", priority: "high", estimatedHours: 5, ownerId: 5, sprintId: 10, projectId: 2 },
    // Sprint 11 - Push Infrastructure (active)
    { title: "Set up Firebase Cloud Messaging", type: "task", status: "done", priority: "critical", estimatedHours: 8, ownerId: 5, sprintId: 11, projectId: 2, startDate: "2026-03-01", endDate: "2026-03-05" },
    { title: "Build notification delivery service", type: "task", status: "in_progress", priority: "high", estimatedHours: 12, ownerId: 8, sprintId: 11, projectId: 2, startDate: "2026-03-05" },
    { title: "Implement notification grouping", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: 5, sprintId: 11, projectId: 2 },
    { title: "Add silent push for data sync", type: "task", status: "todo", priority: "high", estimatedHours: 8, ownerId: 8, sprintId: 11, projectId: 2 },
    // Sprint 12 - Push UI (planned)
    { title: "Notification center screen", type: "task", status: "todo", priority: "high", estimatedHours: 10, ownerId: 5, sprintId: 12, projectId: 2 },
    { title: "In-app notification banner", type: "task", status: "todo", priority: "medium", estimatedHours: 5, ownerId: 4, sprintId: 12, projectId: 2 },
    // Sprint 13 - Local Storage (planned)
    { title: "SQLite local database setup", type: "task", status: "todo", priority: "critical", estimatedHours: 10, ownerId: 4, sprintId: 13, projectId: 2 },
    { title: "Offline queue for mutations", type: "task", status: "todo", priority: "high", estimatedHours: 14, ownerId: 8, sprintId: 13, projectId: 2 },
    { title: "Conflict resolution strategy", type: "story", status: "todo", priority: "high", estimatedHours: 8, ownerId: 2, sprintId: 13, projectId: 2 },
    // Backlog for Project 2
    { title: "App store submission preparation", type: "task", status: "todo", priority: "high", estimatedHours: 8, ownerId: null, sprintId: null, projectId: 2 },
    { title: "Crash reporting integration (Sentry)", type: "task", status: "todo", priority: "medium", estimatedHours: 4, ownerId: null, sprintId: null, projectId: 2 },
    { title: "Deep linking support", type: "task", status: "todo", priority: "low", estimatedHours: 6, ownerId: null, sprintId: null, projectId: 2 },

    // === Project 3: API Platform ===
    // Sprint 14 - Core Routing (completed)
    { title: "Implement request routing engine", type: "task", status: "done", priority: "critical", estimatedHours: 16, ownerId: 7, sprintId: 14, projectId: 3, startDate: "2026-03-01", endDate: "2026-03-08" },
    { title: "Add health check endpoints", type: "task", status: "done", priority: "high", estimatedHours: 3, ownerId: 6, sprintId: 14, projectId: 3, startDate: "2026-03-04", endDate: "2026-03-05" },
    { title: "Request/response logging middleware", type: "task", status: "done", priority: "high", estimatedHours: 6, ownerId: 8, sprintId: 14, projectId: 3, startDate: "2026-03-06", endDate: "2026-03-10" },
    { title: "Load balancer configuration", type: "task", status: "done", priority: "medium", estimatedHours: 8, ownerId: 7, sprintId: 14, projectId: 3, startDate: "2026-03-09", endDate: "2026-03-13" },
    // Sprint 15 - Auth & Rate Limiting (active)
    { title: "JWT token validation middleware", type: "task", status: "done", priority: "critical", estimatedHours: 8, ownerId: 7, sprintId: 15, projectId: 3, startDate: "2026-03-15", endDate: "2026-03-19" },
    { title: "API key management system", type: "task", status: "in_progress", priority: "high", estimatedHours: 12, ownerId: 6, sprintId: 15, projectId: 3, startDate: "2026-03-19" },
    { title: "Sliding window rate limiter", type: "task", status: "in_progress", priority: "high", estimatedHours: 10, ownerId: 8, sprintId: 15, projectId: 3, startDate: "2026-03-20" },
    { title: "IP whitelist/blacklist", type: "task", status: "todo", priority: "medium", estimatedHours: 6, ownerId: 7, sprintId: 15, projectId: 3 },
    { title: "Rate limit exceeded response handling", type: "bug", status: "blocked", priority: "high", estimatedHours: 4, ownerId: 6, sprintId: 15, projectId: 3 },
    // Sprint 16 - Portal (planned)
    { title: "Developer registration flow", type: "task", status: "todo", priority: "high", estimatedHours: 10, ownerId: 6, sprintId: 16, projectId: 3 },
    { title: "Interactive API documentation", type: "story", status: "todo", priority: "high", estimatedHours: 16, ownerId: 6, sprintId: 16, projectId: 3 },
    { title: "API key self-service dashboard", type: "task", status: "todo", priority: "medium", estimatedHours: 8, ownerId: 8, sprintId: 16, projectId: 3 },
    // Sprint 17 - Webhooks (planned)
    { title: "Event subscription system", type: "task", status: "todo", priority: "critical", estimatedHours: 14, ownerId: 8, sprintId: 17, projectId: 3 },
    { title: "Webhook delivery with retries", type: "task", status: "todo", priority: "high", estimatedHours: 10, ownerId: 7, sprintId: 17, projectId: 3 },
    { title: "Webhook payload signing", type: "task", status: "todo", priority: "high", estimatedHours: 5, ownerId: 6, sprintId: 17, projectId: 3 },
    // Backlog for Project 3
    { title: "GraphQL gateway support", type: "story", status: "todo", priority: "medium", estimatedHours: 20, ownerId: null, sprintId: null, projectId: 3 },
    { title: "API versioning strategy", type: "task", status: "todo", priority: "high", estimatedHours: 8, ownerId: null, sprintId: null, projectId: 3 },

    // === Project 4: Analytics (not started) ===
    // Sprint 18 - ETL (planned)
    { title: "Design data warehouse schema", type: "story", status: "todo", priority: "critical", estimatedHours: 12, ownerId: 2, sprintId: 18, projectId: 4 },
    { title: "Build ETL pipeline framework", type: "task", status: "todo", priority: "high", estimatedHours: 20, ownerId: 4, sprintId: 18, projectId: 4 },
    { title: "Data source connectors", type: "task", status: "todo", priority: "high", estimatedHours: 16, ownerId: 8, sprintId: 18, projectId: 4 },
    // Sprint 19 - Reports (planned)
    { title: "Drag-and-drop report canvas", type: "task", status: "todo", priority: "high", estimatedHours: 20, ownerId: 3, sprintId: 19, projectId: 4 },
    { title: "Chart widget library", type: "task", status: "todo", priority: "high", estimatedHours: 16, ownerId: 5, sprintId: 19, projectId: 4 },
    { title: "PDF export functionality", type: "task", status: "todo", priority: "medium", estimatedHours: 8, ownerId: null, sprintId: 19, projectId: 4 },
    // Backlog for Project 4
    { title: "AI-powered insights engine", type: "story", status: "todo", priority: "low", estimatedHours: 40, ownerId: null, sprintId: null, projectId: 4 },
    { title: "Scheduled report delivery", type: "task", status: "todo", priority: "medium", estimatedHours: 10, ownerId: null, sprintId: null, projectId: 4 },

    // === Project 5: DevOps (completed) ===
    // Sprint 20 - Docker
    { title: "Dockerize all microservices", type: "task", status: "done", priority: "critical", estimatedHours: 16, ownerId: 1, sprintId: 20, projectId: 5, startDate: "2025-10-01", endDate: "2025-10-08" },
    { title: "Create docker-compose orchestration", type: "task", status: "done", priority: "high", estimatedHours: 8, ownerId: 6, sprintId: 20, projectId: 5, startDate: "2025-10-06", endDate: "2025-10-10" },
    { title: "Set up container registry", type: "task", status: "done", priority: "high", estimatedHours: 4, ownerId: 1, sprintId: 20, projectId: 5, startDate: "2025-10-10", endDate: "2025-10-12" },
    // Sprint 21 - Pipeline Config
    { title: "Configure GitHub Actions workflows", type: "task", status: "done", priority: "critical", estimatedHours: 10, ownerId: 1, sprintId: 21, projectId: 5, startDate: "2025-10-15", endDate: "2025-10-21" },
    { title: "Add automated test suite to pipeline", type: "task", status: "done", priority: "high", estimatedHours: 8, ownerId: 6, sprintId: 21, projectId: 5, startDate: "2025-10-19", endDate: "2025-10-24" },
    { title: "Build artifact caching", type: "improvement", status: "done", priority: "medium", estimatedHours: 4, ownerId: 8, sprintId: 21, projectId: 5, startDate: "2025-10-24", endDate: "2025-10-27" },
    // Sprint 22 - Blue-Green
    { title: "Set up blue-green environments", type: "task", status: "done", priority: "critical", estimatedHours: 14, ownerId: 1, sprintId: 22, projectId: 5, startDate: "2025-10-29", endDate: "2025-11-05" },
    { title: "Implement zero-downtime switch", type: "task", status: "done", priority: "high", estimatedHours: 8, ownerId: 8, sprintId: 22, projectId: 5, startDate: "2025-11-03", endDate: "2025-11-08" },
    { title: "Rollback automation script", type: "task", status: "done", priority: "high", estimatedHours: 6, ownerId: 6, sprintId: 22, projectId: 5, startDate: "2025-11-07", endDate: "2025-11-10" },
    // Sprint 23 - Logging
    { title: "Deploy ELK stack", type: "task", status: "done", priority: "critical", estimatedHours: 12, ownerId: 8, sprintId: 23, projectId: 5, startDate: "2025-11-12", endDate: "2025-11-18" },
    { title: "Structured logging across services", type: "task", status: "done", priority: "high", estimatedHours: 8, ownerId: 1, sprintId: 23, projectId: 5, startDate: "2025-11-16", endDate: "2025-11-21" },
    { title: "Log retention and rotation policies", type: "task", status: "done", priority: "medium", estimatedHours: 4, ownerId: 8, sprintId: 23, projectId: 5, startDate: "2025-11-21", endDate: "2025-11-24" },
    // Sprint 24 - Alerting
    { title: "PagerDuty integration", type: "task", status: "done", priority: "critical", estimatedHours: 6, ownerId: 8, sprintId: 24, projectId: 5, startDate: "2025-11-26", endDate: "2025-11-30" },
    { title: "Custom alert thresholds dashboard", type: "task", status: "done", priority: "high", estimatedHours: 10, ownerId: 1, sprintId: 24, projectId: 5, startDate: "2025-11-28", endDate: "2025-12-04" },
    { title: "Uptime monitoring for all services", type: "task", status: "done", priority: "high", estimatedHours: 5, ownerId: 6, sprintId: 24, projectId: 5, startDate: "2025-12-02", endDate: "2025-12-06" },
    { title: "Fix false positive alerts in staging", type: "bug", status: "done", priority: "medium", estimatedHours: 3, ownerId: 8, sprintId: 24, projectId: 5, startDate: "2025-12-05", endDate: "2025-12-07" },

    // === Standalone My Tasks (no project, no sprint) ===
    { title: "Review quarterly OKRs", type: "task", status: "in_progress", priority: "high", estimatedHours: 3, ownerId: 1, sprintId: null, projectId: null, startDate: "2026-03-25" },
    { title: "Update team onboarding docs", type: "task", status: "todo", priority: "medium", estimatedHours: 5, ownerId: 2, sprintId: null, projectId: null },
    { title: "Schedule Q2 planning meeting", type: "task", status: "done", priority: "high", estimatedHours: 1, ownerId: 7, sprintId: null, projectId: null, startDate: "2026-03-20", endDate: "2026-03-21" },
    { title: "Prepare tech talk on microservices", type: "task", status: "in_progress", priority: "low", estimatedHours: 8, ownerId: 4, sprintId: null, projectId: null, startDate: "2026-03-22" },
    { title: "Review security audit findings", type: "task", status: "todo", priority: "critical", estimatedHours: 6, ownerId: 1, sprintId: null, projectId: null },
    { title: "Upgrade dev environment to Node 24", type: "improvement", status: "done", priority: "medium", estimatedHours: 2, ownerId: 6, sprintId: null, projectId: null, startDate: "2026-03-18", endDate: "2026-03-19" },
    { title: "Write blog post about new API", type: "task", status: "todo", priority: "low", estimatedHours: 4, ownerId: 3, sprintId: null, projectId: null },
    { title: "Interview prep for senior dev candidate", type: "task", status: "in_progress", priority: "high", estimatedHours: 2, ownerId: 2, sprintId: null, projectId: null, startDate: "2026-03-28" },
  ];

  const tasks = await db.insert(tasksTable).values(taskData).returning();
  console.log(`  Created ${tasks.length} tasks`);

  console.log("Seeding time logs...");
  const timeLogData: any[] = [];
  const weekDates = ["2026-03-29", "2026-03-30", "2026-03-31", "2026-04-01", "2026-04-02", "2026-04-03", "2026-04-04"];
  const prevWeekDates = ["2026-03-22", "2026-03-23", "2026-03-24", "2026-03-25", "2026-03-26", "2026-03-27", "2026-03-28"];

  const userHoursPattern: Record<number, number[]> = {
    1: [0, 6, 7, 8, 7, 6, 0],
    2: [0, 5, 6, 7, 8, 5, 0],
    3: [0, 8, 7, 8, 6, 7, 0],
    4: [2, 6, 8, 7, 8, 6, 0],
    5: [0, 7, 6, 8, 7, 8, 0],
    6: [0, 8, 8, 6, 7, 5, 0],
    7: [0, 5, 7, 8, 6, 7, 0],
    8: [0, 7, 6, 7, 8, 6, 3],
  };

  for (const [userId, hours] of Object.entries(userHoursPattern)) {
    for (let d = 0; d < weekDates.length; d++) {
      if (hours[d] > 0) {
        timeLogData.push({ userId: parseInt(userId), hours: hours[d], logDate: weekDates[d], description: "Sprint work" });
      }
    }
    for (let d = 0; d < prevWeekDates.length; d++) {
      const prevHours = hours[d] > 0 ? hours[d] + Math.floor(Math.random() * 3) - 1 : 0;
      if (prevHours > 0) {
        timeLogData.push({ userId: parseInt(userId), hours: prevHours, logDate: prevWeekDates[d], description: "Sprint work" });
      }
    }
  }

  const timeLogs = await db.insert(timeLogsTable).values(timeLogData).returning();
  console.log(`  Created ${timeLogs.length} time logs`);

  console.log("Done! Demo data seeded successfully.");
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
