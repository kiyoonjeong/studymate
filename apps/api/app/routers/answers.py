from fastapi import APIRouter, Depends, status
from app.auth.middleware import get_current_user
from app.models.schemas import (
    ExamSubmitRequest,
    ExamResultResponse,
    QuestionFeedbackCreate,
    QuestionFeedbackResponse,
)
from app.services import answer_service

router = APIRouter()


@router.post("/exams/{exam_id}/submit", response_model=ExamResultResponse, status_code=status.HTTP_201_CREATED)
def submit_answers(
    exam_id: str,
    payload: ExamSubmitRequest,
    user_id: str = Depends(get_current_user),
):
    """Submit all exam answers at once. Returns full graded results."""
    return answer_service.submit_exam_answers(user_id, exam_id, payload)


@router.get("/exams/{exam_id}/results", response_model=ExamResultResponse)
def get_results(exam_id: str, user_id: str = Depends(get_current_user)):
    """Retrieve previously submitted exam results."""
    return answer_service.get_exam_results(user_id, exam_id)


@router.post(
    "/questions/{question_id}/feedback",
    response_model=QuestionFeedbackResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_feedback(
    question_id: str,
    payload: QuestionFeedbackCreate,
    user_id: str = Depends(get_current_user),
):
    """Submit difficulty + clarity feedback for a question (Phase 2 adaptive engine)."""
    return answer_service.submit_question_feedback(user_id, question_id, payload)
