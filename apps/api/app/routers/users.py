from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.middleware import get_current_user
from app.database import get_service_client
from app.models.schemas import UserResponse, UserUpdate

router = APIRouter()


@router.get("/me", response_model=UserResponse)
def get_me(user_id: str = Depends(get_current_user)):
    """Get current user profile."""
    db = get_service_client()
    res = db.table("users").select("*").eq("id", str(user_id)).single().execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="User profile not found")
    return UserResponse(**res.data)


@router.put("/me", response_model=UserResponse)
def update_me(
    payload: UserUpdate,
    user_id: str = Depends(get_current_user),
):
    """Update learning goal and level."""
    db = get_service_client()
    update_data = payload.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "level" in update_data:
        update_data["level"] = update_data["level"].value
    res = db.table("users").update(update_data).eq("id", str(user_id)).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(**res.data[0])


@router.get("/me/stats")
def get_stats(user_id: str = Depends(get_current_user)):
    """Get user learning statistics for dashboard."""
    db = get_service_client()

    plans_res = db.table("study_plans").select("id").eq("user_id", str(user_id)).execute()
    plan_count = len(plans_res.data or [])

    results_res = (
        db.table("exam_results")
        .select("score_percentage, correct_answers, total_questions")
        .eq("user_id", str(user_id))
        .execute()
    )
    results = results_res.data or []
    exam_count = len(results)
    avg_score = (
        round(sum(float(r["score_percentage"]) for r in results) / exam_count, 1)
        if exam_count > 0 else 0.0
    )

    schedule_res = (
        db.table("study_schedule")
        .select("id, status, study_plan_id")
        .execute()
    )
    all_items = schedule_res.data or []
    completed = sum(1 for s in all_items if s["status"] == "completed")

    return {
        "plan_count": plan_count,
        "exam_count": exam_count,
        "avg_score": avg_score,
        "schedule_items_completed": completed,
        "schedule_items_total": len(all_items),
    }
