# Viva questions and answers (35)

## Project & design
1. **What problem does SmartSpend AI solve?** People lose track of spending; the app records income/expenses, enforces budgets with alerts, shows analytics and an AI assistant that explains their own data.
2. **Why FastAPI?** Async-capable, automatic OpenAPI/Swagger, Pydantic validation, type hints, high performance.
3. **Why React + Vite?** Component model, fast dev server/builds; Vite replaces slow CRA tooling.
4. **Why MySQL and Alembic?** Relational data with foreign keys/transactions fits finance; Alembic gives versioned, reversible schema changes.
5. **Explain the architecture.** React SPA -> REST API (routers -> services -> SQLAlchemy) -> MySQL; AI service sits beside the API using shared finance tools, RAG and an LLM; n8n/OpenClaw/MCP are integrations around the same tools/API.
6. **Why separate routers, services, schemas, models?** Separation of concerns: HTTP layer vs business logic vs validation vs persistence; makes testing and reuse (tools used by REST, AI, MCP) easy.

## Security
7. **How are passwords stored?** bcrypt with per-password salt; only the hash is saved; 8-72 chars with a letter and digit enforced.
8. **How does JWT auth work?** Login returns a signed HS256 token (sub=user id, exp, jti). Clients send `Authorization: Bearer`. The server verifies signature/expiry and loads the user on every request.
9. **How does logout work with stateless JWTs?** The token's `jti` is stored in `revoked_tokens`; every request checks it.
10. **How do you prevent users seeing each other's data?** Every query filters `user_id = current_user.id`; foreign records return 404 (not 403) so existence isn't leaked; categories referenced in forms are ownership-checked; tests `test_user_data_isolation` and RAG/MCP isolation tests prove it.
11. **Why the same error for wrong email and wrong password?** Prevents user enumeration.
12. **What about SQL injection?** SQLAlchemy uses bound parameters; no string-built SQL.
13. **XSS?** React escapes text; the markdown renderer handles only bold/bullets as React nodes, never `dangerouslySetInnerHTML`.
14. **CSV injection?** Cells starting with `= + - @` are prefixed with `'` (tested).
15. **Prompt injection?** The system prompt tells the model to treat transaction text as untrusted data; the model has no write tools; context is built only from the user's own rows.
16. **Where are secrets kept?** Environment variables (`.env`, git-ignored); `.env.example` documents them; the API never echoes keys (tested).
17. **Limitations of your security?** No rate limiting/2FA/refresh tokens, JWT in localStorage (XSS risk) - listed as future work.

## Database
18. **List the tables.** users, categories, income_transactions, expense_transactions, budgets, notifications, ai_conversations, ai_messages, revoked_tokens.
19. **Why Numeric(12,2) for money?** Avoids floating-point rounding errors.
20. **Which indexes and why?** (user_id,date) on transactions for range queries; unique (user,year,month,category) on budgets; user_id indexes for ownership filters.
21. **How is an overall budget represented?** `category_id` NULL. Because MySQL treats NULLs as distinct in unique indexes, the API also checks duplicates explicitly.
22. **What happens when a user is deleted?** `ON DELETE CASCADE` removes all their data.

## Features
23. **How is budget status computed?** spent = SUM(expenses in month [and category]); percent = spent/limit*100; ok < threshold <= warning < 100 <= exceeded.
24. **How do alerts avoid spamming?** One notification per (budget, level); webhook fires only when a notification is created.
25. **How is pagination implemented?** `page`/`page_size` with OFFSET/LIMIT plus `total`, `pages` and `total_amount` for the filter.
26. **How does the dashboard compute savings?** income - expenses for the month; rate = savings/income.
27. **What happens if n8n is down?** `send_n8n` catches errors; the expense still saves and an in-app notification is created (tested).

## AI
28. **Explain the AI pipeline.** Detect period from question -> call tools (summary, budgets, category breakdown) -> RAG retrieval -> build grounded prompt -> LLM -> store answer with trace.
29. **What is RAG and where is it here?** Retrieval-Augmented Generation: fetch relevant text and give it to the LLM. Here BM25 searches a finance knowledge base and the user's own transactions (`services/rag.py`).
30. **Why BM25, not embeddings?** Deterministic, offline, no extra service, explainable scores; embeddings could be added for semantic matching.
31. **What is MCP?** Model Context Protocol: a standard for exposing tools/data to AI clients. Our server exposes three read-only tools bound to one authenticated user.
32. **How does demo mode differ from real AI?** Demo mode computes a templated analysis from real data without an API; with a key the same context goes to Gemini. The UI labels which is active; failures surface as HTTP 502 and never silently fall back once a real provider is configured.
33. **How do you reduce hallucination?** Grounded numbers in the prompt, "use only CONTEXT" rule, temperature 0.4, short answers, transparent trace.
34. **What do n8n and OpenClaw add?** n8n automates multi-channel alerts without code in the API; OpenClaw lets a personal chat agent query/log expenses through a skill.
35. **What did you not verify?** Live Gemini calls, MySQL/Docker runtime, n8n import and OpenClaw execution in the build environment; steps to verify are in `SETUP_EXTERNAL_SERVICES.md`.
