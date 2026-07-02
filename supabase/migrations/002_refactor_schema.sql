-- StudyMate Schema Refactor
-- Migration: 002_refactor_schema
-- Study Plans as data containers; checklist-based daily checkup system

-- ============================================================
-- DROP OLD STRUCTURE (dev environment — no data to preserve)
-- ============================================================
DROP TABLE IF EXISTS concept_tags        CASCADE;
DROP TABLE IF EXISTS question_feedback   CASCADE;
DROP TABLE IF EXISTS user_answers        CASCADE;
DROP TABLE IF EXISTS question_choices    CASCADE;
DROP TABLE IF EXISTS questions           CASCADE;
DROP TABLE IF EXISTS exam_results        CASCADE;
DROP TABLE IF EXISTS exams               CASCADE;
DROP TABLE IF EXISTS study_sessions      CASCADE;
DROP TABLE IF EXISTS study_schedule      CASCADE;

-- Remove obsolete columns from study_plans
ALTER TABLE study_plans DROP COLUMN IF EXISTS ai_generated_plan;
ALTER TABLE study_plans DROP COLUMN IF EXISTS prompt_version;
ALTER TABLE study_plans DROP COLUMN IF EXISTS plan_type;
ALTER TABLE study_plans DROP COLUMN IF EXISTS start_date;
ALTER TABLE study_plans DROP COLUMN IF EXISTS end_date;

-- ============================================================
-- CHECKLIST ITEMS (replaces study_schedule)
-- User-managed daily learning units inside a Study Plan
-- ============================================================
CREATE TABLE checklist_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id   UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  order_index     INTEGER NOT NULL DEFAULT 0,
  is_completed    BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDY MATERIALS
-- Optional content uploaded per checklist item
-- Exam generation is based on this content
-- ============================================================
CREATE TABLE study_materials (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checklist_item_id   UUID NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  content             TEXT NOT NULL,
  source_type         TEXT CHECK (source_type IN ('text', 'file')) DEFAULT 'text',
  file_name           TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PLAN KEYWORDS (user-defined tags)
-- Reusable across dashboard, analysis, filtering
-- ============================================================
CREATE TABLE plan_keywords (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id   UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  keyword         TEXT NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(study_plan_id, keyword)
);

-- ============================================================
-- PLAN METRICS (user-defined KPIs)
-- Configurable metrics: study time, completion rate, custom
-- ============================================================
CREATE TABLE plan_metrics (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id   UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  metric_name     TEXT NOT NULL,
  metric_type     TEXT CHECK (metric_type IN ('numeric', 'text', 'boolean')) DEFAULT 'numeric',
  target_value    TEXT,
  current_value   TEXT,
  unit            TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDY SESSIONS (re-created, now tied to checklist_items)
-- ============================================================
CREATE TABLE study_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checklist_item_id   UUID NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  duration_minutes    INTEGER,
  notes               TEXT,
  studied_at          TIMESTAMPTZ DEFAULT NOW(),
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXAMS (re-created, tied to checklist_items)
-- exam_type: short_quiz (per item) | daily_review (all items)
-- ============================================================
CREATE TABLE exams (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  checklist_item_id     UUID REFERENCES checklist_items(id) ON DELETE SET NULL,
  exam_type             TEXT CHECK (exam_type IN ('short_quiz', 'daily_review')) DEFAULT 'short_quiz',
  generated_from_content TEXT NOT NULL,
  content_hash          TEXT NOT NULL,
  difficulty            TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  ai_model              TEXT NOT NULL,
  prompt_version        TEXT NOT NULL DEFAULT 'v1',
  total_questions       INTEGER,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(content_hash, user_id)
);

-- ============================================================
-- QUESTIONS
-- ============================================================
CREATE TABLE questions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id          UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  type             TEXT CHECK (type IN ('mcq', 'short', 'essay', 'application')) NOT NULL,
  question_text    TEXT NOT NULL,
  correct_answer   TEXT NOT NULL,
  explanation      TEXT NOT NULL,
  difficulty_level TEXT CHECK (difficulty_level IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  order_index      INTEGER NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- QUESTION CHOICES
-- ============================================================
CREATE TABLE question_choices (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id       UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  choice_text       TEXT NOT NULL,
  is_correct        BOOLEAN NOT NULL DEFAULT FALSE,
  misconception_tag TEXT,
  choice_order      INTEGER NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- USER ANSWERS
-- ============================================================
CREATE TABLE user_answers (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id        UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  exam_id            UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  selected_answer    TEXT,
  selected_choice_id UUID REFERENCES question_choices(id) ON DELETE SET NULL,
  is_correct         BOOLEAN,
  time_taken_seconds INTEGER,
  submitted_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, question_id, exam_id)
);

-- ============================================================
-- QUESTION FEEDBACK
-- ============================================================
CREATE TABLE question_feedback (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id       UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  difficulty_rating INTEGER CHECK (difficulty_rating BETWEEN 1 AND 5),
  clarity_rating    INTEGER CHECK (clarity_rating BETWEEN 1 AND 5),
  comment           TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);

-- ============================================================
-- CONCEPT TAGS
-- ============================================================
CREATE TABLE concept_tags (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id   UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  concept_name  TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXAM RESULTS
-- ============================================================
CREATE TABLE exam_results (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id            UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  total_questions    INTEGER NOT NULL,
  correct_answers    INTEGER NOT NULL,
  score_percentage   NUMERIC(5,2) NOT NULL,
  time_taken_seconds INTEGER,
  completed_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, exam_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE checklist_items  ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_materials  ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_keywords    ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_metrics     ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams             ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_choices  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE concept_tags      ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results      ENABLE ROW LEVEL SECURITY;

-- checklist_items (via plan ownership)
CREATE POLICY "checklist_all_own" ON checklist_items FOR ALL USING (
  EXISTS (SELECT 1 FROM study_plans sp WHERE sp.id = study_plan_id AND sp.user_id = auth.uid())
);

-- study_materials
CREATE POLICY "materials_all_own" ON study_materials FOR ALL USING (auth.uid() = user_id);

-- plan_keywords
CREATE POLICY "keywords_all_own" ON plan_keywords FOR ALL USING (auth.uid() = user_id);

-- plan_metrics
CREATE POLICY "metrics_all_own" ON plan_metrics FOR ALL USING (auth.uid() = user_id);

-- study_sessions
CREATE POLICY "sessions_all_own" ON study_sessions FOR ALL USING (auth.uid() = user_id);

-- exams
CREATE POLICY "exams_all_own" ON exams FOR ALL USING (auth.uid() = user_id);

-- questions
CREATE POLICY "questions_select_own" ON questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM exams e WHERE e.id = exam_id AND e.user_id = auth.uid())
);

-- question_choices
CREATE POLICY "choices_select_own" ON question_choices FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM questions q JOIN exams e ON e.id = q.exam_id
    WHERE q.id = question_id AND e.user_id = auth.uid()
  )
);

-- user_answers
CREATE POLICY "answers_all_own" ON user_answers FOR ALL USING (auth.uid() = user_id);

-- question_feedback
CREATE POLICY "feedback_all_own" ON question_feedback FOR ALL USING (auth.uid() = user_id);

-- concept_tags
CREATE POLICY "concept_tags_select_own" ON concept_tags FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM questions q JOIN exams e ON e.id = q.exam_id
    WHERE q.id = question_id AND e.user_id = auth.uid()
  )
);

