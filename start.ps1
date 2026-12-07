<#
 SmartSpend AI - one-command launcher (Windows 11 PowerShell 5.1 / 7+)

   .\start.ps1                 first run installs everything, then opens http://localhost:8000
   .\start.ps1 -Dev            hot-reload mode (backend :8000 + Vite :5173)
   .\start.ps1 -Database mysql force MySQL   |  -Database sqlite force SQLite  |  default: auto
   .\start.ps1 -Test           run all automated tests and exit
   .\start.ps1 -NoBrowser -Rebuild -NoDemo -Port 8000
#>
[CmdletBinding()]
param(
  [switch]$Dev, [switch]$Test, [switch]$NoBrowser, [switch]$Rebuild, [switch]$NoDemo,
  [ValidateSet('auto', 'mysql', 'sqlite')][string]$Database = 'auto',
  [int]$Port = 8000
)
$ErrorActionPreference = 'Continue'   # native tools write warnings to stderr; we check exit codes ourselves
$Root     = $PSScriptRoot
$Backend  = Join-Path $Root 'backend'
$Frontend = Join-Path $Root 'frontend'
$IsWin    = ($env:OS -eq 'Windows_NT')
$Url      = "http://localhost:$Port"

function Step($m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok($m)   { Write-Host "    OK  $m" -ForegroundColor Green }
function Warn($m) { Write-Host "    !!  $m" -ForegroundColor Yellow }
function Fail($m) { Write-Host "`nERROR: $m" -ForegroundColor Red; exit 1 }
function Check($what) { if ($LASTEXITCODE -ne 0) { Fail "$what failed (exit code $LASTEXITCODE). Scroll up for the reason." } }

Write-Host "`n  SmartSpend AI - AI-Based Personal Expense Tracker" -ForegroundColor Magenta

# ---------- 1. prerequisites ----------
Step 'Checking Python and Node.js'
$py = $null
foreach ($c in @('python', 'python3', 'py')) {
  $cmd = Get-Command $c -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -notlike '*WindowsApps*') {
    $v = & $c -c "import sys;print('%d.%d' % sys.version_info[:2])" 2>$null
    if ($LASTEXITCODE -eq 0 -and [version]$v -ge [version]'3.10') { $py = $c; Ok "Python $v ($c)"; break }
  }
}
if (-not $py) { Fail 'Python 3.10+ not found. Install from https://www.python.org/downloads/ (tick "Add python.exe to PATH") and run again.' }
$node = Get-Command node -ErrorAction SilentlyContinue
$npm  = Get-Command npm  -ErrorAction SilentlyContinue
if (-not $node -or -not $npm) { Fail 'Node.js not found. Install the LTS version from https://nodejs.org and run again.' }
Ok "Node $(node --version), npm $(npm --version)"

# ---------- 2. virtual environment ----------
Step 'Preparing Python virtual environment (.venv)'
$Venv   = Join-Path $Root '.venv'
$VenvPy = if ($IsWin) { Join-Path $Venv 'Scripts\python.exe' } else { Join-Path $Venv 'bin/python' }
if (-not (Test-Path $VenvPy)) {
  & $py -m venv $Venv; Check 'Creating the virtual environment'
  Ok 'Created .venv'
} else { Ok 'Using existing .venv' }

$reqFile = Join-Path $Backend 'requirements-dev.txt'
$reqHash = (Get-FileHash (Join-Path $Backend 'requirements.txt')).Hash + (Get-FileHash $reqFile).Hash
$marker  = Join-Path $Venv '.smartspend-deps'
if ((-not (Test-Path $marker)) -or ((Get-Content $marker -Raw).Trim() -ne $reqHash)) {
  Write-Host '    Installing backend dependencies (first run takes a minute)...'
  & $VenvPy -m pip install --disable-pip-version-check -q --upgrade pip
  & $VenvPy -m pip install --disable-pip-version-check -q -r $reqFile; Check 'pip install'
  Set-Content -Path $marker -Value $reqHash
  Ok 'Backend dependencies installed'
} else { Ok 'Backend dependencies up to date' }

# ---------- 3. .env ----------
Step 'Checking configuration (.env)'
$envFile = Join-Path $Root '.env'
if (-not (Test-Path $envFile)) {
  Copy-Item (Join-Path $Root '.env.example') $envFile
  $secret = & $VenvPy -c "import secrets;print(secrets.token_urlsafe(48))"
  $txt = (Get-Content $envFile -Raw) -replace '(?m)^SECRET_KEY=.*$', "SECRET_KEY=$secret"
  Set-Content -Path $envFile -Value $txt -NoNewline
  Ok 'Created .env with a freshly generated SECRET_KEY'
} else { Ok '.env found' }
$envText = Get-Content $envFile -Raw
if ($envText -match '(?m)^LLM_PROVIDER=gemini' -and $envText -match '(?m)^GEMINI_API_KEY=\s*$') {
  Warn 'LLM_PROVIDER=gemini but GEMINI_API_KEY is empty -> AI runs in DEMO mode until you add the key.'
}

