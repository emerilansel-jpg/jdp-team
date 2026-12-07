param([int]$Port = 9223)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }
$userDataDir = "D:\Claude Cowork\Project VA site\.edge-debug-profile"

# Kill any leftover
Get-Process msedge -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

Write-Host "Launching Edge with debug profile at $userDataDir ..."
Start-Process $edge -ArgumentList `
    "--remote-debugging-port=$Port", `
    "--user-data-dir=`"$userDataDir`"", `
    "--no-first-run", `
    "--no-default-browser-check", `
    "https://thrivecart.com/mtsco/#dashboard"

for ($i = 1; $i -le 10; $i++) {
    Start-Sleep -Seconds 3
    try {
        $ver = Invoke-RestMethod "http://127.0.0.1:$Port/json/version" -TimeoutSec 3
        Write-Host "CDP_OK port=$Port"
        Write-Host "Browser: $($ver.Browser)"
        exit 0
    } catch {
        Write-Host "Attempt $i : waiting..."
    }
}
Write-Error "CDP failed after 10 attempts"
exit 1
