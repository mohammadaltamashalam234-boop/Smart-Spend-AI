# Fix & verification report (session 2)

## Method
Re-verified the project instead of trusting the earlier report. Installed a **real MySQL 8.0.46 server**, ran migrations and the whole stack against it.

## Errors found and fixed
| # | Problem | Cause | Fix |
|---|---|---|---|
| 1 | `alembic downgrade` **failed on MySQL** (error 1553) although it passed on SQLite | Migration dropped indexes that MySQL foreign keys depend on before dropping tables | Downgrade now drops tables children-first (`alembic/versions/0001_initial_schema.py`) |
| 2 | Tests could only run on SQLite | `conftest.py` hard-coded the DB | New `TEST_DATABASE_URL` switch; suite now passes on MySQL too |
| 3 | Selecting Gemini without a key silently looked like normal demo | No explanation | `llm.config_warning()`, `warning` in `/api/ai/status`, amber banner in the AI page; replies stay labelled "Demo mode" |
| 4 | Windows: Vite proxy could fail with `ECONNREFUSED ::1:8000` | `localhost` resolves to IPv6 on Node 17+ | Proxy target changed to `127.0.0.1` (`frontend/vite.config.js`) |
| 5 | No test for expired / forged JWT | gap | `test_expired_and_tampered_tokens_rejected` |
| 6 | No test for missing API key | gap | `test_missing_gemini_key_is_reported_not_faked` |
Everything else passed unchanged; no tests were deleted or weakened.

## Files modified
`backend/alembic/versions/0001_initial_schema.py`, `backend/tests/conftest.py`, `backend/tests/test_auth.py`, `backend/tests/test_ai.py`, `backend/app/services/llm.py`, `backend/app/routers/ai.py`, `frontend/src/pages/Assistant.jsx`, `frontend/vite.config.js`, docs (README, WINDOWS_POWERSHELL, FIX_REPORT, report, deck).

## Tests actually executed (Linux sandbox, MySQL 8.0.46, Python 3.12, Node 22)
| Check | Result |
|---|---|
| Alembic upgrade / downgrade / upgrade on **MySQL** | OK, 10 tables |
| pytest on SQLite | **40 passed** |
| pytest on **MySQL** | **40 passed** |
| Vitest | **16 passed** |
| `vite build` | OK |
| Playwright browser E2E, FastAPI on **MySQL** + Vite | **16/16** (register-less login, expense add/edit/delete, income, budgets, CSV, AI chat with trace, dark mode, mobile menu, logout) |
| Persistence | Rows created in browser present in MySQL |
| MCP over stdio | passes (tests) |

## Still NOT verified (cannot be done in my sandbox)
- Windows 11 itself and your `.venv` (commands are written for it, not executed there).
- Docker / `docker compose up` (no Docker daemon here).
- Live Gemini call with a real key (request building + error paths are tested with mocked HTTP).
- n8n import/e-mail delivery; OpenClaw loading the skill; connecting MCP to a desktop client.

## External requirements
Gemini key (`GEMINI_API_KEY`, `LLM_PROVIDER=gemini`); MySQL credentials; for n8n: n8n instance + SMTP credential + `N8N_WEBHOOK_URL/SECRET`; for OpenClaw: OpenClaw install + `SMARTSPEND_URL/TOKEN`.

## Ready-to-run additions (session 3)
- `start.ps1` / `start.bat` / `.vscode/tasks.json`: one-command setup + launch (venv, deps, `.env` + random SECRET_KEY, DB auto-select MySQL/SQLite, migrations, demo seed, frontend build, server, browser).
- Backend now serves the built frontend on the same port (SPA fallback, path-traversal guard, unknown `/api/*` stays 404) -> one URL, no CORS, one process. Test: `test_spa_serving_fallback_and_traversal_guard`.
- `scripts/db_check.py` picks MySQL if reachable else SQLite.
- Verified by running `start.ps1` under PowerShell 7.4 on Linux from a clean state (no `.venv`, no `.env`, no DB, no build): success; second run (cached) starts in ~10 s; MySQL auto-detected; browser E2E 16/16 against the single-port app on MySQL; data persisted in MySQL.
- **Not executed on real Windows 11 / Windows PowerShell 5.1** (written to be compatible: no PS7-only syntax, explicit exit-code checks).
