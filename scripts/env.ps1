# Shared environment for install.ps1 and start.ps1 (Windows)
$script:Root = Split-Path -Parent $PSScriptRoot
$script:NodeVersion = (Get-Content (Join-Path $script:Root ".nvmrc") -Raw).Trim()
$script:NodeDir = Join-Path (Join-Path $script:Root ".tools") "node-v$($script:NodeVersion)"
$script:VenvDir = Join-Path $script:Root ".venv"
$script:VenvPython = Join-Path (Join-Path $script:VenvDir "Scripts") "python.exe"
$script:VenvPip = Join-Path (Join-Path $script:VenvDir "Scripts") "pip.exe"
$script:VenvUvicorn = Join-Path (Join-Path $script:VenvDir "Scripts") "uvicorn.exe"

function Get-NodeArch {
    if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { return "arm64" }
    return "x64"
}

function Assert-PythonVenv {
    if (-not (Test-Path $script:VenvPython)) {
        throw "Python venv not found. Run install.ps1 first."
    }
}

function Enable-ProjectNode {
    $nodeExe = Join-Path $script:NodeDir "node.exe"
    if (-not (Test-Path $nodeExe)) {
        throw "Node.js $($script:NodeVersion) not found. Run install.ps1 first."
    }
    $env:PATH = "$($script:NodeDir);$env:PATH"
}

function Get-PythonCommand {
    if (Get-Command py -ErrorAction SilentlyContinue) { return "py" }
    if (Get-Command python -ErrorAction SilentlyContinue) { return "python" }
    throw "Python 3.9+ is required. Install from https://www.python.org/downloads/ and re-run install.ps1"
}
