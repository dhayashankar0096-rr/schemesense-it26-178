# One-click local launcher for IT26-178 SchemeSense (Windows PowerShell)
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $Root "backend"
$FrontendDir = Join-Path $Root "frontend"
$Py = Join-Path $BackendDir ".venv\Scripts\python.exe"

Write-Host "Starting SchemeSense API (FastAPI) on http://localhost:8010 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BackendDir'; & '$Py' -m uvicorn app.main:app --host 0.0.0.0 --port 8010 --reload"

Write-Host "Starting SchemeSense Web & Mobile PWA (React + Vite) on http://localhost:5173 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FrontendDir'; npm run dev"

Write-Host "`nReady!" -ForegroundColor Yellow
Write-Host "  Laptop URL:  http://localhost:5173"
Write-Host "  API Docs:    http://localhost:8010/docs"
Write-Host "  Mobile Test: Open http://<YOUR-PC-LAN-IP>:5173 on your phone on the same Wi-Fi!"