-- exam_results
CREATE POLICY "results_all_own" ON exam_results FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_checklist_plan_id        ON checklist_items(study_plan_id);
CREATE INDEX idx_checklist_order          ON checklist_items(study_plan_id, order_index);
CREATE INDEX idx_materials_item_id        ON study_materials(checklist_item_id);
CREATE INDEX idx_materials_user_id        ON study_materials(user_id);
CREATE INDEX idx_keywords_plan_id         ON plan_keywords(study_plan_id);
CREATE INDEX idx_keywords_user_id         ON plan_keywords(user_id);
CREATE INDEX idx_metrics_plan_id          ON plan_metrics(study_plan_id);
CREATE INDEX idx_sessions_user_id         ON study_sessions(user_id);
CREATE INDEX idx_sessions_item_id         ON study_sessions(checklist_item_id);
CREATE INDEX idx_exams_user_id            ON exams(user_id);
CREATE INDEX idx_exams_item_id            ON exams(checklist_item_id);
CREATE INDEX idx_exams_content_hash       ON exams(content_hash);
CREATE INDEX idx_questions_exam_id        ON questions(exam_id);
CREATE INDEX idx_choices_question_id      ON question_choices(question_id);
CREATE INDEX idx_answers_user_id          ON user_answers(user_id);
CREATE INDEX idx_answers_exam_id          ON user_answers(exam_id);
CREATE INDEX idx_concept_tags_question_id ON concept_tags(question_id);
CREATE INDEX idx_results_user_id          ON exam_results(user_id);

-- ============================================================
-- TRIGGERS: updated_at
-- ============================================================
CREATE TRIGGER trg_checklist_updated_at
  BEFORE UPDATE ON checklist_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_metrics_updated_at
  BEFORE UPDATE ON plan_metrics FOR EACH ROW EXECUTE FUNCTION update_updated_at();
