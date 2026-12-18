# يشغّل السيرفر + رابط Cloudflare عام، ويفتح الرابط بالمتصفح
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$cf = @("$env:ProgramFiles\cloudflared\cloudflared.exe", "${env:ProgramFiles(x86)}\cloudflared\cloudflared.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $cf) { Write-Host 'cloudflared مو مثبت. ثبته بالأمر: winget install Cloudflare.cloudflared' -ForegroundColor Red; Read-Host; exit 1 }
if (-not (Test-Path node_modules\qrcode)) { npm install }

$server = Start-Process node -ArgumentList 'server.js' -PassThru -WindowStyle Minimized
$log = Join-Path $env:TEMP 'saha-tunnel.log'
Remove-Item $log -ErrorAction SilentlyContinue
$tunnel = Start-Process $cf -ArgumentList "tunnel --no-autoupdate --url http://127.0.0.1:3000 --logfile `"$log`"" -PassThru -WindowStyle Hidden

Write-Host 'جاري تجهيز الرابط...' -ForegroundColor Yellow
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep 1
  if (Test-Path $log) { $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1; if ($m) { $url = $m.Matches[0].Value } }
}
if (-not $url) { Write-Host 'ما قدرت أطلع رابط، تأكد من النت وجرب مرة ثانية.' -ForegroundColor Red }
else {
  Start-Sleep 4
  Write-Host "`n  الرابط حقك (أرسله لربعك):`n`n  $url`n" -ForegroundColor Green
  Set-Clipboard $url
  Write-Host '  (انتسخ الرابط تلقائياً)' -ForegroundColor DarkGray
  Start-Process $url
}
Write-Host "`nخل هذي النافذة مفتوحة. اضغط Enter عشان تقفل اللعبة." -ForegroundColor Cyan
Read-Host | Out-Null
Stop-Process -Id $tunnel.Id, $server.Id -ErrorAction SilentlyContinue
