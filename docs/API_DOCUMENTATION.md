# API documentation

Interactive Swagger UI: `http://localhost:8000/docs` - ReDoc: `/redoc` - raw spec: `/openapi.json`.

Errors: `401` bad/missing token, `404` record missing *or owned by another user*, `409` duplicates, `422` validation (`{detail, errors:[{field,message}]}`), `502` AI provider failure.

Total endpoints: **44**

| Module | Method | Path | Auth | Summary |
|---|---|---|---|---|
| AI Financial Assistant | POST | `/api/ai/analyze` | JWT | Analyze |
| AI Financial Assistant | POST | `/api/ai/chat` | JWT | Chat |
| AI Financial Assistant | GET | `/api/ai/conversations` | JWT | Conversations |
| AI Financial Assistant | DELETE | `/api/ai/conversations/{cid}` | JWT | Delete Conversation |
| AI Financial Assistant | GET | `/api/ai/conversations/{cid}/messages` | JWT | Messages |
| AI Financial Assistant | GET | `/api/ai/status` | JWT | Ai Status |
| Dashboard & Analytics | GET | `/api/analytics/categories` | JWT | Categories |
| Dashboard & Analytics | GET | `/api/analytics/dashboard` | JWT | Dashboard |
| Dashboard & Analytics | GET | `/api/analytics/monthly` | JWT | Monthly |
| Dashboard & Analytics | GET | `/api/analytics/weekly` | JWT | Weekly |
| Authentication | POST | `/api/auth/login` | Public | Login |
| Authentication | POST | `/api/auth/logout` | JWT | Logout |
| Authentication | GET | `/api/auth/me` | JWT | Me |
| Authentication | POST | `/api/auth/register` | Public | Register |
| Authentication | POST | `/api/auth/token` | Public | OAuth2 form login (used by Swagger 'Authorize') |
| Budgets | POST | `/api/budgets` | JWT | Create Budget |
| Budgets | GET | `/api/budgets` | JWT | List Budgets |
| Budgets | PUT | `/api/budgets/{budget_id}` | JWT | Update Budget |
| Budgets | DELETE | `/api/budgets/{budget_id}` | JWT | Delete Budget |
| Categories | GET | `/api/categories` | JWT | List Categories |
| Categories | POST | `/api/categories` | JWT | Create Category |
| Categories | DELETE | `/api/categories/{category_id}` | JWT | Delete Category |
| Expenses | POST | `/api/expenses` | JWT | Create Expense |
| Expenses | GET | `/api/expenses` | JWT | List Expenses |
| Expenses | GET | `/api/expenses/{expense_id}` | JWT | Get Expense |
| Expenses | PUT | `/api/expenses/{expense_id}` | JWT | Update Expense |
| Expenses | DELETE | `/api/expenses/{expense_id}` | JWT | Delete Expense |
| System | GET | `/api/health` | Public | Health |
| Income | POST | `/api/income` | JWT | Create Income |
| Income | GET | `/api/income` | JWT | List Income |
| Income | GET | `/api/income/{income_id}` | JWT | Get Income |
| Income | PUT | `/api/income/{income_id}` | JWT | Update Income |
| Income | DELETE | `/api/income/{income_id}` | JWT | Delete Income |
| Integrations (n8n, OpenClaw, MCP) | POST | `/api/integrations/n8n/test` | JWT | N8N Test |
| Integrations (n8n, OpenClaw, MCP) | GET | `/api/integrations/openclaw/summary` | JWT | Openclaw Summary |
| Integrations (n8n, OpenClaw, MCP) | GET | `/api/integrations/status` | JWT | Status  |
| Notifications | GET | `/api/notifications` | JWT | List Notifications |
| Notifications | POST | `/api/notifications/read-all` | JWT | Mark All Read |
| Notifications | POST | `/api/notifications/{nid}/read` | JWT | Mark Read |
| Profile & Settings | GET | `/api/profile` | JWT | Get Profile |
| Profile & Settings | PUT | `/api/profile` | JWT | Update Profile |
| Profile & Settings | DELETE | `/api/profile` | JWT | Delete Account |
| Profile & Settings | POST | `/api/profile/change-password` | JWT | Change Password |
| Reports | GET | `/api/reports/export.csv` | JWT | Export Csv |

## Example requests
```bash
curl -X POST localhost:8000/api/auth/register -H 'content-type: application/json' -d '{"email":"me@x.com","password":"Passw0rd123","full_name":"Me"}'
curl -X POST localhost:8000/api/expenses -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{"amount":250.5,"date":"2026-12-05","description":"Lunch","category_id":1}'
curl 'localhost:8000/api/expenses?search=lunch&page=1&page_size=10&sort=amount_desc' -H "Authorization: Bearer $TOKEN"
curl -X POST localhost:8000/api/ai/chat -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{"message":"Where am I overspending?"}'
```
