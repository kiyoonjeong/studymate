"""
Analytics Service
- Study behavior insights, growth comparison, goal progress.
- Day-over-Day, Month-over-Month, Year-over-Year comparisons.
"""
from datetime import date, timedelta
from app.database import get_service_client
from app.models.schemas import AnalyticsResponse, DailyProgress


def get_analytics(user_id: str) -> AnalyticsResponse:
    db = get_service_client()
    uid = str(user_id)

    # Plans
    plans_res = db.table("study_plans").select("id").eq("user_id", uid).execute()
    plan_count = len(plans_res.data or [])

    # Checklist items
    plan_ids = [p["id"] for p in (plans_res.data or [])]
    total_items = 0
    completed_items = 0
    if plan_ids:
        items_res = (
            db.table("checklist_items")
            .select("id, is_completed, completed_at")
            .in_("study_plan_id", plan_ids)
            .execute()
        )
        all_items = items_res.data or []
        total_items = len(all_items)
        completed_items = sum(1 for i in all_items if i["is_completed"])
    else:
        all_items = []

    completion_rate = round(completed_items / total_items * 100, 1) if total_items > 0 else 0.0

    # Exam results
    results_res = (
        db.table("exam_results")
        .select("score_percentage, correct_answers, total_questions, completed_at")
        .eq("user_id", uid)
        .execute()
    )
    results = results_res.data or []
    exam_count = len(results)
    avg_score = (
        round(sum(float(r["score_percentage"]) for r in results) / exam_count, 1)
        if exam_count > 0 else 0.0
    )

    # Day-over-Day completion rate
    today = date.today()
    yesterday = today - timedelta(days=1)
    dod = _completion_rate_for_date(all_items, results, today, yesterday)

    # Month-over-Month
    this_month_start = today.replace(day=1)
    last_month_end = this_month_start - timedelta(days=1)
    last_month_start = last_month_end.replace(day=1)
    mom = _score_comparison_for_period(results, this_month_start, today, last_month_start, last_month_end)

    # Recent 7-day activity
    recent_activity = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_items = [
            it for it in all_items
            if it["completed_at"] and it["completed_at"][:10] == str(day)
        ]
        day_results = [
            r for r in results
            if r["completed_at"] and r["completed_at"][:10] == str(day)
        ]
        day_total = len([it for it in all_items])  # total items as context
        day_score = (
            round(sum(float(r["score_percentage"]) for r in day_results) / len(day_results), 1)
            if day_results else None
        )
        recent_activity.append(DailyProgress(
            date=str(day),
            completed=len(day_items),
            total=total_items,
            completion_rate=round(len(day_items) / total_items * 100, 1) if total_items > 0 else 0.0,
            avg_score=day_score,
        ))

    return AnalyticsResponse(
        plan_count=plan_count,
        total_checklist_items=total_items,
        completed_items=completed_items,
        overall_completion_rate=completion_rate,
        exam_count=exam_count,
        avg_score=avg_score,
        day_over_day=dod,
        month_over_month=mom,
        recent_activity=recent_activity,
    )


def _completion_rate_for_date(all_items, results, current: date, previous: date) -> float | None:
    cur_completed = sum(
        1 for i in all_items
        if i["completed_at"] and i["completed_at"][:10] == str(current)
    )
    prev_completed = sum(
        1 for i in all_items
        if i["completed_at"] and i["completed_at"][:10] == str(previous)
    )
    if prev_completed == 0:
        return None
    return round((cur_completed - prev_completed) / prev_completed * 100, 1)


def _score_comparison_for_period(results, cur_start: date, cur_end: date, prev_start: date, prev_end: date) -> float | None:
    def avg_for_period(start, end):
        period = [
            r for r in results
            if r["completed_at"] and str(start) <= r["completed_at"][:10] <= str(end)
        ]
        if not period:
            return None
        return sum(float(r["score_percentage"]) for r in period) / len(period)

    cur_avg = avg_for_period(cur_start, cur_end)
    prev_avg = avg_for_period(prev_start, prev_end)
    if cur_avg is None or prev_avg is None or prev_avg == 0:
        return None
    return round((cur_avg - prev_avg) / prev_avg * 100, 1)
