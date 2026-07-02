from fastapi import APIRouter, Depends
from app.auth.middleware import get_current_user
from app.models.schemas import AnalyticsResponse
from app.services import analytics_service

router = APIRouter()


@router.get("", response_model=AnalyticsResponse)
def get_analytics(user_id: str = Depends(get_current_user)):
    """
    Study behavior insights, growth comparison, and goal progress.
    Includes Day-over-Day and Month-over-Month comparisons.
    """
    return analytics_service.get_analytics(user_id)
