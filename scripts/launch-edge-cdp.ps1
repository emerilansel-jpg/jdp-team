param([int]$Port = 9223)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }

Write-Host "Launching Edge with --remote-debugging-port=$Port ..."
Start-Process $edge -ArgumentList "--remote-debugging-port=$Port",'--no-first-run','--restore-last-session','https://thrivecart.com/mtsco/#dashboard'

for ($i = 1; $i -le 6; $i++) {
    Start-Sleep -Seconds 4
    $listening = netstat -ano | Select-String ":$Port\s" | Select-String LISTENING
    if ($listening) {
        Write-Host "Port $Port is LISTENING"
        try {
            $ver = Invoke-RestMethod "http://127.0.0.1:$Port/json/version" -TimeoutSec 5
            Write-Host "CDP OK"
            Write-Host "Browser: $($ver.Browser)"
            Write-Host "WS: $($ver.webSocketDebuggerUrl)"
            exit 0
        } catch {
            Write-Host "Port listening but CDP not responding yet..."
        }
    } else {
        Write-Host "Attempt $i : port $Port not yet listening"
    }
}
Write-Error "CDP failed"
exit 1
