param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  $portableNode = Join-Path $PSScriptRoot '.tools/node.exe'
  $portableNpm = Join-Path $PSScriptRoot '.tools/package/bin/npm-cli.js'
  if ((Test-Path -LiteralPath $portableNode) -and (Test-Path -LiteralPath $portableNpm)) {
    $env:PATH = (Split-Path $portableNode) + ';' + (Join-Path $PSScriptRoot '.tools/package/bin') + ';' + $env:PATH
    $task = if ($Preview) { 'preview' } else { 'dev' }
    & $portableNode $portableNpm run $task
  } else {
    $task = if ($Preview) { 'preview' } else { 'dev' }
    & npm run $task
  }
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally { Pop-Location }
