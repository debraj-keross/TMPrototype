import { pgTable, serial, text, integer, real, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tasksTable } from "./tasks";
import { subtasksTable } from "./subtasks";
import { usersTable } from "./users";

export const timeLogsTable = pgTable("time_logs", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id").references(() => tasksTable.id, { onDelete: "cascade" }),
  subtaskId: integer("subtask_id").references(() => subtasksTable.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  hours: real("hours").notNull(),
  description: text("description"),
  logDate: date("log_date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTimeLogSchema = createInsertSchema(timeLogsTable).omit({ id: true, createdAt: true });
export type InsertTimeLog = z.infer<typeof insertTimeLogSchema>;
export type TimeLog = typeof timeLogsTable.$inferSelect;
