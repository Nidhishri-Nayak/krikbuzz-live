# Start backend – run from project root
# Usage: .\scripts\start_backend.ps1

Set-Location backend

# Activate venv if it exists
if (Test-Path "venv\Scripts\Activate.ps1") {
    . venv\Scripts\Activate.ps1
}

# Copy .env if not exists
if (-not (Test-Path ".env")) {
    Copy-Item "..\\.env.example" ".env"
    Write-Host "Copied .env.example to backend/.env – edit it with your settings"
}

Write-Host "Starting Krikbuzz Live backend on http://localhost:8000"
Write-Host "API docs: http://localhost:8000/api/docs"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --log-level info
