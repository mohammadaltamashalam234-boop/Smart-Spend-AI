# Run SmartSpend AI on Windows 11 (PowerShell, VS Code)

## FASTEST WAY (recommended)
```powershell
cd smartspend-ai
.\start.ps1        # or double-click start.bat
```
It installs everything, configures `.env`, selects MySQL (if reachable) or SQLite, migrates, seeds demo data, builds the UI, starts the server and opens http://localhost:8000. Stop with Ctrl+C. The manual steps below are only needed if you prefer to run each part yourself.


## 0. One-time: MySQL
Install MySQL 8 (MySQL Installer) or run only the DB in Docker Desktop. Then in `mysql -u root -p`:
```sql
CREATE DATABASE smartspend CHARACTER SET utf8mb4;
CREATE USER 'smartspend'@'localhost' IDENTIFIED BY 'YourStrongPassword1';
GRANT ALL ON smartspend.* TO 'smartspend'@'localhost';
```
(No MySQL? For a quick demo set `DATABASE_URL=sqlite:///./dev.db` in `.env`.)

## 1. Configure `.env` (project root `smartspend-ai\.env`)
```powershell
cd smartspend-ai
Copy-Item .env.example .env
notepad .env      # set SECRET_KEY, MYSQL_PASSWORD (same as above), MYSQL_HOST=localhost; optional GEMINI_API_KEY + LLM_PROVIDER=gemini
python -c "import secrets;print(secrets.token_urlsafe(48))"   # paste as SECRET_KEY
```

## 2. Backend (terminal 1)
```powershell
cd smartspend-ai\backend
# if activation is blocked:  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
..\.venv\Scripts\Activate.ps1          # or: .\.venv\Scripts\Activate.ps1 if the venv is inside backend
pip install -r requirements-dev.txt
alembic upgrade head
python -m scripts.seed_demo            # optional: demo@smartspend.ai / Demo@12345
uvicorn app.main:app --reload --port 8000
```
Swagger: http://localhost:8000/docs  -  health: http://localhost:8000/api/health

## 3. Frontend (terminal 2)
```powershell
cd smartspend-ai\frontend
npm install
npm run dev
```
App: http://localhost:5173

## 4. Tests
```powershell
cd smartspend-ai\backend;  pytest -v                  # 40 tests (SQLite)
$env:TEST_DATABASE_URL="mysql+pymysql://smartspend:YourStrongPassword1@localhost:3306/smartspend_test?charset=utf8mb4"; pytest -q   # same suite on MySQL (create DB smartspend_test first)
cd ..\frontend; npm test; npm run build
```

## 5. Docker alternative
```powershell
Copy-Item .env.example .env; docker compose up --build
```

## Common Windows problems
| Symptom | Fix |
|---|---|
| `Activate.ps1 cannot be loaded` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| Frontend shows "Cannot reach the server" | Backend not running on 8000; check terminal 1 |
| `Can't connect to MySQL` | MySQL service stopped (`services.msc` -> MySQL80) or wrong `MYSQL_*` in `.env` |
| `Access denied for user` | Password in `.env` differs from the one used in `CREATE USER` |
| AI badge says "Demo mode" | Set `LLM_PROVIDER=gemini` **and** `GEMINI_API_KEY`, restart backend; the AI page shows an amber warning explaining what is missing |
| Port in use | `netstat -ano \| findstr :8000` then `taskkill /PID <pid> /F` |
