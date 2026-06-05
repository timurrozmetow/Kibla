import {
  mysqlTable,
  int,
  varchar,
  text,
  mysqlEnum,
  timestamp,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

export const companies = mysqlTable("companies", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  color: varchar("color", { length: 9 }).notNull().default("#53a7ff"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  companyId: int("company_id"),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  currentStep: text("current_step"),
  progress: int("progress").notNull().default(0),
  status: mysqlEnum("status", ["active", "paused", "done"])
    .notNull()
    .default("active"),
  priority: mysqlEnum("priority", ["low", "medium", "high"])
    .notNull()
    .default("medium"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const questions = mysqlTable("questions", {
  id: int("id").autoincrement().primaryKey(),
  taskId: int("task_id").notNull(),
  text: text("text").notNull(),
  status: mysqlEnum("status", ["open", "resolved"]).notNull().default("open"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Связи (для типобезопасных join-ов через Drizzle relations при желании)
// ---------------------------------------------------------------------------

export const companiesRelations = relations(companies, ({ many }) => ({
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  company: one(companies, {
    fields: [tasks.companyId],
    references: [companies.id],
  }),
  questions: many(questions),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  task: one(tasks, {
    fields: [questions.taskId],
    references: [tasks.id],
  }),
}));

export type CompanyRow = typeof companies.$inferSelect;
export type TaskRow = typeof tasks.$inferSelect;
export type QuestionRow = typeof questions.$inferSelect;
export type UserRow = typeof users.$inferSelect;
