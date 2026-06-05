import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  Company,
  CreateCompanyRequest,
  CreateQuestionRequest,
  CreateTaskRequest,
  Question,
  Task,
  TaskFilters,
  TaskWithMeta,
  UpdateCompanyRequest,
  UpdateQuestionRequest,
  UpdateTaskRequest,
} from "@kibla/shared";
import { api } from "./api";

// --------------------------- Companies ---------------------------

export function useCompanies() {
  return useQuery({
    queryKey: ["companies"],
    queryFn: () => api<Company[]>("/companies"),
  });
}

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCompanyRequest) =>
      api<Company>("/companies", { method: "POST", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["companies"] }),
  });
}

export function useUpdateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateCompanyRequest }) =>
      api<Company>(`/companies/${id}`, { method: "PATCH", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["companies"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useDeleteCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/companies/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["companies"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

// ----------------------------- Tasks -----------------------------

export function useTasks(filters: TaskFilters) {
  const params = new URLSearchParams();
  if (filters.companyId) params.set("companyId", String(filters.companyId));
  if (filters.status) params.set("status", filters.status);
  const qs = params.toString();
  return useQuery({
    queryKey: ["tasks", filters],
    queryFn: () => api<TaskWithMeta[]>(`/tasks${qs ? `?${qs}` : ""}`),
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTaskRequest) =>
      api<Task>("/tasks", { method: "POST", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateTaskRequest }) =>
      api<Task>(`/tasks/${id}`, { method: "PATCH", body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useUpdateProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, progress }: { id: number; progress: number }) =>
      api<Task>(`/tasks/${id}/progress`, { method: "PATCH", body: { progress } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>(`/tasks/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

// --------------------------- Questions ---------------------------

export function useQuestions(taskId: number | null) {
  return useQuery({
    queryKey: ["questions", taskId],
    queryFn: () => api<Question[]>(`/tasks/${taskId}/questions`),
    enabled: taskId != null,
  });
}

export function useCreateQuestion(taskId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateQuestionRequest) =>
      api<Question>(`/tasks/${taskId}/questions`, { method: "POST", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["questions", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useUpdateQuestion(taskId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ qid, body }: { qid: number; body: UpdateQuestionRequest }) =>
      api<Question>(`/tasks/${taskId}/questions/${qid}`, { method: "PATCH", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["questions", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useDeleteQuestion(taskId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (qid: number) =>
      api<void>(`/tasks/${taskId}/questions/${qid}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["questions", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
