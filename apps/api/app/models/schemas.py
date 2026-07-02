"""
Pydantic schemas for request/response validation.
Naming: <Resource>Create (input), <Resource>Response (output), <Resource>Update (partial update)
"""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, UUID4, Field
from enum import Enum


# ============================================================
# ENUMS
# ============================================================
class Difficulty(str, Enum):
    easy   = "easy"
    medium = "medium"
    hard   = "hard"

class Level(str, Enum):
    beginner     = "beginner"
    intermediate = "intermediate"
    advanced     = "advanced"

class QuestionType(str, Enum):
    mcq         = "mcq"
    short       = "short"
    essay       = "essay"
    application = "application"

class ExamType(str, Enum):
    short_quiz   = "short_quiz"
    daily_review = "daily_review"

class MetricType(str, Enum):
    numeric = "numeric"
    text    = "text"
    boolean = "boolean"


# ============================================================
# USER
# ============================================================
class UserUpdate(BaseModel):
    learning_goal: Optional[str] = None
    level: Optional[Level] = None

class UserResponse(BaseModel):
    id: UUID4
    email: str
    learning_goal: Optional[str]
    level: Level
    created_at: datetime
    updated_at: datetime


# ============================================================
# STUDY PLAN
# ============================================================
class StudyPlanCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    subject: str = Field(..., min_length=2, max_length=200)
    goal: Optional[str] = Field(None, max_length=500)
    difficulty: Difficulty = Difficulty.medium

class StudyPlanUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=200)
    subject: Optional[str] = Field(None, min_length=2, max_length=200)
    goal: Optional[str] = Field(None, max_length=500)
    difficulty: Optional[Difficulty] = None

class StudyPlanResponse(BaseModel):
    id: UUID4
    user_id: UUID4
    title: str
    subject: str
    goal: Optional[str]
    difficulty: Difficulty
    created_at: datetime
    updated_at: datetime

class StudyPlanListResponse(BaseModel):
    id: UUID4
    title: str
    subject: str
    difficulty: Difficulty
    created_at: datetime
    checklist_count: int = 0
    completed_count: int = 0
    keywords: list[str] = []


# ============================================================
# CHECKLIST ITEMS
# ============================================================
class ChecklistItemCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = None
    order_index: int = 0

class ChecklistItemUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=300)
    description: Optional[str] = None
    order_index: Optional[int] = None

class ChecklistItemResponse(BaseModel):
    id: UUID4
    study_plan_id: UUID4
    title: str
    description: Optional[str]
    order_index: int
    is_completed: bool
    completed_at: Optional[datetime]
    has_material: bool = False
    created_at: datetime
    updated_at: datetime


# ============================================================
# STUDY MATERIALS
# ============================================================
class StudyMaterialCreate(BaseModel):
    content: str = Field(..., min_length=10)
    source_type: str = "text"
    file_name: Optional[str] = None

class StudyMaterialResponse(BaseModel):
    id: UUID4
    user_id: UUID4
    checklist_item_id: UUID4
    content: str
    source_type: str
    file_name: Optional[str]
    created_at: datetime


# ============================================================
# PLAN KEYWORDS
# ============================================================
class PlanKeywordCreate(BaseModel):
    keyword: str = Field(..., min_length=1, max_length=50)

class PlanKeywordResponse(BaseModel):
    id: UUID4
    study_plan_id: UUID4
    keyword: str
    created_at: datetime


# ============================================================
# PLAN METRICS
# ============================================================
class PlanMetricCreate(BaseModel):
    metric_name: str = Field(..., min_length=1, max_length=100)
    metric_type: MetricType = MetricType.numeric
    target_value: Optional[str] = None
    current_value: Optional[str] = None
    unit: Optional[str] = None

class PlanMetricUpdate(BaseModel):
    current_value: Optional[str] = None
    target_value: Optional[str] = None
    unit: Optional[str] = None

class PlanMetricResponse(BaseModel):
    id: UUID4
    study_plan_id: UUID4
    metric_name: str
    metric_type: MetricType
    target_value: Optional[str]
    current_value: Optional[str]
    unit: Optional[str]
    created_at: datetime
    updated_at: datetime


# ============================================================
# STUDY SESSION
# ============================================================
class StudySessionCreate(BaseModel):
    checklist_item_id: UUID4
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None

class StudySessionResponse(BaseModel):
    id: UUID4
    user_id: UUID4
    checklist_item_id: UUID4
    duration_minutes: Optional[int]
    notes: Optional[str]
    studied_at: datetime


# ============================================================
# EXAM GENERATION
# short_quiz: generated from a single checklist item's material
# daily_review: generated from all completed items' materials today
# ============================================================
class ExamGenerateRequest(BaseModel):
    checklist_item_id: UUID4
    exam_type: ExamType = ExamType.short_quiz
    difficulty: Difficulty = Difficulty.medium


# ============================================================
# QUESTION CHOICE
# ============================================================
class QuestionChoiceResponse(BaseModel):
    id: UUID4
    choice_text: str
    is_correct: bool
    misconception_tag: Optional[str]
    choice_order: int


# ============================================================
# QUESTION
# ============================================================
class QuestionResponse(BaseModel):
    id: UUID4
    exam_id: UUID4
    type: QuestionType
    question_text: str
    difficulty_level: Difficulty
    order_index: int
    choices: list[QuestionChoiceResponse] = []
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None


# ============================================================
# EXAM
# ============================================================
class ExamResponse(BaseModel):
    id: UUID4
    user_id: UUID4
    checklist_item_id: Optional[UUID4]
    exam_type: ExamType
    difficulty: Difficulty
    ai_model: str
    prompt_version: str
    total_questions: Optional[int]
    created_at: datetime
    questions: list[QuestionResponse] = []


# ============================================================
# ANSWER SUBMISSION
# ============================================================
class AnswerSubmit(BaseModel):
    question_id: UUID4
    selected_answer: Optional[str] = None
    selected_choice_id: Optional[UUID4] = None
    time_taken_seconds: Optional[int] = None

class ExamSubmitRequest(BaseModel):
    answers: list[AnswerSubmit]

class AnswerResultResponse(BaseModel):
    question_id: UUID4
    selected_answer: Optional[str]
    selected_choice_id: Optional[UUID4]
    is_correct: bool
    correct_answer: str
    explanation: str
    time_taken_seconds: Optional[int]


# ============================================================
# EXAM RESULTS
# ============================================================
class ExamResultResponse(BaseModel):
    exam_id: UUID4
    total_questions: int
    correct_answers: int
    score_percentage: float
    time_taken_seconds: Optional[int]
    answers: list[AnswerResultResponse]
    completed_at: datetime


# ============================================================
# FEEDBACK
# ============================================================
class QuestionFeedbackCreate(BaseModel):
    difficulty_rating: int = Field(..., ge=1, le=5)
    clarity_rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None

class QuestionFeedbackResponse(BaseModel):
    id: UUID4
    user_id: UUID4
    question_id: UUID4
    difficulty_rating: int
    clarity_rating: int
    comment: Optional[str]
    created_at: datetime


# ============================================================
# ANALYTICS
# ============================================================
class DailyProgress(BaseModel):
    date: str
    completed: int
    total: int
    completion_rate: float
    avg_score: Optional[float]

class AnalyticsResponse(BaseModel):
    plan_count: int
    total_checklist_items: int
    completed_items: int
    overall_completion_rate: float
    exam_count: int
    avg_score: float
    day_over_day: Optional[float]
    month_over_month: Optional[float]
    recent_activity: list[DailyProgress] = []
