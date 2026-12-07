param([int]$WaitSeconds = 8)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }

# Launch with CDP
Start-Process $edge -ArgumentList '--remote-debugging-port=9222','--restore-last-session','https://thrivecart.com/mtsco/#dashboard'

# Wait and retry
for ($i = 0; $i -lt 3; $i++) {
    Start-Sleep -Seconds $WaitSeconds
    try {
        $ver = Invoke-RestMethod 'http://localhost:9222/json/version' -TimeoutSec 5
        Write-Host "CDP_CONNECTED"
        Write-Host "Browser: $($ver.Browser)"
        Write-Host "WebSocket: $($ver.webSocketDebuggerUrl)"
        exit 0
    } catch {
        Write-Host "Attempt $($i+1): not ready..."
    }
}
Write-Error "CDP never became ready"
exit 1
