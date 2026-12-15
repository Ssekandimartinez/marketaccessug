param([string]$Task = 'dev')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if ((Get-Location).Drive.Name -ne 'D') { throw 'Run from the D: project directory' }
$work = Join-Path $PSScriptRoot '.work'
New-Item -ItemType Directory -Force -Path $work | Out-Null
$env:HOME = $env:USERPROFILE = $env:TEMP = $env:TMP = $work
$env:APPDATA = $env:LOCALAPPDATA = $env:npm_config_cache = $work
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $work 'browsers'
$env:WRANGLER_SEND_METRICS = 'false'
$env:PATH = "$work;$env:PATH"
if ($Task -eq 'install') {
 npm.cmd ci
 if ($LASTEXITCODE -eq 0) { node node_modules/playwright/cli.js install chromium --only-shell }
} elseif ($Task -eq 'admin') {
 $account = Read-Host 'Local account login (lowercase email or 256 phone)'
 if (!$account) { throw 'Missing login' }
 node --import tsx src/dev.ts $account
} else {
 npm.cmd run $Task
}
exit $LASTEXITCODE
