$ErrorActionPreference = "Stop"
$env:Path = "$env:USERPROFILE\.dotnet;$env:Path"

Write-Host "=== 1/4 Backend Build & xUnit/Integration Tests ===" -ForegroundColor Cyan
Push-Location "$PSScriptRoot\..\backend"
dotnet test SafirConnect.sln --verbosity normal
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "=== 2/4 Frontend Lint ===" -ForegroundColor Cyan
Push-Location "$PSScriptRoot\..\frontend"
npm run lint
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

Write-Host "=== 3/4 Frontend Production Build ===" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }

Write-Host "=== 4/4 Frontend Playwright E2E Tests ===" -ForegroundColor Cyan
npm run test:e2e
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
Pop-Location

Write-Host "ALL TESTS PASSED!" -ForegroundColor Green
