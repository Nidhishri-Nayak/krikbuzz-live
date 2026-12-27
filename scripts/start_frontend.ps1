# Start frontend – run from project root
# Usage: .\scripts\start_frontend.ps1

Set-Location frontend

Write-Host "Installing dependencies..."
npm install

Write-Host "Starting Krikbuzz Live frontend on http://localhost:5173"
npm run dev
