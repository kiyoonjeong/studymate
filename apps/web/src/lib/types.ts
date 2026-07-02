// ============================================================
// SHARED TYPES — mirrors backend Pydantic schemas
// ============================================================

export type Difficulty = "easy" | "medium" | "hard";
export type Level = "beginner" | "intermediate" | "advanced";
export type ExamType = "short_quiz" | "daily_review";
export type MetricType = "numeric" | "text" | "boolean";
export type QuestionType = "mcq" | "short" | "essay" | "application";

// ============================================================
// USER
// ============================================================
export interface User {
  id: string;
  email: string;
  learning_goal: string | null;
  level: Level;
  created_at: string;
  updated_at: string;
}

export interface UserUpdate {
  learning_goal?: string;
  level?: Level;
}

export interface UserStats {
  plan_count: number;
  exam_count: number;
  avg_score: number;
  schedule_items_completed: number;
  schedule_items_total: number;
}

// ============================================================
// STUDY PLAN
// ============================================================
export interface StudyPlanCreate {
  title: string;
  subject: string;
  goal?: string;
  difficulty: Difficulty;
}

export interface StudyPlanUpdate {
  title?: string;
  subject?: string;
  goal?: string;
  difficulty?: Difficulty;
}

export interface StudyPlan {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  goal: string | null;
  difficulty: Difficulty;
  created_at: string;
  updated_at: string;
}

export interface StudyPlanListItem {
  id: string;
  title: string;
  subject: string;
  difficulty: Difficulty;
  created_at: string;
  checklist_count: number;
  completed_count: number;
  keywords: string[];
}

// ============================================================
// CHECKLIST ITEMS
// ============================================================
export interface ChecklistItemCreate {
  title: string;
  description?: string;
  order_index?: number;
}

export interface ChecklistItemUpdate {
  title?: string;
  description?: string;
  order_index?: number;
}

export interface ChecklistItem {
  id: string;
  study_plan_id: string;
  title: string;
  description: string | null;
  order_index: number;
  is_completed: boolean;
  completed_at: string | null;
  has_material: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================================
// STUDY MATERIALS
// ============================================================
export interface StudyMaterialCreate {
  content: string;
  source_type?: "text" | "file";
  file_name?: string;
}

export interface StudyMaterial {
  id: string;
  user_id: string;
  checklist_item_id: string;
  content: string;
  source_type: "text" | "file";
  file_name: string | null;
  created_at: string;
}

// ============================================================
// PLAN KEYWORDS
// ============================================================
export interface PlanKeyword {
  id: string;
  study_plan_id: string;
  keyword: string;
  created_at: string;
}

// ============================================================
// PLAN METRICS
// ============================================================
export interface PlanMetricCreate {
  metric_name: string;
  metric_type: MetricType;
  target_value?: string;
  current_value?: string;
  unit?: string;
}

export interface PlanMetric {
  id: string;
  study_plan_id: string;
  metric_name: string;
  metric_type: MetricType;
  target_value: string | null;
  current_value: string | null;
  unit: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================
// EXAM
// ============================================================
export interface ExamGenerateRequest {
  checklist_item_id: string;
  exam_type: ExamType;
  difficulty: Difficulty;
}

export interface QuestionChoice {
  id: string;
  choice_text: string;
  is_correct: boolean;
  misconception_tag: string | null;
  choice_order: number;
}

export interface Question {
  id: string;
  exam_id: string;
  type: QuestionType;
  question_text: string;
  difficulty_level: Difficulty;
  order_index: number;
  choices: QuestionChoice[];
  correct_answer: string | null;
  explanation: string | null;
}

export interface Exam {
  id: string;
  user_id: string;
  checklist_item_id: string | null;
  exam_type: ExamType;
  difficulty: Difficulty;
  ai_model: string;
  prompt_version: string;
  total_questions: number | null;
  created_at: string;
  questions: Question[];
}

// ============================================================
// ANSWERS & RESULTS
// ============================================================
export interface AnswerSubmit {
  question_id: string;
  selected_answer?: string;
  selected_choice_id?: string;
  time_taken_seconds?: number;
}

export interface ExamSubmitRequest {
  answers: AnswerSubmit[];
}

export interface AnswerResult {
  question_id: string;
  selected_answer: string | null;
  selected_choice_id: string | null;
  is_correct: boolean;
  correct_answer: string;
  explanation: string;
  time_taken_seconds: number | null;
}

export interface ExamResult {
  exam_id: string;
  total_questions: number;
  correct_answers: number;
  score_percentage: number;
  time_taken_seconds: number | null;
  answers: AnswerResult[];
  completed_at: string;
}

// ============================================================
// FEEDBACK
// ============================================================
export interface QuestionFeedbackCreate {
  difficulty_rating: number;
  clarity_rating: number;
  comment?: string;
}

// ============================================================
// ANALYTICS
// ============================================================
export interface DailyProgress {
  date: string;
  completed: number;
  total: number;
  completion_rate: number;
  avg_score: number | null;
}

export interface Analytics {
  plan_count: number;
  total_checklist_items: number;
  completed_items: number;
  overall_completion_rate: number;
  exam_count: number;
  avg_score: number;
  day_over_day: number | null;
  month_over_month: number | null;
  recent_activity: DailyProgress[];
}
