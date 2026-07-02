from fastapi import APIRouter, Depends, status
from app.auth.middleware import get_current_user
from app.models.schemas import (
    ChecklistItemCreate,
    ChecklistItemUpdate,
    ChecklistItemResponse,
)
from app.services import checklist_service

router = APIRouter()


@router.post("", response_model=ChecklistItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(plan_id: str, payload: ChecklistItemCreate, user_id: str = Depends(get_current_user)):
    return checklist_service.create_item(user_id, plan_id, payload)


@router.get("", response_model=list[ChecklistItemResponse])
def list_items(plan_id: str, user_id: str = Depends(get_current_user)):
    return checklist_service.list_items(user_id, plan_id)


@router.patch("/{item_id}", response_model=ChecklistItemResponse)
def update_item(plan_id: str, item_id: str, payload: ChecklistItemUpdate, user_id: str = Depends(get_current_user)):
    return checklist_service.update_item(user_id, plan_id, item_id, payload)


@router.post("/{item_id}/complete", response_model=ChecklistItemResponse)
def complete_item(plan_id: str, item_id: str, user_id: str = Depends(get_current_user)):
    return checklist_service.complete_item(user_id, plan_id, item_id)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(plan_id: str, item_id: str, user_id: str = Depends(get_current_user)):
    checklist_service.delete_item(user_id, plan_id, item_id)
