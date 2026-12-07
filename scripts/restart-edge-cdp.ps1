# Gracefully close Edge, then relaunch with CDP debugging enabled
Write-Host "Closing Edge gracefully..."
Get-Process msedge -ErrorAction SilentlyContinue | ForEach-Object {
    try { $_.CloseMainWindow() | Out-Null } catch {}
}
Start-Sleep -Seconds 4

# Force kill any remaining (background) Edge processes
$remaining = Get-Process msedge -ErrorAction SilentlyContinue
if ($remaining) {
    Write-Host "Force-stopping remaining Edge background processes..."
    $remaining | Stop-Process -Force
    Start-Sleep -Seconds 2
}

# Locate Edge
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }
if (-not (Test-Path $edge)) { Write-Error "Edge not found"; exit 1 }

Write-Host "Relaunching Edge with remote debugging on port 9222..."
Start-Process $edge -ArgumentList '--remote-debugging-port=9222','--restore-last-session','https://thrivecart.com/mtsco/#dashboard'
Start-Sleep -Seconds 6

# Verify CDP endpoint
try {
    $ver = Invoke-RestMethod -Uri 'http://localhost:9222/json/version' -TimeoutSec 5
    Write-Host "CDP OK:" $ver.Browser
} catch {
    Write-Error "CDP endpoint not reachable: $_"
    exit 1
}
