# Garden Saga - Windows install
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

. (Join-Path $PSScriptRoot "scripts\env.ps1")

Write-Host "=== Garden Saga - Install (Windows) ===" -ForegroundColor Cyan
Write-Host "Project: $script:Root"
Write-Host "Node version: $script:NodeVersion"
Write-Host ""

# --- Python ---
$pythonCmd = Get-PythonCommand
Write-Host "Using Python launcher: $pythonCmd"

if (-not (Test-Path $script:VenvDir)) {
    Write-Host "Creating Python virtual environment at .venv ..."
    if ($pythonCmd -eq "py") {
        & py -3 -m venv $script:VenvDir
    } else {
        & python -m venv $script:VenvDir
    }
}

Write-Host "Installing Python dependencies..."
& $script:VenvPip install --upgrade pip
& $script:VenvPip install -r (Join-Path $script:Root "requirements.txt")
Write-Host "Python dependencies installed."
Write-Host ""

# --- Node.js (project-local binary) ---
$nodeArch = Get-NodeArch
$nodeDist = "node-v$($script:NodeVersion)-win-$nodeArch"
$nodeUrl = "https://nodejs.org/dist/v$($script:NodeVersion)/$nodeDist.zip"
$nodeExe = Join-Path $script:NodeDir "node.exe"

if (-not (Test-Path $nodeExe)) {
    $toolsDir = Join-Path $script:Root ".tools"
    $zipPath = Join-Path $env:TEMP "$nodeDist.zip"
    $extractDir = Join-Path $toolsDir $nodeDist

    Write-Host "Downloading Node.js $($script:NodeVersion) (win-$nodeArch) ..."
    New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
    Invoke-WebRequest -Uri $nodeUrl -OutFile $zipPath -UseBasicParsing

    if (Test-Path $extractDir) { Remove-Item -Recurse -Force $extractDir }
    Expand-Archive -Path $zipPath -DestinationPath $toolsDir -Force
    Remove-Item -Force $zipPath

    if (Test-Path $script:NodeDir) { Remove-Item -Recurse -Force $script:NodeDir }
    Rename-Item -Path $extractDir -NewName (Split-Path $script:NodeDir -Leaf)
} else {
    $nodeLabel = Join-Path ".tools" "node-v$($script:NodeVersion)"
    Write-Host "Node.js $($script:NodeVersion) already installed at $nodeLabel"
}

Enable-ProjectNode
Write-Host "Node: $(node -v)"
Write-Host "npm:  $(npm -v)"
Write-Host ""

# --- Frontend npm packages ---
$frontendDir = Join-Path $script:Root "frontend"
Write-Host "Installing frontend dependencies..."
Push-Location $frontendDir
try {
    npm install
} finally {
    Pop-Location
}
Write-Host "Frontend dependencies installed."
Write-Host ""

Write-Host "=== Install complete ===" -ForegroundColor Green
Write-Host 'Run start.ps1 or double-click start.bat to launch the app.'
