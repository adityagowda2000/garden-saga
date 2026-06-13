# Garden Saga - Windows start
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

. (Join-Path $PSScriptRoot "scripts\env.ps1")

$frontendModules = Join-Path (Join-Path $script:Root "frontend") "node_modules"
if (-not (Test-Path $script:VenvUvicorn) -or -not (Test-Path $frontendModules)) {
    Write-Host "Dependencies are not installed. Run install.ps1 first." -ForegroundColor Red
    exit 1
}

Assert-PythonVenv
Enable-ProjectNode

$env:PYTHONPATH = $script:Root

Write-Host "Starting backend on http://localhost:8000"
Write-Host "  Python: $(& $script:VenvPython --version)"
Write-Host "  Node:   $(node -v)"
Write-Host ""

$backend = Start-Process `
    -FilePath $script:VenvUvicorn `
    -ArgumentList @("backend.main:app", "--reload", "--host", "0.0.0.0", "--port", "8000") `
    -WorkingDirectory $script:Root `
    -PassThru `
    -WindowStyle Hidden

try {
    Write-Host "Starting frontend on http://localhost:3000"
    Write-Host ""
    Write-Host "Garden Saga is running!" -ForegroundColor Green
    Write-Host "  Frontend: http://localhost:3000"
    Write-Host "  API docs: http://localhost:8000/docs"
    Write-Host "Press Ctrl+C to stop."
    Write-Host ""

    $frontendDir = Join-Path $script:Root "frontend"
    Push-Location $frontendDir
    try {
        npm start
    } finally {
        Pop-Location
    }
} finally {
    Write-Host ""
    Write-Host "Shutting down Garden Saga..."
    if ($backend -and -not $backend.HasExited) {
        Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue
    }
}
