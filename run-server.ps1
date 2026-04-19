$ErrorActionPreference = "Stop"

$candidates = @()

if (Get-Command node -ErrorAction SilentlyContinue) {
  $candidates += (Get-Command node).Source
}

$candidates += @(
  "$env:LOCALAPPDATA\ms-playwright-go\1.50.1\node.exe",
  "C:\Program Files\nodejs\node.exe",
  "C:\Program Files (x86)\nodejs\node.exe",
  "$env:LOCALAPPDATA\Programs\nodejs\node.exe"
)

$node = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $node) {
  Write-Error "没有找到可用的 node.exe。请先安装 Node.js，或确认本机 Playwright 附带的 Node 仍然存在。"
}

& $node "$PSScriptRoot\server.js"
