$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cloudflaredPath = "C:\Users\admin\AppData\Local\Microsoft\WinGet\Packages\Cloudflare.cloudflared_Microsoft.Winget.Source_8wekyb3d8bbwe\cloudflared.exe"

if (-not (Test-Path $cloudflaredPath)) {
    Write-Host "cloudflared nao encontrado em: $cloudflaredPath"
    Write-Host "Instale com: winget install --id Cloudflare.cloudflared --exact --source winget"
    pause
    exit 1
}

& (Join-Path $projectDir "start_assistant.bat")

Write-Host ""
Write-Host "Iniciando link publico temporario..."
Write-Host "Depois que a URL aparecer, mantenha esta janela aberta."
Write-Host ""

& $cloudflaredPath tunnel --url http://127.0.0.1:8000 --no-autoupdate --loglevel info
