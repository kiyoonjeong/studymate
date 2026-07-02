"""
Study Plan Service
- Plans are data containers only. No AI generation.
- CRUD operations for study plans, keywords, and metrics.
"""
from fastapi import HTTPException, status
from app.database import get_service_client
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


# ============================================================
# STUDY PLANS
# ============================================================

def create_study_plan(user_id: str, payload: StudyPlanCreate) -> StudyPlanResponse:
    db = get_service_client()
    row = {
        "user_id": str(user_id),
        "title": payload.title,
        "subject": payload.subject,
        "goal": payload.goal,
        "difficulty": payload.difficulty.value,
    }
    res = db.table("study_plans").insert(row).execute()
    return StudyPlanResponse(**res.data[0])


def list_study_plans(user_id: str) -> list[StudyPlanListResponse]:
    db = get_service_client()
    plans_res = (
        db.table("study_plans")
        .select("id, title, subject, difficulty, created_at")
        .eq("user_id", str(user_id))
        .order("created_at", desc=True)
        .execute()
    )
    results = []
    for plan in (plans_res.data or []):
        checklist_res = (
            db.table("checklist_items")
            .select("id, is_completed")
            .eq("study_plan_id", plan["id"])
            .execute()
        )
        items = checklist_res.data or []

        keywords_res = (
            db.table("plan_keywords")
            .select("keyword")
            .eq("study_plan_id", plan["id"])
            .execute()
        )
        keywords = [k["keyword"] for k in (keywords_res.data or [])]

        results.append(StudyPlanListResponse(
            **plan,
            checklist_count=len(items),
            completed_count=sum(1 for i in items if i["is_completed"]),
            keywords=keywords,
        ))
    return results


def get_study_plan(user_id: str, plan_id: str) -> StudyPlanResponse:
    db = get_service_client()
    res = (
        db.table("study_plans")
        .select("*")
        .eq("id", plan_id)
        .eq("user_id", str(user_id))
        .single()
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study plan not found")
    return StudyPlanResponse(**res.data)


def update_study_plan(user_id: str, plan_id: str, payload: StudyPlanUpdate) -> StudyPlanResponse:
    db = get_service_client()
    update_data = payload.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "difficulty" in update_data:
        update_data["difficulty"] = update_data["difficulty"].value
    res = (
        db.table("study_plans")
        .update(update_data)
        .eq("id", plan_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study plan not found")
    return StudyPlanResponse(**res.data[0])


def delete_study_plan(user_id: str, plan_id: str) -> None:
    db = get_service_client()
    res = (
        db.table("study_plans")
        .delete()
        .eq("id", plan_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study plan not found")


# ============================================================
# KEYWORDS
# ============================================================

def _verify_plan_ownership(db, user_id: str, plan_id: str):
    res = (
        db.table("study_plans")
        .select("id")
        .eq("id", plan_id)
        .eq("user_id", str(user_id))
        .single()
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=403, detail="Access denied")


def add_keyword(user_id: str, plan_id: str, payload: PlanKeywordCreate) -> PlanKeywordResponse:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = db.table("plan_keywords").insert({
        "study_plan_id": plan_id,
        "user_id": str(user_id),
        "keyword": payload.keyword.strip().lower(),
    }).execute()
    return PlanKeywordResponse(**res.data[0])


def list_keywords(user_id: str, plan_id: str) -> list[PlanKeywordResponse]:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = (
        db.table("plan_keywords")
        .select("*")
        .eq("study_plan_id", plan_id)
        .order("created_at")
        .execute()
    )
    return [PlanKeywordResponse(**k) for k in (res.data or [])]


def delete_keyword(user_id: str, plan_id: str, keyword_id: str) -> None:
    db = get_service_client()
    res = (
        db.table("plan_keywords")
        .delete()
        .eq("id", keyword_id)
        .eq("study_plan_id", plan_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Keyword not found")


# ============================================================
# METRICS
# ============================================================

def add_metric(user_id: str, plan_id: str, payload: PlanMetricCreate) -> PlanMetricResponse:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = db.table("plan_metrics").insert({
        "study_plan_id": plan_id,
        "user_id": str(user_id),
        "metric_name": payload.metric_name,
        "metric_type": payload.metric_type.value,
        "target_value": payload.target_value,
        "current_value": payload.current_value,
        "unit": payload.unit,
    }).execute()
    return PlanMetricResponse(**res.data[0])


def list_metrics(user_id: str, plan_id: str) -> list[PlanMetricResponse]:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = (
        db.table("plan_metrics")
        .select("*")
        .eq("study_plan_id", plan_id)
        .order("created_at")
        .execute()
    )
    return [PlanMetricResponse(**m) for m in (res.data or [])]


def update_metric(user_id: str, plan_id: str, metric_id: str, payload: PlanMetricUpdate) -> PlanMetricResponse:
    db = get_service_client()
    update_data = payload.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = (
        db.table("plan_metrics")
        .update(update_data)
        .eq("id", metric_id)
        .eq("study_plan_id", plan_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Metric not found")
    return PlanMetricResponse(**res.data[0])


def delete_metric(user_id: str, plan_id: str, metric_id: str) -> None:
    db = get_service_client()
    res = (
        db.table("plan_metrics")
        .delete()
        .eq("id", metric_id)
        .eq("study_plan_id", plan_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Metric not found")
