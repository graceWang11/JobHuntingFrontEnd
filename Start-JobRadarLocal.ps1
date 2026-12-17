[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$frontend = $PSScriptRoot
$workspace = Split-Path -Parent $frontend
$backend = Join-Path $workspace 'JobRadarBackend'
$python = Join-Path $workspace '.jobradar-local-venv\Scripts\python.exe'
$node = Join-Path $env:NVM_HOME 'v22.22.0\node.exe'
foreach ($required in @($backend,$python,$node)) {
  if (!(Test-Path -LiteralPath $required)) { throw "Missing local dependency: $required" }
}
foreach ($port in @(5173,8000)) {
  if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
    throw "Port $port is occupied. Close the old JobRadar dev server in its own terminal, then retry. No existing process has been stopped."
  }
}
$state = Join-Path $backend '.local-dev'
[void][IO.Directory]::CreateDirectory($state)
$database=(Join-Path $state 'jobradar.sqlite').Replace('\','/')
$env:JOBRADAR_DB_URL="sqlite:///$database"
$env:JOBRADAR_LOCAL_OCR='1'
$env:JOBRADAR_OCR_ORIGINS='http://127.0.0.1:5173,http://localhost:5173'
$env:API_CORS_ORIGINS=$env:JOBRADAR_OCR_ORIGINS
$env:VITE_API_BASE_URL='http://127.0.0.1:8000'
$env:VITE_LOCAL_ONLY='true'
$env:VITE_USE_REAL_JOBS='true'
$env:JOBRADAR_LOCAL_JOB_SNAPSHOT='1'
$env:VITE_USE_REAL_EMAIL='false'
$env:VITE_USE_REAL_TRACKED_JOBS='false'
$backendProcess=$null
$frontendProcess=$null
$originalPath = $env:Path
try {
  if (!(Get-Command tesseract -CommandType Application -ErrorAction SilentlyContinue)) {
    $tesseract = Join-Path $env:ProgramFiles 'Tesseract-OCR\tesseract.exe'
    if (Test-Path -LiteralPath $tesseract -PathType Leaf) {
      $env:Path = "$(Split-Path -Parent $tesseract);$env:Path"
    }
  }
  $backendProcess=Start-Process -FilePath $python -ArgumentList @('-m','uvicorn','jobradar.api.app:app','--host','127.0.0.1','--port','8000','--no-proxy-headers','--lifespan','off') -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $state 'api.log') -RedirectStandardError (Join-Path $state 'api-error.log')
  $frontendProcess=Start-Process -FilePath $node -ArgumentList @('node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort') -WorkingDirectory $frontend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $state 'web.log') -RedirectStandardError (Join-Path $state 'web-error.log')
  Write-Host 'Local JobRadar: http://127.0.0.1:5173 . Leave this terminal open; Ctrl+C stops only the two servers started here.'
  while (!$backendProcess.HasExited -and !$frontendProcess.HasExited) { Start-Sleep -Seconds 1 }
  throw "A server ended; check api-error.log or web-error.log in $state."
} finally {
  $env:Path = $originalPath
  if ($backendProcess -and !$backendProcess.HasExited) { Stop-Process -Id $backendProcess.Id -ErrorAction SilentlyContinue }
  if ($frontendProcess -and !$frontendProcess.HasExited) { Stop-Process -Id $frontendProcess.Id -ErrorAction SilentlyContinue }
}