# ---------- 4. database ----------
Step 'Selecting database'
Push-Location $Backend
$dbKind = $Database
if ($Database -eq 'auto') { $dbKind = (& $VenvPy -m scripts.db_check 2>$null | Select-Object -Last 1) }
if ($dbKind -eq 'sqlite') {
  if ($Database -eq 'auto') { Warn 'MySQL not reachable with the values in .env -> using zero-setup SQLite (backend\smartspend.db).' }
  if (-not $env:DATABASE_URL) { $env:DATABASE_URL = 'sqlite:///./smartspend.db' }
  Ok 'Database: SQLite'
} else {
  Ok 'Database: MySQL (from .env)'
}
& $VenvPy -m alembic upgrade head 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
  & $VenvPy -m alembic upgrade head
  Pop-Location
  Fail 'Database migration failed. For MySQL check MYSQL_* in .env and that the database exists; or run .\start.ps1 -Database sqlite'
}
Ok 'Migrations applied (alembic upgrade head)'
if (-not $NoDemo) {
  & $VenvPy -m scripts.seed_demo; Check 'Seeding demo data'
}
Pop-Location

# ---------- 5. frontend ----------
Step 'Preparing frontend'
Push-Location $Frontend
$lockHash = (Get-FileHash 'package-lock.json').Hash + (Get-FileHash 'package.json').Hash
$nmMarker = Join-Path 'node_modules' '.smartspend-deps'
if ((-not (Test-Path $nmMarker)) -or ((Get-Content $nmMarker -Raw).Trim() -ne $lockHash)) {
  Write-Host '    Installing frontend packages (first run takes a minute)...'
  npm install --no-audit --no-fund --loglevel=error; Check 'npm install'
  Set-Content -Path $nmMarker -Value $lockHash
  Ok 'Frontend packages installed'
} else { Ok 'Frontend packages up to date' }

if ($Test) {
  Pop-Location
  Step 'Running backend tests'
  Push-Location $Backend; Remove-Item Env:\DATABASE_URL -ErrorAction SilentlyContinue
  & $VenvPy -m pytest -q -p no:logging; $b = $LASTEXITCODE; Pop-Location
  Step 'Running frontend tests'
  Push-Location $Frontend; npm test; $f = $LASTEXITCODE; Pop-Location
  if ($b -eq 0 -and $f -eq 0) { Write-Host "`nAll tests passed." -ForegroundColor Green; exit 0 } else { Fail 'Some tests failed.' }
}

if (-not $Dev) {
  $dist = Join-Path $Frontend 'dist\index.html'
  $newest = Get-ChildItem -Path 'src', 'index.html', 'package.json', 'tailwind.config.js', 'vite.config.js' -Recurse -File |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($Rebuild -or -not (Test-Path $dist) -or ($newest.LastWriteTime -gt (Get-Item $dist).LastWriteTime)) {
    Write-Host '    Building production frontend...'
    npm run build 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { npm run build; Pop-Location; Fail 'Frontend build failed.' }
    Ok 'Frontend built'
  } else { Ok 'Frontend build is current' }
}
Pop-Location

# ---------- 6. port check ----------
try {
  $t = New-Object System.Net.Sockets.TcpClient; $t.Connect('127.0.0.1', $Port); $t.Close()
  Fail "Port $Port is already in use. Close the other program or run: .\start.ps1 -Port 8010"
} catch [System.Net.Sockets.SocketException] { }

# ---------- 7. start ----------
Step 'Starting SmartSpend AI'
Write-Host "    App      : $(if ($Dev) { 'http://localhost:5173' } else { $Url })" -ForegroundColor White
Write-Host "    API docs : $Url/docs" -ForegroundColor White
if (-not $NoDemo) { Write-Host '    Login    : demo@smartspend.ai  /  Demo@12345   (or register a new account)' -ForegroundColor White }
Write-Host '    Stop     : press Ctrl+C in this window' -ForegroundColor White

$openUrl = if ($Dev) { 'http://localhost:5173' } else { $Url }
if (-not $NoBrowser) {
  Start-Job -ArgumentList $Url, $openUrl -ScriptBlock {
    param($health, $open)
    for ($i = 0; $i -lt 60; $i++) {
      try { Invoke-WebRequest "$health/api/health" -UseBasicParsing -TimeoutSec 2 | Out-Null; Start-Process $open; break } catch { Start-Sleep -Seconds 1 }
    }
  } | Out-Null
}
if ($Dev) {
  $viteCmd = "Set-Location '$Frontend'; npm run dev"
  Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList '-NoExit', '-Command', $viteCmd | Out-Null
}
Push-Location $Backend
if ($Dev) { & $VenvPy -m uvicorn app.main:app --host 127.0.0.1 --port $Port --reload }
else      { & $VenvPy -m uvicorn app.main:app --host 127.0.0.1 --port $Port }
Pop-Location
