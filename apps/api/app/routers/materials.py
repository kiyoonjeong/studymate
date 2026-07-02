from fastapi import APIRouter, Depends, status
from app.auth.middleware import get_current_user
from app.models.schemas import StudyMaterialCreate, StudyMaterialResponse
from app.services import materials_service

router = APIRouter()


@router.post("", response_model=StudyMaterialResponse, status_code=status.HTTP_201_CREATED)
def add_material(item_id: str, payload: StudyMaterialCreate, user_id: str = Depends(get_current_user)):
    return materials_service.add_material(user_id, item_id, payload)


@router.get("", response_model=list[StudyMaterialResponse])
def list_materials(item_id: str, user_id: str = Depends(get_current_user)):
    return materials_service.list_materials(user_id, item_id)


@router.delete("/{material_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_material(item_id: str, material_id: str, user_id: str = Depends(get_current_user)):
    materials_service.delete_material(user_id, item_id, material_id)
