from fastapi import APIRouter, Depends, status
from app.auth.middleware import get_current_user
from app.models.schemas import (
    StudyPlanCreate,
    StudyPlanUpdate,
    StudyPlanResponse,
    StudyPlanListResponse,
    PlanKeywordCreate,
    PlanKeywordResponse,
    PlanMetricCreate,
    PlanMetricUpdate,
    PlanMetricResponse,
)
from app.services import study_plan_service

router = APIRouter()


# ============================================================
# STUDY PLANS
# ============================================================

@router.post("", response_model=StudyPlanResponse, status_code=status.HTTP_201_CREATED)
def create_plan(payload: StudyPlanCreate, user_id: str = Depends(get_current_user)):
    return study_plan_service.create_study_plan(user_id, payload)


@router.get("", response_model=list[StudyPlanListResponse])
def list_plans(user_id: str = Depends(get_current_user)):
    return study_plan_service.list_study_plans(user_id)


@router.get("/{plan_id}", response_model=StudyPlanResponse)
def get_plan(plan_id: str, user_id: str = Depends(get_current_user)):
    return study_plan_service.get_study_plan(user_id, plan_id)


@router.patch("/{plan_id}", response_model=StudyPlanResponse)
def update_plan(plan_id: str, payload: StudyPlanUpdate, user_id: str = Depends(get_current_user)):
    return study_plan_service.update_study_plan(user_id, plan_id, payload)


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(plan_id: str, user_id: str = Depends(get_current_user)):
    study_plan_service.delete_study_plan(user_id, plan_id)


# ============================================================
# KEYWORDS
# ============================================================

@router.post("/{plan_id}/keywords", response_model=PlanKeywordResponse, status_code=status.HTTP_201_CREATED)
def add_keyword(plan_id: str, payload: PlanKeywordCreate, user_id: str = Depends(get_current_user)):
    return study_plan_service.add_keyword(user_id, plan_id, payload)


@router.get("/{plan_id}/keywords", response_model=list[PlanKeywordResponse])
def list_keywords(plan_id: str, user_id: str = Depends(get_current_user)):
    return study_plan_service.list_keywords(user_id, plan_id)


@router.delete("/{plan_id}/keywords/{keyword_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_keyword(plan_id: str, keyword_id: str, user_id: str = Depends(get_current_user)):
    study_plan_service.delete_keyword(user_id, plan_id, keyword_id)


# ============================================================
# METRICS
# ============================================================

@router.post("/{plan_id}/metrics", response_model=PlanMetricResponse, status_code=status.HTTP_201_CREATED)
def add_metric(plan_id: str, payload: PlanMetricCreate, user_id: str = Depends(get_current_user)):
    return study_plan_service.add_metric(user_id, plan_id, payload)


@router.get("/{plan_id}/metrics", response_model=list[PlanMetricResponse])
def list_metrics(plan_id: str, user_id: str = Depends(get_current_user)):
    return study_plan_service.list_metrics(user_id, plan_id)


@router.patch("/{plan_id}/metrics/{metric_id}", response_model=PlanMetricResponse)
def update_metric(plan_id: str, metric_id: str, payload: PlanMetricUpdate, user_id: str = Depends(get_current_user)):
    return study_plan_service.update_metric(user_id, plan_id, metric_id, payload)


@router.delete("/{plan_id}/metrics/{metric_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_metric(plan_id: str, metric_id: str, user_id: str = Depends(get_current_user)):
    study_plan_service.delete_metric(user_id, plan_id, metric_id)
