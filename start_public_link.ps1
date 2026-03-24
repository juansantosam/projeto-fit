$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$cloudflaredPath = $null
$cloudflaredCmd = Get-Command cloudflared -ErrorAction SilentlyContinue
if ($cloudflaredCmd) {
    $cloudflaredPath = $cloudflaredCmd.Source
} else {
    $candidatePaths = @(
        "C:\Users\admin\AppData\Local\Microsoft\WinGet\Packages\Cloudflare.cloudflared_Microsoft.Winget.Source_8wekyb3d8bbwe\cloudflared.exe",
        "C:\Program Files\cloudflared\cloudflared.exe"
    )
    foreach ($candidate in $candidatePaths) {
        if (Test-Path $candidate) {
            $cloudflaredPath = $candidate
            break
        }
    }
}

if ([string]::IsNullOrWhiteSpace($cloudflaredPath) -or -not (Test-Path $cloudflaredPath)) {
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
