-- StudyMate Initial Schema
-- Migration: 001_initial_schema
-- Phase 2-ready adaptive learning platform

-- ============================================================
-- EXTENSIONS
-- ============================================================

-- ============================================================
-- USERS
-- Extends Supabase auth.users with learning profile
-- ============================================================
CREATE TABLE users (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  learning_goal TEXT,
  level       TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')) DEFAULT 'beginner',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDY PLANS
-- ============================================================
CREATE TABLE study_plans (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  subject             TEXT NOT NULL,
  goal                TEXT,
  start_date          DATE NOT NULL,
  end_date            DATE NOT NULL,
  difficulty          TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  plan_type           TEXT CHECK (plan_type IN ('daily', 'weekly', 'custom')) DEFAULT 'daily',
  ai_generated_plan   JSONB,
  prompt_version      TEXT NOT NULL DEFAULT 'v1',
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDY SCHEDULE
-- Daily/weekly calendar entries generated from study plan
-- ============================================================
CREATE TABLE study_schedule (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  study_plan_id           UUID NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  date                    DATE NOT NULL,
  topic                   TEXT NOT NULL,
  description             TEXT,
  estimated_time_minutes  INTEGER DEFAULT 60,
  day_number              INTEGER NOT NULL,
  week_number             INTEGER NOT NULL,
  status                  TEXT CHECK (status IN ('pending', 'completed', 'skipped')) DEFAULT 'pending',
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  updated_at              TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STUDY SESSIONS
-- User study activity tracking (raw notes + timing)
-- ============================================================
CREATE TABLE study_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  schedule_id       UUID NOT NULL REFERENCES study_schedule(id) ON DELETE CASCADE,
  raw_notes         TEXT,
  studied_at        TIMESTAMPTZ DEFAULT NOW(),
  duration_minutes  INTEGER,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXAMS
-- AI-generated exams tied to study schedule items
-- content_hash enables deduplication / caching
-- ============================================================
CREATE TABLE exams (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  schedule_id             UUID REFERENCES study_schedule(id) ON DELETE SET NULL,
  generated_from_content  TEXT NOT NULL,
  content_hash            TEXT NOT NULL,
  difficulty              TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  ai_model                TEXT NOT NULL,
  prompt_version          TEXT NOT NULL DEFAULT 'v1',
  total_questions         INTEGER,
  created_at              TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(content_hash, user_id)
);

-- ============================================================
-- QUESTIONS
-- Individual exam questions (MCQ / short / essay / application)
-- ============================================================
CREATE TABLE questions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id         UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  type            TEXT CHECK (type IN ('mcq', 'short', 'essay', 'application')) NOT NULL,
  question_text   TEXT NOT NULL,
  correct_answer  TEXT NOT NULL,
  explanation     TEXT NOT NULL,
  difficulty_level TEXT CHECK (difficulty_level IN ('easy', 'medium', 'hard')) DEFAULT 'medium',
  order_index     INTEGER NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- QUESTION CHOICES
-- MCQ options with misconception tagging for Phase 2 analytics
-- ============================================================
CREATE TABLE question_choices (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id      UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  choice_text      TEXT NOT NULL,
  is_correct       BOOLEAN NOT NULL DEFAULT FALSE,
  misconception_tag TEXT,
  choice_order     INTEGER NOT NULL,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- USER ANSWERS
-- Every submitted answer with timing data (Phase 2: weak concept detection)
-- ============================================================
CREATE TABLE user_answers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id       UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  exam_id           UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  selected_answer   TEXT,
  selected_choice_id UUID REFERENCES question_choices(id) ON DELETE SET NULL,
  is_correct        BOOLEAN,
  time_taken_seconds INTEGER,
  submitted_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, question_id, exam_id)
);

-- ============================================================
-- QUESTION FEEDBACK
-- User-rated difficulty and clarity (Phase 2: adaptive difficulty)
-- ============================================================
CREATE TABLE question_feedback (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id      UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  difficulty_rating INTEGER CHECK (difficulty_rating BETWEEN 1 AND 5),
  clarity_rating    INTEGER CHECK (clarity_rating BETWEEN 1 AND 5),
  comment           TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);

-- ============================================================
-- CONCEPT TAGS
-- Semantic tags per question for adaptive engine (Phase 2+)
-- ============================================================
CREATE TABLE concept_tags (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id   UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  concept_name  TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- EXAM RESULTS
-- Denormalized score cache for fast analytics queries
-- ============================================================
CREATE TABLE exam_results (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exam_id           UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  total_questions   INTEGER NOT NULL,
  correct_answers   INTEGER NOT NULL,
  score_percentage  NUMERIC(5,2) NOT NULL,
  time_taken_seconds INTEGER,
  completed_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, exam_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_choices ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE concept_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;

-- users
CREATE POLICY "users_select_own" ON users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "users_insert_own" ON users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "users_update_own" ON users FOR UPDATE USING (auth.uid() = id);

-- study_plans
CREATE POLICY "study_plans_all_own" ON study_plans FOR ALL USING (auth.uid() = user_id);

-- study_schedule (access via plan ownership)
CREATE POLICY "schedule_select_own" ON study_schedule FOR SELECT USING (
  EXISTS (SELECT 1 FROM study_plans sp WHERE sp.id = study_plan_id AND sp.user_id = auth.uid())
);
CREATE POLICY "schedule_insert_own" ON study_schedule FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM study_plans sp WHERE sp.id = study_plan_id AND sp.user_id = auth.uid())
);
CREATE POLICY "schedule_update_own" ON study_schedule FOR UPDATE USING (
  EXISTS (SELECT 1 FROM study_plans sp WHERE sp.id = study_plan_id AND sp.user_id = auth.uid())
);

-- study_sessions
CREATE POLICY "sessions_all_own" ON study_sessions FOR ALL USING (auth.uid() = user_id);

-- exams
CREATE POLICY "exams_all_own" ON exams FOR ALL USING (auth.uid() = user_id);

-- questions (readable for exam owners)
CREATE POLICY "questions_select_own" ON questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM exams e WHERE e.id = exam_id AND e.user_id = auth.uid())
);

