# SmartSpend AI - AI-Based Personal Expense Tracker

Full-stack project for **JD CAP Winter School 2026, Annexure A, Activity 1** (End-to-end technology project with AI integration).

**Stack:** React + Vite + Tailwind + Zustand + Recharts | FastAPI + SQLAlchemy + Pydantic + JWT | MySQL + Alembic | Gemini/OpenAI-compatible LLM + RAG + MCP + n8n + OpenClaw | Docker Compose + GitHub Actions + Pytest + Vitest.

## Quick start (Windows 11 - one command)
Prerequisites: **Python 3.10+** (tick "Add to PATH") and **Node.js LTS**. Nothing else.

```powershell
cd smartspend-ai
.\start.ps1          # or double-click start.bat
```
The script creates `.venv`, installs backend + frontend packages, generates `.env` with a random `SECRET_KEY`, picks the database, runs migrations, loads demo data, builds the frontend, starts the server and **opens http://localhost:8000** in your browser.

- Login: `demo@smartspend.ai` / `Demo@12345` (or register a new account)
- API docs (Swagger): http://localhost:8000/docs
- **Database:** automatic. If MySQL from `.env` is reachable it is used; otherwise it falls back to SQLite so the app always starts. Force with `-Database mysql` / `-Database sqlite`.
- **AI:** works immediately in labelled *demo mode*. For real Gemini: edit `.env` -> `LLM_PROVIDER=gemini`, `GEMINI_API_KEY=<your key>` and restart the script.
- In VS Code: `Ctrl+Shift+B` runs the same script (task "Run SmartSpend AI").
- Other switches: `-Dev` (hot reload, frontend on :5173), `-Test` (all tests), `-Port 8010`, `-Rebuild`, `-NoDemo`, `-NoBrowser`.
- If PowerShell blocks scripts: use `start.bat`, or `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
Details & troubleshooting: `docs/WINDOWS_POWERSHELL.md`. Fix history: `docs/FIX_REPORT.md`.

## Quick start (Docker alternative)
```bash
cp .env.example .env            # then edit SECRET_KEY + MySQL passwords (and GEMINI_API_KEY for live AI)
docker compose up --build       # MySQL -> migrations -> API (8000) -> frontend (5173)
docker compose exec backend python -m scripts.seed_demo
```
Open http://localhost:5173. Optional n8n: `docker compose --profile automation up -d`.

## Run without Docker
Backend (needs a MySQL database matching `.env`, or set `DATABASE_URL=sqlite:///./dev.db` for a quick start):
```bash
cd backend && python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp ../.env.example ../.env       # edit values
alembic upgrade head
python -m scripts.seed_demo      # optional
uvicorn app.main:app --reload --port 8000
```
Frontend:
```bash
cd frontend && npm install && npm run dev      # http://localhost:5173 (proxies /api to :8000)
```

## Tests
```bash
cd backend && pytest -v          # 40 tests (SQLite in-memory; includes real MCP stdio + webhook HTTP tests)
cd frontend && npm test          # 16 tests (Vitest + Testing Library)
```
Recorded results: `docs/test_results/`.

## Where to put your API keys
| What | Where |
|---|---|
| Gemini API key | `.env` -> `GEMINI_API_KEY=` and set `LLM_PROVIDER=gemini` |
| MySQL credentials | `.env` -> `MYSQL_*` |
| JWT secret | `.env` -> `SECRET_KEY` |
| n8n webhook URL + secret | `.env` -> `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` |
No key = **demo mode** (clearly labelled in the UI; answers are computed from your real data).

## Project layout
```
backend/app/{routers,services,models.py,schemas.py,security.py,deps.py,config.py}
backend/app/services/{finance,alerts,tools,rag,llm,assistant}.py   # business + AI logic
backend/app/data/knowledge/*.md                                      # RAG knowledge base
backend/mcp_server/server.py                                         # MCP server
backend/alembic/                                                     # migrations
backend/tests/                                                       # pytest
frontend/src/{pages,components,store,api,utils,test}
integrations/n8n/budget_alert_workflow.json   integrations/openclaw/smartspend/SKILL.md
docs/   .github/workflows/ci.yml   docker-compose.yml   .env.example
```
Documentation index: `docs/` (report, setup of external services, deployment, viva, demo script, AI usage log, commit plan).
