"""
Exam Service
- short_quiz: generated from a single checklist item's study material.
- daily_review: generated from ALL completed items' materials for a plan today.
- Skip rule: if no study material exists → do NOT generate, return 422.
- Content hash caching: same content + difficulty = reuse existing exam.
"""
from fastapi import HTTPException, status
from app.database import get_service_client
from app.models.schemas import (
    ExamGenerateRequest,
    ExamResponse,
    ExamType,
    QuestionResponse,
    QuestionChoiceResponse,
)
from app.services import claude_service
from app.services.materials_service import get_combined_content


def get_or_generate_exam(user_id: str, payload: ExamGenerateRequest) -> ExamResponse:
    db = get_service_client()

    # Verify checklist item exists and belongs to user
    item_res = (
        db.table("checklist_items")
        .select("id, study_plan_id, study_plans!inner(user_id)")
        .eq("id", str(payload.checklist_item_id))
        .single()
        .execute()
    )
    if not item_res.data or item_res.data["study_plans"]["user_id"] != str(user_id):
        raise HTTPException(status_code=403, detail="Access denied")

    if payload.exam_type == ExamType.short_quiz:
        content = get_combined_content(db, str(payload.checklist_item_id))
        if not content:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="No study material found. Upload material before generating a quiz.",
            )
    else:
        # daily_review: collect all completed items with material for this plan
        plan_id = item_res.data["study_plan_id"]
        completed_res = (
            db.table("checklist_items")
            .select("id")
            .eq("study_plan_id", plan_id)
            .eq("is_completed", True)
            .execute()
        )
        completed_ids = [i["id"] for i in (completed_res.data or [])]
        if not completed_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="No completed checklist items found for daily review.",
            )

        parts = []
        for cid in completed_ids:
            c = get_combined_content(db, cid)
            if c:
                parts.append(c)

        if not parts:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="No study materials found in completed items. Upload material before generating a review.",
            )
        content = "\n\n===\n\n".join(parts)

    content_hash = claude_service.hash_content(content, payload.difficulty.value)

    # Return cached exam if same content + difficulty already exists
    existing = (
        db.table("exams")
        .select("id")
        .eq("content_hash", content_hash)
        .eq("user_id", str(user_id))
        .execute()
    )
    if existing.data:
        return _load_exam(db, existing.data[0]["id"], include_answers=False)

    # Generate via Claude
    if payload.exam_type == ExamType.short_quiz:
        ai_result = claude_service.generate_short_quiz(content, payload.difficulty.value)
    else:
        ai_result = claude_service.generate_daily_review(content, payload.difficulty.value)

    questions_raw = ai_result.get("questions", [])

    exam_row = {
        "user_id": str(user_id),
        "checklist_item_id": str(payload.checklist_item_id),
        "exam_type": payload.exam_type.value,
        "generated_from_content": content[:2000],
        "content_hash": content_hash,
        "difficulty": payload.difficulty.value,
        "ai_model": claude_service.settings.claude_model,
        "prompt_version": claude_service.EXAM_PROMPT_VERSION,
        "total_questions": len(questions_raw),
    }
    exam_res = db.table("exams").insert(exam_row).execute()
    exam_id = exam_res.data[0]["id"]

    for idx, q in enumerate(questions_raw):
        q_res = db.table("questions").insert({
            "exam_id": exam_id,
            "type": q["type"],
            "question_text": q["question_text"],
            "correct_answer": q["correct_answer"],
            "explanation": q["explanation"],
            "difficulty_level": q.get("difficulty_level", payload.difficulty.value),
            "order_index": idx,
        }).execute()
        question_id = q_res.data[0]["id"]

        for cidx, choice in enumerate(q.get("choices", [])):
            db.table("question_choices").insert({
                "question_id": question_id,
                "choice_text": choice["text"],
                "is_correct": choice["is_correct"],
                "misconception_tag": choice.get("misconception_tag"),
                "choice_order": cidx,
            }).execute()

        for tag in q.get("concept_tags", []):
            db.table("concept_tags").insert({
                "question_id": question_id,
                "concept_name": tag,
            }).execute()

    return _load_exam(db, exam_id, include_answers=False)


def get_exam(user_id: str, exam_id: str, include_answers: bool = False) -> ExamResponse:
    db = get_service_client()
    exam_res = (
        db.table("exams")
        .select("*")
        .eq("id", exam_id)
        .eq("user_id", str(user_id))
        .single()
        .execute()
    )
    if not exam_res.data:
        raise HTTPException(status_code=404, detail="Exam not found")
    return _load_exam(db, exam_id, include_answers=include_answers)


def list_exams_for_item(user_id: str, checklist_item_id: str) -> list[dict]:
    db = get_service_client()
    res = (
        db.table("exams")
        .select("id, exam_type, difficulty, created_at, total_questions")
        .eq("checklist_item_id", checklist_item_id)
        .eq("user_id", str(user_id))
        .order("created_at", desc=True)
        .execute()
    )
    return res.data or []


def _load_exam(db, exam_id: str, include_answers: bool) -> ExamResponse:
    exam = db.table("exams").select("*").eq("id", exam_id).single().execute().data
    q_res = (
        db.table("questions")
        .select("*")
        .eq("exam_id", exam_id)
        .order("order_index")
        .execute()
    )
    questions = []
    for q in (q_res.data or []):
        choices_res = (
            db.table("question_choices")
            .select("*")
            .eq("question_id", q["id"])
            .order("choice_order")
            .execute()
        )
        choices = [QuestionChoiceResponse(**c) for c in (choices_res.data or [])]
        q_data = {k: v for k, v in q.items() if k not in ("correct_answer", "explanation")}
        questions.append(QuestionResponse(
            **q_data,
            choices=choices,
            correct_answer=q["correct_answer"] if include_answers else None,
            explanation=q["explanation"] if include_answers else None,
        ))
    return ExamResponse(**exam, questions=questions)