-- question_choices (readable for exam owners)
CREATE POLICY "choices_select_own" ON question_choices FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM questions q
    JOIN exams e ON e.id = q.exam_id
    WHERE q.id = question_id AND e.user_id = auth.uid()
  )
);

-- user_answers
CREATE POLICY "answers_all_own" ON user_answers FOR ALL USING (auth.uid() = user_id);

-- question_feedback
CREATE POLICY "feedback_all_own" ON question_feedback FOR ALL USING (auth.uid() = user_id);

-- concept_tags (readable for exam owners)
CREATE POLICY "concept_tags_select_own" ON concept_tags FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM questions q
    JOIN exams e ON e.id = q.exam_id
    WHERE q.id = question_id AND e.user_id = auth.uid()
  )
);

-- exam_results
CREATE POLICY "results_all_own" ON exam_results FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_study_plans_user_id       ON study_plans(user_id);
CREATE INDEX idx_study_plans_dates         ON study_plans(start_date, end_date);
CREATE INDEX idx_schedule_plan_id          ON study_schedule(study_plan_id);
CREATE INDEX idx_schedule_date             ON study_schedule(date);
CREATE INDEX idx_schedule_status           ON study_schedule(status);
CREATE INDEX idx_sessions_user_id          ON study_sessions(user_id);
CREATE INDEX idx_sessions_schedule_id      ON study_sessions(schedule_id);
CREATE INDEX idx_exams_user_id             ON exams(user_id);
CREATE INDEX idx_exams_content_hash        ON exams(content_hash);
CREATE INDEX idx_exams_schedule_id         ON exams(schedule_id);
CREATE INDEX idx_questions_exam_id         ON questions(exam_id);
CREATE INDEX idx_choices_question_id       ON question_choices(question_id);
CREATE INDEX idx_user_answers_user_id      ON user_answers(user_id);
CREATE INDEX idx_user_answers_exam_id      ON user_answers(exam_id);
CREATE INDEX idx_concept_tags_question_id  ON concept_tags(question_id);
CREATE INDEX idx_concept_tags_name         ON concept_tags(concept_name);
CREATE INDEX idx_results_user_id           ON exam_results(user_id);

-- ============================================================
-- TRIGGER: Auto-create user profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.users (id, email, created_at)
  VALUES (NEW.id, NEW.email, NOW())
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- TRIGGER: updated_at auto-update
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_study_plans_updated_at
  BEFORE UPDATE ON study_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_schedule_updated_at
  BEFORE UPDATE ON study_schedule FOR EACH ROW EXECUTE FUNCTION update_updated_at();
