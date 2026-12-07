---
name: smartspend
description: Read the user's SmartSpend AI expense summary, budgets and add expenses by calling the SmartSpend REST API.
metadata: {"openclaw": {"requires": {"bins": ["curl"]}}}
---

# SmartSpend AI skill

Use this skill when the user asks about their spending, budget status, savings or wants to log an expense
("how much did I spend this month?", "am I over budget?", "add 250 for lunch").

## Configuration (environment of the OpenClaw gateway)

- `SMARTSPEND_URL`   - base URL of the backend, e.g. `http://localhost:8000`
- `SMARTSPEND_TOKEN` - a SmartSpend JWT. Get one with:
  `curl -s -X POST $SMARTSPEND_URL/api/auth/login -H 'content-type: application/json' -d '{"email":"...","password":"..."}'`
  and copy `access_token`. Tokens expire (default 60 min); log in again when you receive HTTP 401.

Never print the token to the user. Only the authenticated user's own data is reachable with it.

## Actions

### 1. Monthly summary (plain text, chat-friendly)
Use `exec` to run:
```bash
curl -s "$SMARTSPEND_URL/api/integrations/openclaw/summary" -H "Authorization: Bearer $SMARTSPEND_TOKEN"
```
Reply with the returned text. If any budget line says `warning` or `exceeded`, highlight it.

### 2. Budget status as JSON
```bash
curl -s "$SMARTSPEND_URL/api/budgets" -H "Authorization: Bearer $SMARTSPEND_TOKEN"
```

### 3. Log an expense
Ask the user for amount and description if missing, then:
```bash
curl -s -X POST "$SMARTSPEND_URL/api/expenses" \
  -H "Authorization: Bearer $SMARTSPEND_TOKEN" -H "content-type: application/json" \
  -d '{"amount": 250, "date": "YYYY-MM-DD", "description": "Lunch"}'
```
Use today's date. Confirm the saved amount and description back to the user.

### 4. Ask the AI assistant
```bash
curl -s -X POST "$SMARTSPEND_URL/api/ai/chat" -H "Authorization: Bearer $SMARTSPEND_TOKEN" \
  -H "content-type: application/json" -d '{"message": "<the user question>"}'
```
Return `reply.content`.

## Rules
- Do not modify or delete data unless the user explicitly asks.
- If the API returns an error, tell the user the `detail` message and stop.
