import type { Company, Question, Task, User } from "@kibla/shared";
import type {
  CompanyRow,
  QuestionRow,
  TaskRow,
  UserRow,
} from "../db/schema.js";

const iso = (d: Date | null | undefined): string | null =>
  d ? new Date(d).toISOString() : null;

export const toCompany = (r: CompanyRow): Company => ({
  id: r.id,
  name: r.name,
  color: r.color,
  createdAt: iso(r.createdAt)!,
});

export const toTask = (r: TaskRow): Task => ({
  id: r.id,
  companyId: r.companyId,
  title: r.title,
  description: r.description,
  currentStep: r.currentStep,
  progress: r.progress,
  status: r.status,
  priority: r.priority,
  createdAt: iso(r.createdAt)!,
  updatedAt: iso(r.updatedAt)!,
});

export const toQuestion = (r: QuestionRow): Question => ({
  id: r.id,
  taskId: r.taskId,
  text: r.text,
  status: r.status,
  createdAt: iso(r.createdAt)!,
  resolvedAt: iso(r.resolvedAt),
});

export const toUser = (r: UserRow): User => ({
  id: r.id,
  email: r.email,
  createdAt: iso(r.createdAt)!,
});
