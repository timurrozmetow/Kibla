/**
 * Общие типы для api и web.
 * Здесь нет рантайм-зависимостей — только типы и небольшие константы,
 * чтобы пакет можно было импортировать и в браузере, и в Node.
 */

// ---------------------------------------------------------------------------
// Перечисления
// ---------------------------------------------------------------------------

export const TASK_STATUSES = ["active", "paused", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const QUESTION_STATUSES = ["open", "resolved"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

// ---------------------------------------------------------------------------
// Модели
// ---------------------------------------------------------------------------

export interface Company {
  id: number;
  name: string;
  /** hex-цвет, например #53a7ff */
  color: string;
  createdAt: string;
}

export interface Task {
  id: number;
  companyId: number | null;
  title: string;
  description: string | null;
  /** текущий этап/процесс */
  currentStep: string | null;
  /** 0–100 */
  progress: number;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: number;
  taskId: number;
  text: string;
  status: QuestionStatus;
  createdAt: string;
  resolvedAt: string | null;
}

/** Задача вместе с подсчитанным количеством открытых вопросов и компанией. */
export interface TaskWithMeta extends Task {
  openQuestions: number;
  company: Company | null;
}

export interface User {
  id: number;
  email: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// DTO запросов
// ---------------------------------------------------------------------------

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface CreateCompanyRequest {
  name: string;
  color: string;
}

export type UpdateCompanyRequest = Partial<CreateCompanyRequest>;

export interface CreateTaskRequest {
  title: string;
  description?: string | null;
  companyId?: number | null;
  currentStep?: string | null;
  progress?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export type UpdateTaskRequest = Partial<CreateTaskRequest>;

export interface UpdateProgressRequest {
  progress: number;
}

export interface TaskFilters {
  companyId?: number;
  status?: TaskStatus;
}

export interface CreateQuestionRequest {
  text: string;
}

export interface UpdateQuestionRequest {
  text?: string;
  status?: QuestionStatus;
}

// ---------------------------------------------------------------------------
// Виджеты
// ---------------------------------------------------------------------------

export interface WidgetTask {
  id: number;
  title: string;
  progress: number;
  openQuestions: number;
  currentStep: string | null;
  companyColor: string | null;
}

export interface WidgetTotals {
  totalActive: number;
  avgProgress: number;
  totalOpenQuestions: number;
}

export interface WidgetSummary {
  tasks: WidgetTask[];
  totals: WidgetTotals;
  /** ISO-время генерации ответа */
  generatedAt: string;
}
