# Demonstration script (~8 minutes)

**Setup before demo:** `docker compose up --build`, `docker compose exec backend python -m scripts.seed_demo`, `.env` with Gemini key (or show demo mode), n8n running with workflow active (optional). Open :5173, :8000/docs.

1. **Intro (30s)** - problem, stack diagram (`docs/images/architecture.png`).
2. **Auth (45s)** - register a new user (show weak-password validation), log out, log in as demo. Show Swagger `/docs` with Authorize.
3. **Dashboard (60s)** - cards, category donut, 6-month chart, budget bars, recent transactions; switch month; toggle dark mode.
4. **Expenses (90s)** - add "Demo coffee 180 UPI" in Food & Dining; search, filter by category/date, sort, paginate; edit amount; delete with confirm.
5. **Income (30s)** - add a bonus; show totals.
6. **Budgets & alerts (90s)** - set Food budget close to current spend, add an expense crossing 80% then 100%; show alert banner and bell notification; (optional) show email from n8n.
7. **Analytics (45s)** - weekly/monthly charts, category range, **Export CSV**, open file.
8. **AI assistant (120s)** - ask "Analyze my spending", "Where am I overspending?", "How much did I spend last month?"; open "How was this answered?" to show tools + RAG trace; mention demo vs live badge.
9. **Integrations (60s)** - Profile page integration status + "Send test alert to n8n"; show `mcp_server` in MCP Inspector listing 3 tools; show OpenClaw skill file.
10. **Engineering (45s)** - run `pytest -q` (40 passed) and `npm test` (16 passed), show GitHub Actions workflow and Alembic migration.
11. **Close (15s)** - limitations & future scope.
