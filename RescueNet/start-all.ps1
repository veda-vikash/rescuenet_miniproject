$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting RescueNet Python AI API (port 8000)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\python-api'; python -m uvicorn main:app --host 127.0.0.1 --port 8000"

Write-Host "Starting RescueNet Node.js API (port 5000)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\server'; npm run dev"

Write-Host "Starting RescueNet React Frontend (port 5173)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\client'; npm run dev"

Write-Host "All services launched! Open http://localhost:5173 in your browser."
Write-Host "MongoDB Compass URI: mongodb://127.0.0.1:27017/rescuenet_platform"
