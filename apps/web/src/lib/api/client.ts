/**
 * API Client — wraps all FastAPI backend calls.
 * Always passes Supabase JWT as Bearer token.
 * Backend owns all AI logic — never call Claude from this file.
 */
import { createClient } from "@/lib/supabase/client";
import type {
  User,
  UserUpdate,
  StudyPlanCreate,
  StudyPlanUpdate,
  StudyPlan,
  StudyPlanListItem,
  ChecklistItem,
  ChecklistItemCreate,
  ChecklistItemUpdate,
  StudyMaterial,
  StudyMaterialCreate,
  PlanKeyword,
  PlanMetric,
  PlanMetricCreate,
  ExamGenerateRequest,
  Exam,
  ExamSubmitRequest,
  ExamResult,
  QuestionFeedbackCreate,
  Analytics,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function getAuthHeaders(): Promise<HeadersInit> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Not authenticated");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.access_token}`,
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers ?? {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "API request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ============================================================
// USERS
// ============================================================
export const usersApi = {
  getMe: () => request<User>("/api/v1/users/me"),
  updateMe: (data: UserUpdate) =>
    request<User>("/api/v1/users/me", { method: "PUT", body: JSON.stringify(data) }),
};

// ============================================================
// STUDY PLANS
// ============================================================
export const studyPlansApi = {
  create: (data: StudyPlanCreate) =>
    request<StudyPlan>("/api/v1/study-plans", { method: "POST", body: JSON.stringify(data) }),
  list: () => request<StudyPlanListItem[]>("/api/v1/study-plans"),
  get: (id: string) => request<StudyPlan>(`/api/v1/study-plans/${id}`),
  update: (id: string, data: StudyPlanUpdate) =>
    request<StudyPlan>(`/api/v1/study-plans/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    request<void>(`/api/v1/study-plans/${id}`, { method: "DELETE" }),
};

// ============================================================
// KEYWORDS
// ============================================================
export const keywordsApi = {
  list: (planId: string) =>
    request<PlanKeyword[]>(`/api/v1/study-plans/${planId}/keywords`),
  add: (planId: string, keyword: string) =>
    request<PlanKeyword>(`/api/v1/study-plans/${planId}/keywords`, {
      method: "POST",
      body: JSON.stringify({ keyword }),
    }),
  delete: (planId: string, keywordId: string) =>
    request<void>(`/api/v1/study-plans/${planId}/keywords/${keywordId}`, { method: "DELETE" }),
};

// ============================================================
// METRICS
// ============================================================
export const metricsApi = {
  list: (planId: string) =>
    request<PlanMetric[]>(`/api/v1/study-plans/${planId}/metrics`),
  add: (planId: string, data: PlanMetricCreate) =>
    request<PlanMetric>(`/api/v1/study-plans/${planId}/metrics`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (planId: string, metricId: string, data: Partial<PlanMetricCreate>) =>
    request<PlanMetric>(`/api/v1/study-plans/${planId}/metrics/${metricId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  delete: (planId: string, metricId: string) =>
    request<void>(`/api/v1/study-plans/${planId}/metrics/${metricId}`, { method: "DELETE" }),
};

// ============================================================
// CHECKLIST
// ============================================================
export const checklistApi = {
  list: (planId: string) =>
    request<ChecklistItem[]>(`/api/v1/study-plans/${planId}/checklist`),
  create: (planId: string, data: ChecklistItemCreate) =>
    request<ChecklistItem>(`/api/v1/study-plans/${planId}/checklist`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (planId: string, itemId: string, data: ChecklistItemUpdate) =>
    request<ChecklistItem>(`/api/v1/study-plans/${planId}/checklist/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  complete: (planId: string, itemId: string) =>
    request<ChecklistItem>(`/api/v1/study-plans/${planId}/checklist/${itemId}/complete`, {
      method: "POST",
    }),
  delete: (planId: string, itemId: string) =>
    request<void>(`/api/v1/study-plans/${planId}/checklist/${itemId}`, { method: "DELETE" }),
};

// ============================================================
// MATERIALS
// ============================================================
export const materialsApi = {
  list: (itemId: string) =>
    request<StudyMaterial[]>(`/api/v1/checklist/${itemId}/materials`),
  add: (itemId: string, data: StudyMaterialCreate) =>
    request<StudyMaterial>(`/api/v1/checklist/${itemId}/materials`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  delete: (itemId: string, materialId: string) =>
    request<void>(`/api/v1/checklist/${itemId}/materials/${materialId}`, { method: "DELETE" }),
};

// ============================================================
// EXAMS
// ============================================================
export const examsApi = {
  generate: (data: ExamGenerateRequest) =>
    request<Exam>("/api/v1/exams/generate", { method: "POST", body: JSON.stringify(data) }),
  listForItem: (checklistItemId: string) =>
    request<{ id: string; exam_type: string; difficulty: string; created_at: string; total_questions: number }[]>(
      `/api/v1/exams?checklist_item_id=${checklistItemId}`
    ),
  get: (examId: string) => request<Exam>(`/api/v1/exams/${examId}`),
};

// ============================================================
// ANSWERS & RESULTS
// ============================================================
export const answersApi = {
  submit: (examId: string, data: ExamSubmitRequest) =>
    request<ExamResult>(`/api/v1/answers/exams/${examId}/submit`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getResults: (examId: string) =>
    request<ExamResult>(`/api/v1/answers/exams/${examId}/results`),
  submitFeedback: (questionId: string, data: QuestionFeedbackCreate) =>
    request(`/api/v1/answers/questions/${questionId}/feedback`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

// ============================================================
// ANALYTICS
// ============================================================
export const analyticsApi = {
  get: () => request<Analytics>("/api/v1/analytics"),
};
