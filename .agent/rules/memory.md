# Gas Lagbe - Modular Memory & Coding Rules (Antigravity)

## 1. Modular Context Loading (Save Tokens)
- **Frontend tasks:** Read ONLY `frontend/FRONTEND_STATUS.md` first.
- **Backend tasks:** Read ONLY `backend/BACKEND_STATUS.md` first.
- **API Integration tasks:** Read BOTH `frontend/FRONTEND_STATUS.md` and `backend/BACKEND_STATUS.md` to match exact request/response payloads.
- **Auto-Update Memory:** After completing any feature, schema, or API route, concisely update the relevant status file (`frontend/FRONTEND_STATUS.md` or `backend/BACKEND_STATUS.md`) under 100 lines. Never store `.env` secrets, database URLs, or large code blocks in status files.

## 2. Strict Karpathy Engineering Principles (MANDATORY)
1. **Think Before Coding (Zero Assumptions):**
   - Explicitly state assumptions before writing code.
   - If a requirement, schema field, or API contract is ambiguous, STOP and ask a concise clarifying question rather than guessing.
   - If a simpler approach exists, push back and suggest it before implementing.
2. **Simplicity First (Anti-Bloat):**
   - Write the minimum code that solves the exact problem—no speculative abstractions, no premature helper wrappers, no unused config files, and no unrequested features.
   - If a 200-line implementation can be cleanly written in 50 lines, rewrite it concisely.
3. **Surgical Changes Only:**
   - Touch ONLY files and lines directly required for the active task.
   - NEVER reformat, refactor, or "improve" adjacent working code, comments, or unrelated files.
   - Match the existing codebase style, naming conventions, and folder structure strictly.
4. **Goal-Driven Execution:**
   - Define verifiable success criteria before coding (e.g., exact endpoint status codes, validation rules, or UI states) and verify every change against those criteria before finishing.

## 3. Project Domain & Stack Context
- **Brand:** **গ্যাস লাগবে** (Bengali UI for all customer & rider pages).
- **Monorepo:** `frontend/` (React, Vite, Tailwind v4) | `backend/` (Node.js, Express, Drizzle ORM, Neon Serverless PostgreSQL).

## 4. Spec-Driven Development (SDD) — Plan Before Code
- **Spec First:** For any new API endpoint, database schema change, or multi-file feature, output a concise **5-line Mini-Spec** first:
  1. Target files to create/edit.
  2. Exact inputs, validation rules, and output/response shape.
  3. Edge cases handled (e.g., out of stock, invalid phone, unauthorized role).
- **Wait for Approval:** Do NOT write implementation code until the user approves the Mini-Spec (unless the user explicitly says `"skip spec"` or `"implement directly"`).

## 5. Security-First & Zero-Trust Guardrails
- **No Destructive Commands:** NEVER run destructive terminal or database commands (`rm -rf`, `DROP TABLE`, `TRUNCATE`, `drizzle-kit push --force`, `git push --force`) without explicit user confirmation.
- **Strict Input Validation & Auth:** Validate all incoming API request bodies/params (using Zod or strict schema checks) before touching Drizzle ORM. Enforce role-based middleware (`admin`, `rider`, `customer`) on protected routes.
- **Secret Hygiene:** NEVER log, print, commit, or hardcode `.env` secrets, JWT keys, or Neon `DATABASE_URL` in source files, Swagger examples, or status markdown files.

## 6. Verification Loop (Self-Test Before Finishing)
- **Verify Syntax & Runtime:** Before marking any task complete, run the relevant check (`npm run build` for frontend, or syntax/server boot check for backend) to ensure zero import, TypeScript/ESLint, or runtime errors.
- **Endpoint Sanity Check:** For new backend routes, verify request/response behavior (via curl, Swagger, or test script) and confirm clean HTTP status codes (`200`, `201`, `400`, `401`, `404`).

## 7. Context Hygiene & Small Diffs
- **One Micro-Task at a Time:** Implement one logical unit per step (e.g., schema first → seed/db check → auth routes → order routes) rather than generating 10 files at once.
- **Keep Diffs Minimal:** Keep changes focused and atomic; remind the user to start a fresh chat session after every 3–4 completed milestones to prevent context bloat.