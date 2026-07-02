# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.ß

# ABSOLUTE RULES
Production-first. No mock data or frontend AI calls. One AI request per exam. Persist all learning data. Backend owns AI logic. Design for adaptive learning scalability.

# ARCHITECTURE
Frontend (apps/web): Next.js 15 (App Router, React 19), TypeScript, Tailwind CSS, shadcn/ui  
Backend (apps/api): FastAPI (Python 3.12+), pandas, python-calamine  
DB: Supabase PostgreSQL (RLS)  
Auth: Supabase Auth (Google OAuth, JWT Bearer)

# BUILD / TEST
Dev: run web + api locally. Env vars required. Test service & API layers. Validate prompts before deploy. Frontend deploy via Vercel; API containerized deployment.

# DOMAIN CONTEXT
Adaptive learning platform. Flow: StudyPlan → Schedule → StudySession → AI Exam → Answers → Feedback → Analytics. Track concepts, mistakes, timing for personalization.

# CODING CONVENTION
snake_case DB, PascalCase React, camelCase files. Service-layer architecture. No business logic in UI. Version prompts. Conventional commits: feat/fix/refactor/ai/db.

# AUTH CONVENTION
Never manually verify Supabase JWTs (no python-jose decode, no JWT secret handling). Always use `supabase.auth.get_user(token)` to validate tokens — it calls Supabase's Auth API directly and works regardless of algorithm or secret format.