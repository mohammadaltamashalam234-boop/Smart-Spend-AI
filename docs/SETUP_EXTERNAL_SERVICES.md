# Setting up and verifying the AI integrations

Status legend: **Verified here** = executed in the build environment. **You must verify** = needs your keys/accounts/software.

## A. Gemini / LLM
1. Create a key at https://aistudio.google.com/app/apikey.
2. In `.env`: `LLM_PROVIDER=gemini`, `GEMINI_API_KEY=<key>`, optionally `GEMINI_MODEL` (check Google's current model list; the default `gemini-2.5-flash` may be superseded).
3. Restart backend. The AI page badge changes from "Demo mode" to "Live: Google Gemini". Ask "Analyze my spending".
- **Verified here:** the request construction, header, grounded prompt (user's real totals + snippets) and response parsing against a mocked HTTP layer (`test_gemini_success_path_builds_grounded_prompt`); error handling returns HTTP 502 without leaking the key.
- **You must verify:** a real call with your key. If the answer shows "AI service unavailable", read the detail (401 = bad key, 404 = wrong model name, 429 = quota).
- Any OpenAI-compatible server works: `LLM_PROVIDER=openai`, `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` (e.g. Ollama `http://localhost:11434/v1`).

## B. RAG (works offline)
`app/services/rag.py`: BM25 over (1) 17 chunks from `app/data/knowledge/*.md` and (2) the *current user's* last-90-day transactions. Top hits plus live totals from the tools are placed in the prompt. The UI link "How was this answered?" shows the trace; the same trace is stored in `ai_messages.meta`.
- **Verified here:** retrieval ranking, per-user isolation, fallback to largest expenses (tests in `test_ai.py`).

## C. MCP server
```bash
# 1) get a token
TOKEN=$(curl -s -X POST localhost:8000/api/auth/login -H 'content-type: application/json' -d '{"email":"demo@smartspend.ai","password":"Demo@12345"}' | python -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
# 2) run / inspect
cd backend && SMARTSPEND_MCP_TOKEN=$TOKEN python -m mcp_server.server          # stdio server
SMARTSPEND_MCP_TOKEN=$TOKEN npx @modelcontextprotocol/inspector python -m mcp_server.server
```
Claude Desktop config example (`claude_desktop_config.json`):
```json
{"mcpServers":{"smartspend":{"command":"python","args":["-m","mcp_server.server"],"cwd":"/path/to/backend",
 "env":{"SMARTSPEND_MCP_TOKEN":"<jwt>","DATABASE_URL":"mysql+pymysql://user:pass@localhost:3306/smartspend"}}}}
```
Tools: `get_expense_summary`, `get_monthly_budget`, `get_category_breakdown` (read-only, no user-id parameter; token is validated on every call; revoked/expired token is refused).
- **Verified here:** server started over real stdio with the official MCP client; tool listing, data scoped to the token's user, invalid token rejected (`tests/test_mcp.py`).
- **You must verify:** connecting it to a desktop MCP client (Inspector/Claude Desktop).

## D. n8n budget alerts
1. `docker compose --profile automation up -d` (or install n8n yourself) -> http://localhost:5678.
2. Workflows -> Import from file -> `integrations/n8n/budget_alert_workflow.json`.
3. Open "Send Email" node, attach an SMTP credential (Gmail app password etc.) or replace with Telegram/Slack.
4. The IF node compares header `x-smartspend-secret` with env `SMARTSPEND_WEBHOOK_SECRET`; docker compose passes `N8N_WEBHOOK_SECRET` into it (and `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`). If you run n8n elsewhere, set the same variable or hard-code the secret in the node.
5. Activate the workflow. Copy the **Production URL** (`http://n8n:5678/webhook/smartspend-budget-alert` inside compose) into `.env` `N8N_WEBHOOK_URL`, set `N8N_WEBHOOK_SECRET`, restart backend.
6. Test: Profile page -> "Send test alert to n8n", or create a budget and exceed it.
- **Verified here:** workflow JSON is valid and internally consistent; the backend sends the real HTTP POST with secret header and the documented payload to a local receiver (`tests/test_n8n_http.py`); webhook failure never blocks saving an expense.
- **You must verify:** importing into your n8n version (node versions can differ; adjust if n8n reports an unknown node parameter) and email delivery.

Payload: `{event, level, user{id,name,email,currency}, budget{id,scope,period,limit,spent,percent_used,threshold}, message}`.

## E. OpenClaw
OpenClaw is a self-hosted agent that loads *skills* (a folder with `SKILL.md`). Our skill lets it call SmartSpend over REST.
```bash
cp -r integrations/openclaw/smartspend ~/.openclaw/workspace/skills/smartspend
openclaw skills list          # confirm it appears; then message your agent: "How is my budget this month?"
```
Set `SMARTSPEND_URL` and `SMARTSPEND_TOKEN` in the environment of the OpenClaw gateway (token from `/api/auth/login`).
- **Verified here:** the REST endpoint the skill uses (`GET /api/integrations/openclaw/summary`, auth required) is tested.
- **NOT verified (no OpenClaw installation here):** loading/executing the skill inside OpenClaw. Treat the integration as "ready to test"; its format follows OpenClaw's documented SKILL.md layout, but confirm with `openclaw skills check`.
