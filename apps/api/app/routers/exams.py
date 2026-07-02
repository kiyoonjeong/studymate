from fastapi import APIRouter, Depends, Query, status
from app.auth.middleware import get_current_user
from app.models.schemas import ExamGenerateRequest, ExamResponse
from app.services import exam_service

router = APIRouter()


@router.post("/generate", response_model=ExamResponse, status_code=status.HTTP_201_CREATED)
def generate_exam(payload: ExamGenerateRequest, user_id: str = Depends(get_current_user)):
    """
    Generate (or return cached) exam for a checklist item.
    - short_quiz: requires study material on the item.
    - daily_review: requires all completed items to have material.
    - Returns 422 if no study material exists (skip rule).
    """
    return exam_service.get_or_generate_exam(user_id, payload)


@router.get("", response_model=list[dict])
def list_exams(
    checklist_item_id: str = Query(...),
    user_id: str = Depends(get_current_user),
):
    """List exams for a checklist item."""
    return exam_service.list_exams_for_item(user_id, checklist_item_id)


@router.get("/{exam_id}", response_model=ExamResponse)
def get_exam(exam_id: str, user_id: str = Depends(get_current_user)):
    """Get exam with questions. Correct answers withheld until submission."""
    return exam_service.get_exam(user_id, exam_id, include_answers=False)
