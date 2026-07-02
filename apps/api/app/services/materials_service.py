"""
Study Materials Service
- Upload is OPTIONAL. System must never force uploads.
- Material is the basis for exam generation.
"""
from fastapi import HTTPException
from app.database import get_service_client
from app.models.schemas import StudyMaterialCreate, StudyMaterialResponse


def _verify_item_ownership(db, user_id: str, item_id: str):
    res = (
        db.table("checklist_items")
        .select("id, study_plans!inner(user_id)")
        .eq("id", item_id)
        .single()
        .execute()
    )
    if not res.data or res.data["study_plans"]["user_id"] != str(user_id):
        raise HTTPException(status_code=403, detail="Access denied")


def add_material(user_id: str, item_id: str, payload: StudyMaterialCreate) -> StudyMaterialResponse:
    db = get_service_client()
    _verify_item_ownership(db, user_id, item_id)
    res = db.table("study_materials").insert({
        "user_id": str(user_id),
        "checklist_item_id": item_id,
        "content": payload.content,
        "source_type": payload.source_type,
        "file_name": payload.file_name,
    }).execute()
    return StudyMaterialResponse(**res.data[0])


def list_materials(user_id: str, item_id: str) -> list[StudyMaterialResponse]:
    db = get_service_client()
    _verify_item_ownership(db, user_id, item_id)
    res = (
        db.table("study_materials")
        .select("*")
        .eq("checklist_item_id", item_id)
        .order("created_at")
        .execute()
    )
    return [StudyMaterialResponse(**m) for m in (res.data or [])]


def delete_material(user_id: str, item_id: str, material_id: str) -> None:
    db = get_service_client()
    _verify_item_ownership(db, user_id, item_id)
    res = (
        db.table("study_materials")
        .delete()
        .eq("id", material_id)
        .eq("checklist_item_id", item_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Material not found")


def get_combined_content(db, item_id: str) -> str | None:
    """Return all material content for an item joined as one string. None if no material."""
    res = (
        db.table("study_materials")
        .select("content")
        .eq("checklist_item_id", item_id)
        .execute()
    )
    materials = res.data or []
    if not materials:
        return None
    return "\n\n---\n\n".join(m["content"] for m in materials)
