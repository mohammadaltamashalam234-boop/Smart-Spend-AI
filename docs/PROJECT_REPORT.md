---
title: "SmartSpend AI - AI-Based Personal Expense Tracker"
subtitle: "Individual End-to-End Technology Project with AI Integration (JD CAP Winter School 2026, Annexure A, Activity 1)"
author: "[Student name] - B.Tech CSE, 3rd Year - [Roll no.]"
date: "December 2026"
---

# 1. Abstract

SmartSpend AI is a full-stack web application that helps individuals record income and expenses, plan monthly and category budgets, understand spending through analytics, and ask an AI assistant questions about their own finances. The system uses a React front end, a FastAPI back end secured with JWT, and a MySQL database managed with Alembic migrations. Its AI layer combines live financial tools, Retrieval-Augmented Generation (RAG) over a finance knowledge base and the user's own transactions, a configurable LLM (Gemini or any OpenAI-compatible API), a Model Context Protocol (MCP) server, an n8n budget-alert workflow and an OpenClaw skill. Backend (40), frontend (16) and real-browser (16) tests were executed successfully in the development environment.

# 2. Problem statement

Many students and young professionals do not know where their money goes. Spreadsheets are manual, and most expense apps only record data without explaining it or warning users before a budget is broken. There is a need for a simple, secure application that records transactions quickly, warns about overspending, and explains spending patterns in plain language using the user's actual data.

# 3. Objectives

1. Track daily income and expenses with categories, search, filters and pagination.
2. Manage monthly and category budgets with progress and threshold alerts.
3. Provide dashboard, weekly/monthly analytics and CSV reports.
4. Offer an AI assistant that analyses real transactions and suggests budgeting actions.
5. Guarantee that each user can only access their own data.
6. Deliver a tested, documented, containerised project with CI.

# 4. Functional requirements

| ID | Requirement |
|---|---|
| FR1 | Register, login, logout; JWT-protected API and routes |
| FR2 | Dashboard: total income, expenses, balance, savings, recent transactions, charts |
| FR3 | Income CRUD with source and date, history with search |
| FR4 | Expense CRUD with categories, search, filters, sorting, pagination |
| FR5 | Monthly (overall) and category budgets; progress; warning/exceeded alerts; notifications |
| FR6 | Weekly and monthly analytics, category breakdown, income vs expenses, CSV export |
| FR7 | AI chat, one-click analysis, conversation history, explanation of how answers were produced |
| FR8 | Profile, currency, theme, change password, delete account |
| FR9 | n8n webhook on budget threshold; MCP tools; OpenClaw skill |

# 5. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | bcrypt hashing, JWT with expiry and revocation, per-user data isolation, input validation, no secrets in code, CSV-injection protection |
| Reliability | Alert webhook/AI failures never break core features; clear error messages |
| Performance | Indexed queries; paginated lists; dashboard computed with SQL aggregates |
| Usability | Responsive layout, dark mode, loading/empty/error states, inline validation |
| Maintainability | Layered architecture, migrations, automated tests, CI |
| Portability | Docker Compose; SQLite for tests; configurable LLM provider |

# 6. System architecture

![Architecture](images/architecture.png){width=95%}

**Layers.** (1) React SPA (pages, Zustand stores for auth/toasts, API client, Recharts). (2) FastAPI REST API with routers, Pydantic schemas, services and SQLAlchemy models. (3) MySQL with Alembic migrations. (4) AI layer: `assistant.py` orchestrates period detection, tool calls (`tools.py`), retrieval (`rag.py`) and the LLM client (`llm.py`). (5) Integrations: MCP server, n8n webhook, OpenClaw skill.

**Request flow (AI chat).** Browser -> `POST /api/ai/chat` (JWT) -> detect month -> `get_expense_summary`, `get_monthly_budget`, `get_category_breakdown` (all filtered by user id) -> BM25 retrieval over knowledge base and user's transactions -> grounded prompt -> Gemini/OpenAI-compatible LLM (or demo engine) -> reply stored in `ai_messages` with retrieval trace.

# 7. Database design

![ER diagram](images/er_diagram.png){width=100%}

Nine tables: `users`, `categories`, `income_transactions`, `expense_transactions`, `budgets`, `notifications`, `ai_conversations`, `ai_messages`, `revoked_tokens`. Money uses `DECIMAL(12,2)`. All user-owned tables carry `user_id` with `ON DELETE CASCADE`; most carry `created_at/updated_at`. Indexes: `(user_id,date)` on transactions, unique `(user_id,year,month,category_id)` on budgets, unique `email` and `jti`. The generated MySQL DDL is in `docs/mysql_schema.sql`; the migration is `backend/alembic/versions/0001_initial_schema.py`.

# 8. Module descriptions

| Module | Backend | Frontend |
|---|---|---|
| Authentication | `routers/auth.py`, `security.py`, `deps.py` | `pages/Auth.jsx`, `ProtectedRoute`, `store/auth.js` |
| Dashboard | `routers/analytics.py`, `services/finance.py` | `pages/Dashboard.jsx` |
| Income | `routers/income.py` | `pages/Income.jsx` |
| Expenses | `routers/expenses.py`, `categories.py` | `pages/Expenses.jsx` |
| Budgets and alerts | `routers/budgets.py`, `services/alerts.py`, `notifications.py` | `pages/Budgets.jsx`, notification bell |
| Analytics and reports | `analytics.py`, `reports.py` | `pages/Analytics.jsx` |
| AI assistant | `routers/ai.py`, `services/assistant.py, rag.py, llm.py, tools.py` | `pages/Assistant.jsx` |
| Profile and settings | `routers/profile.py`, `integrations.py` | `pages/Profile.jsx` |

