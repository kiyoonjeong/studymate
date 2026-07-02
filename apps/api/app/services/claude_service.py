"""
Claude AI Service
- All AI logic lives here. No AI calls from routers or other services.
- One API call per exam generation (cost optimization).
- Prompt versioning via PROMPT_VERSION constants.
- Uses prompt caching for system prompts (cost optimization).
"""
import json
import hashlib
import anthropic
from app.config import settings

client = anthropic.Anthropic(api_key=settings.claude_api_key)

# ============================================================
# PROMPT VERSIONS — bump these when prompt logic changes
# ============================================================
EXAM_PROMPT_VERSION = "v1"

# ============================================================
# SYSTEM PROMPT (cached via prompt caching)
# ============================================================
EXAM_SYSTEM_PROMPT = """\
You are an expert exam generator for an adaptive learning platform.
Your exams build long-term retention via conceptual depth, not memorization.

Rules you MUST follow:
1. Every question tests a different concept.
2. MCQ wrong options must be plausible misconceptions (tag each one).
3. Explanations must be thorough enough to teach the concept.
4. Application questions must involve a real-world scenario.
5. Never generate trivial or definition-only questions.
6. Always return ONLY valid JSON — no markdown, no prose."""


# ============================================================
# CONTENT HASHING (for exam caching)
# ============================================================
def hash_content(content: str, difficulty: str) -> str:
    """Stable hash for study content + difficulty combo."""
    normalized = f"{difficulty}::{content.strip().lower()}"
    return hashlib.sha256(normalized.encode()).hexdigest()


# ============================================================
# SHORT QUIZ GENERATION
# Small comprehension check based on a single checklist item's material.
# ============================================================
def generate_short_quiz(content: str, difficulty: str) -> dict:
    """
    Generate a short comprehension quiz in ONE Claude API call.
    Focus: understanding check, not exhaustive coverage.
    """
    user_prompt = f"""\
Generate a short comprehension quiz based on this study material.

STUDY MATERIAL:
{content}

QUIZ REQUIREMENTS:
- 3 MCQ questions
- 2 short answer questions
- Difficulty: {difficulty}
- Focus on understanding, not memorization

Return ONLY this JSON structure (no markdown, no explanation):
{{
  "questions": [
    {{
      "type": "mcq",
      "question_text": "...",
      "correct_answer": "the exact text of the correct choice",
      "explanation": "Detailed explanation of why this is correct and others are wrong",
      "difficulty_level": "{difficulty}",
      "concept_tags": ["concept1"],
      "choices": [
        {{"text": "...", "is_correct": true,  "misconception_tag": null}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}}
      ]
    }},
    {{
      "type": "short",
      "question_text": "...",
      "correct_answer": "Model answer (2-3 sentences)",
      "explanation": "Full explanation of the concept",
      "difficulty_level": "{difficulty}",
      "concept_tags": ["concept1"],
      "choices": []
    }}
  ]
}}"""

    return _call_claude(user_prompt)


# ============================================================
# DAILY REVIEW EXAM GENERATION
# Comprehensive exam covering all of today's completed materials.
# ============================================================
def generate_daily_review(content: str, difficulty: str) -> dict:
    """
    Generate a comprehensive daily review exam in ONE Claude API call.
    Covers all study materials from today's completed checklist items.
    """
    user_prompt = f"""\
Generate a comprehensive daily review exam based on today's study materials.

STUDY MATERIALS:
{content}

EXAM REQUIREMENTS:
- 6 MCQ questions
- 4 short answer questions
- 2 application questions
- Difficulty: {difficulty}
- Cover all major concepts from the materials
- Identify weak areas through question depth

Return ONLY this JSON structure (no markdown, no explanation):
{{
  "questions": [
    {{
      "type": "mcq",
      "question_text": "...",
      "correct_answer": "the exact text of the correct choice",
      "explanation": "Detailed explanation",
      "difficulty_level": "easy|medium|hard",
      "concept_tags": ["concept1", "concept2"],
      "choices": [
        {{"text": "...", "is_correct": true,  "misconception_tag": null}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}},
        {{"text": "...", "is_correct": false, "misconception_tag": "misconception description"}}
      ]
    }},
    {{
      "type": "short",
      "question_text": "...",
      "correct_answer": "Model answer (2-4 sentences)",
      "explanation": "Full explanation of the concept",
      "difficulty_level": "easy|medium|hard",
      "concept_tags": ["concept1"],
      "choices": []
    }},
    {{
      "type": "application",
      "question_text": "Real-world scenario question...",
      "correct_answer": "Model answer with reasoning",
      "explanation": "Why this approach is correct in context",
      "difficulty_level": "easy|medium|hard",
      "concept_tags": ["concept1"],
      "choices": []
    }}
  ]
}}"""

    return _call_claude(user_prompt)


def _call_claude(user_prompt: str) -> dict:
    message = client.messages.create(
        model=settings.claude_model,
        max_tokens=8192,
        system=[
            {
                "type": "text",
                "text": EXAM_SYSTEM_PROMPT,
                "cache_control": {"type": "ephemeral"},
            }
        ],
        messages=[{"role": "user", "content": user_prompt}],
    )
    raw = message.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw)
