from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import users, study_plans, checklist, materials, exams, answers, analytics

app = FastAPI(
    title="StudyMate API",
    description="AI-powered adaptive learning platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router,       prefix="/api/v1/users",                             tags=["users"])
app.include_router(study_plans.router, prefix="/api/v1/study-plans",                       tags=["study-plans"])
app.include_router(checklist.router,   prefix="/api/v1/study-plans/{plan_id}/checklist",   tags=["checklist"])
app.include_router(materials.router,   prefix="/api/v1/checklist/{item_id}/materials",     tags=["materials"])
app.include_router(exams.router,       prefix="/api/v1/exams",                             tags=["exams"])
app.include_router(answers.router,     prefix="/api/v1/answers",                           tags=["answers"])
app.include_router(analytics.router,   prefix="/api/v1/analytics",                         tags=["analytics"])


@app.get("/health")
def health_check():
    return {"status": "ok", "version": "2.0.0"}