# 9. API documentation

44 endpoints are documented in `docs/API_DOCUMENTATION.md` and, interactively, in Swagger UI (`/docs`). Validation errors return HTTP 422 with `{detail, errors[]}`; ownership failures return 404; duplicates 409; AI provider failures 502.

# 10. AI integration explained

| Component | Where used | What it produces | How validated |
|---|---|---|---|
| LLM (Gemini / OpenAI-compatible) | `services/llm.py` | Natural-language analysis and advice | Mocked-HTTP test of request/response; error path returns 502 without key leakage; **live call must be verified by the student with their key** |
| RAG | `services/rag.py` | Top knowledge chunks + user's relevant transactions + readable trace | Ranking, isolation and fallback tests |
| MCP server | `mcp_server/server.py` | Three read-only tools over stdio, bound to one user token | Real stdio client test: list tools, user-scoped data, invalid token refused |
| n8n | `integrations/n8n/budget_alert_workflow.json`, `services/alerts.py` | Email alert on warning/exceeded | Local HTTP receiver test of payload and secret header; JSON consistency check; **import and email delivery must be verified in the student's n8n** |
| OpenClaw | `integrations/openclaw/smartspend/SKILL.md`, `/api/integrations/openclaw/summary` | Chat-friendly summary, budget status, expense logging via REST | Endpoint tested; **skill loading not verified (no OpenClaw installed in build environment)** |
| Demo mode | `assistant.demo_answer` | Deterministic analysis from real data without API | Test; clearly labelled in UI; used only when no real provider is configured |

# 11. Installation guide

See `README.md`. Docker: copy `.env.example` to `.env`, edit secrets, run `docker compose up --build`, optionally seed demo data. Manual: create MySQL database, `pip install -r backend/requirements.txt`, `alembic upgrade head`, `uvicorn app.main:app`, then `npm install && npm run dev` in `frontend`.

# 12. Testing report

Executed on 5 December 2026 in the development environment (Python 3.12, Node 22).

| Suite | Tool | Result |
|---|---|---|
| Backend unit/integration | pytest | **40 passed, 0 failed (SQLite and MySQL 8)** |
| Frontend | Vitest + Testing Library | **16 passed, 0 failed** (2 files) |
| Browser E2E | Playwright (Chromium) against live API on MySQL + Vite | **16 / 16 checks passed** |
| Production build | `vite build` | Success |
| Migration | Alembic up / down / up on SQLite **and real MySQL 8.0** | Success |
| Live server smoke | uvicorn + curl | Health, login, dashboard, AI analyze, `/docs`, OpenAPI (44 endpoints) OK |

Backend tests cover registration, duplicate email, weak password, login, invalid login (same message for unknown user), protected routes, logout revocation, password hashing, expense create/validation/update/delete/search/filter/pagination, income CRUD, user data isolation (expenses, income, budgets, AI conversations, RAG, MCP), budget calculation and status, overall budget, duplicate budgets, alert de-duplication, n8n payload, dashboard calculations, weekly/monthly analytics, CSV export and formula-injection protection, AI demo mode, Gemini request construction (mocked HTTP), AI error handling (502, key not leaked), RAG retrieval, MCP over stdio, OpenClaw summary, profile and password change.

**Not tested in the build environment:** Docker image build and `docker compose up`, live Gemini API, n8n execution, OpenClaw execution. Verification steps: `docs/SETUP_EXTERNAL_SERVICES.md`. Raw outputs: `docs/test_results/`.

# 13. Deployment guide

See `docs/DEPLOYMENT.md`: Docker Compose locally, a single-VM cloud deployment with HTTPS, managed-service alternatives, GitHub Actions CI, and a production hardening checklist.

# 14. User interface

![Dashboard](images/ui_dashboard.png){width=95%}

![AI assistant](images/ui_ai.png){width=90%}

# 15. Limitations and future scope

**Limitations.** JWT stored in browser storage; no refresh tokens, 2FA, e-mail verification or rate limiting; BM25 retrieval is lexical; single currency per user (no conversion); no bank/SMS import; no recurring transactions; n8n/OpenClaw/live-LLM/Docker/MySQL paths need verification on the student's machine.

**Future scope.** Receipt OCR, recurring transactions, bank/UPI statement import, embedding-based retrieval with a vector store, forecasting, savings goals, multi-currency conversion, mobile app, refresh-token and HttpOnly cookie auth, role-based admin, rate limiting.

# 16. Conclusion

SmartSpend AI delivers a complete, secure and tested expense-management platform with transparent, data-grounded AI features. The layered design lets the same finance tools power the REST API, the assistant, the MCP server and automation integrations.

# 17. AI usage declaration

The initial scaffold of this project was generated with the help of Claude (Anthropic) from the project brief. The detailed AI Usage Log (`docs/AI_USAGE_LOG.md`) must be completed by the student with genuine entries, modifications and validation before submission.

\newpage

# Appendix A: Viva questions

See `docs/VIVA_QUESTIONS.md` (35 questions with answers).

# Appendix B: Demonstration script

See `docs/DEMO_SCRIPT.md`.
