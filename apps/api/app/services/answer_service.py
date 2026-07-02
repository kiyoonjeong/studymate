"""
Answer & Feedback Service
- Validates answers against stored correct answers
- Computes score and persists results
- Stores per-answer timing data for Phase 2 analytics
"""
from datetime import datetime
from fastapi import HTTPException, status
from app.database import get_service_client
from app.models.schemas import (
    ExamSubmitRequest,
    ExamResultResponse,
    AnswerResultResponse,
    QuestionFeedbackCreate,
    QuestionFeedbackResponse,
)


def submit_exam_answers(
    user_id: str, exam_id: str, payload: ExamSubmitRequest
) -> ExamResultResponse:
    db = get_service_client()

    # Verify exam ownership
    exam_res = (
        db.table("exams")
        .select("id, total_questions")
        .eq("id", exam_id)
        .eq("user_id", str(user_id))
        .single()
        .execute()
    )
    if not exam_res.data:
        raise HTTPException(status_code=404, detail="Exam not found")

    # Check not already submitted
    existing_result = (
        db.table("exam_results")
        .select("id")
        .eq("exam_id", exam_id)
        .eq("user_id", str(user_id))
        .execute()
    )
    if existing_result.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Exam already submitted",
        )

    # Load all questions for this exam (with answers)
    q_res = (
        db.table("questions")
        .select("id, type, correct_answer, explanation")
        .eq("exam_id", exam_id)
        .execute()
    )
    questions = {str(q["id"]): q for q in (q_res.data or [])}

    # Load MCQ choices for quick lookup
    choice_res = (
        db.table("question_choices")
        .select("id, question_id, choice_text, is_correct")
        .in_("question_id", list(questions.keys()))
        .execute()
    )
    choices_by_id = {str(c["id"]): c for c in (choice_res.data or [])}

    # Score answers
    answer_rows = []
    answer_results = []
    total_time = 0
    correct_count = 0

    for answer in payload.answers:
        q_id = str(answer.question_id)
        if q_id not in questions:
            continue
        q = questions[q_id]

        # Determine correctness
        is_correct = False
        selected_text = answer.selected_answer

        if answer.selected_choice_id:
            # MCQ: check is_correct flag on chosen option
            choice_id = str(answer.selected_choice_id)
            choice = choices_by_id.get(choice_id)
            if choice:
                is_correct = choice["is_correct"]
                selected_text = choice["choice_text"]
        elif answer.selected_answer:
            # Short/essay/application: simple exact match for now
            # Phase 2: use semantic similarity or Claude re-evaluation
            is_correct = (
                answer.selected_answer.strip().lower()
                == q["correct_answer"].strip().lower()
            )

        if is_correct:
            correct_count += 1

        time_sec = answer.time_taken_seconds or 0
        total_time += time_sec

        answer_rows.append({
            "user_id": str(user_id),
            "question_id": q_id,
            "exam_id": exam_id,
            "selected_answer": selected_text,
            "selected_choice_id": str(answer.selected_choice_id) if answer.selected_choice_id else None,
            "is_correct": is_correct,
            "time_taken_seconds": time_sec,
        })

        answer_results.append(
            AnswerResultResponse(
                question_id=answer.question_id,
                selected_answer=selected_text,
                selected_choice_id=answer.selected_choice_id,
                is_correct=is_correct,
                correct_answer=q["correct_answer"],
                explanation=q["explanation"],
                time_taken_seconds=answer.time_taken_seconds,
            )
        )

    # Persist answers
    if answer_rows:
        db.table("user_answers").insert(answer_rows).execute()

    total_q = len(questions)
    score_pct = round((correct_count / total_q) * 100, 2) if total_q > 0 else 0.0

    # Persist result
    result_row = {
        "user_id": str(user_id),
        "exam_id": exam_id,
        "total_questions": total_q,
        "correct_answers": correct_count,
        "score_percentage": score_pct,
        "time_taken_seconds": total_time,
    }
    db.table("exam_results").insert(result_row).execute()

    return ExamResultResponse(
        exam_id=exam_id,
        total_questions=total_q,
        correct_answers=correct_count,
        score_percentage=score_pct,
        time_taken_seconds=total_time,
        answers=answer_results,
        completed_at=datetime.utcnow(),
    )


def get_exam_results(user_id: str, exam_id: str) -> ExamResultResponse:
    db = get_service_client()

    result_res = (
        db.table("exam_results")
        .select("*")
        .eq("exam_id", exam_id)
        .eq("user_id", str(user_id))
        .single()
        .execute()
    )
    if not result_res.data:
        raise HTTPException(status_code=404, detail="Results not found — exam may not be submitted yet")
    result = result_res.data

    # Load submitted answers with question data
    ans_res = (
        db.table("user_answers")
        .select("*, questions(correct_answer, explanation)")
        .eq("exam_id", exam_id)
        .eq("user_id", str(user_id))
        .execute()
    )

    answer_results = []
    for a in (ans_res.data or []):
        q_data = a.get("questions") or {}
        answer_results.append(
            AnswerResultResponse(
                question_id=a["question_id"],
                selected_answer=a["selected_answer"],
                selected_choice_id=a.get("selected_choice_id"),
                is_correct=a["is_correct"],
                correct_answer=q_data.get("correct_answer", ""),
                explanation=q_data.get("explanation", ""),
                time_taken_seconds=a.get("time_taken_seconds"),
            )
        )

    return ExamResultResponse(
        exam_id=exam_id,
        total_questions=result["total_questions"],
        correct_answers=result["correct_answers"],
        score_percentage=float(result["score_percentage"]),
        time_taken_seconds=result.get("time_taken_seconds"),
        answers=answer_results,
        completed_at=result["completed_at"],
    )


def submit_question_feedback(
    user_id: str, question_id: str, payload: QuestionFeedbackCreate
) -> QuestionFeedbackResponse:
    db = get_service_client()

    row = {
        "user_id": str(user_id),
        "question_id": question_id,
        "difficulty_rating": payload.difficulty_rating,
        "clarity_rating": payload.clarity_rating,
        "comment": payload.comment,
    }
    res = db.table("question_feedback").upsert(row, on_conflict="user_id,question_id").execute()
    return QuestionFeedbackResponse(**res.data[0])
