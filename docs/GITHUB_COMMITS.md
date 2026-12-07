# Suggested commit sequence (make these genuine commits as you work - do not fake history)

1. `chore: initialise repo with .gitignore, README skeleton, .env.example`
2. `feat(db): SQLAlchemy models and initial Alembic migration`
3. `feat(auth): registration, login, JWT, logout token revocation`
4. `feat(api): categories, income and expense CRUD with pagination and filters`
5. `feat(budget): monthly/category budgets, progress and threshold notifications`
6. `feat(analytics): dashboard summary, weekly/monthly trends, CSV export`
7. `test(backend): auth, CRUD, budget, analytics, isolation tests`
8. `feat(frontend): Vite + Tailwind scaffold, routing, auth store, API client`
9. `feat(frontend): dashboard, income, expense pages with validation`
10. `feat(frontend): budgets, analytics, profile pages and dark mode`
11. `feat(ai): LLM provider abstraction, RAG knowledge base, assistant endpoint`
12. `feat(ai): MCP server with read-only tools`
13. `feat(integrations): n8n budget alert workflow and OpenClaw skill`
14. `test(frontend): Vitest component and validation tests`
15. `ci: GitHub Actions pipeline`
16. `chore(docker): Dockerfiles and docker-compose`
17. `docs: report, viva questions, demo script, deployment guide`
Use feature branches + pull requests (`feature/ai-assistant` etc.) and meaningful messages.
