"""
Checklist Service
- CRUD for checklist items inside a Study Plan.
- Users manage their own daily learning units manually.
"""
from fastapi import HTTPException, status
from app.database import get_service_client
from app.models.schemas import (
    ChecklistItemCreate,
    ChecklistItemUpdate,
    ChecklistItemResponse,
)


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


def _has_material(db, item_id: str) -> bool:
    res = (
        db.table("study_materials")
        .select("id")
        .eq("checklist_item_id", item_id)
        .limit(1)
        .execute()
    )
    return bool(res.data)


def create_item(user_id: str, plan_id: str, payload: ChecklistItemCreate) -> ChecklistItemResponse:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = db.table("checklist_items").insert({
        "study_plan_id": plan_id,
        "title": payload.title,
        "description": payload.description,
        "order_index": payload.order_index,
    }).execute()
    item = res.data[0]
    return ChecklistItemResponse(**item, has_material=False)


def list_items(user_id: str, plan_id: str) -> list[ChecklistItemResponse]:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = (
        db.table("checklist_items")
        .select("*")
        .eq("study_plan_id", plan_id)
        .order("order_index")
        .execute()
    )
    items = res.data or []

    # Batch check which items have materials
    item_ids = [i["id"] for i in items]
    items_with_material = set()
    if item_ids:
        mat_res = (
            db.table("study_materials")
            .select("checklist_item_id")
            .in_("checklist_item_id", item_ids)
            .execute()
        )
        items_with_material = {m["checklist_item_id"] for m in (mat_res.data or [])}

    return [
        ChecklistItemResponse(**i, has_material=i["id"] in items_with_material)
        for i in items
    ]


def update_item(user_id: str, plan_id: str, item_id: str, payload: ChecklistItemUpdate) -> ChecklistItemResponse:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    update_data = payload.model_dump(exclude_none=True)
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = (
        db.table("checklist_items")
        .update(update_data)
        .eq("id", item_id)
        .eq("study_plan_id", plan_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    item = res.data[0]
    return ChecklistItemResponse(**item, has_material=_has_material(db, item_id))


def complete_item(user_id: str, plan_id: str, item_id: str) -> ChecklistItemResponse:
    from datetime import datetime, timezone
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = (
        db.table("checklist_items")
        .update({"is_completed": True, "completed_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", item_id)
        .eq("study_plan_id", plan_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Checklist item not found")
    item = res.data[0]
    return ChecklistItemResponse(**item, has_material=_has_material(db, item_id))


def delete_item(user_id: str, plan_id: str, item_id: str) -> None:
    db = get_service_client()
    _verify_plan_ownership(db, user_id, plan_id)
    res = (
        db.table("checklist_items")
        .delete()
        .eq("id", item_id)
        .eq("study_plan_id", plan_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Checklist item not found")
