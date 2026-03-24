$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$pythonPath = Join-Path $projectDir ".venv\Scripts\python.exe"
$url = "http://127.0.0.1:8000"
$port = 8000

if (-not (Test-Path $pythonPath)) {
    Write-Host "Ambiente virtual nao encontrado. Criando .venv..."
    $systemPython = Get-Command python -ErrorAction SilentlyContinue
    if (-not $systemPython) {
        Write-Host "Python nao encontrado no PATH."
        Write-Host "Instale o Python e tente novamente."
        pause
        exit 1
    }

    & $systemPython.Source -m venv (Join-Path $projectDir ".venv")
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $pythonPath)) {
        Write-Host "Falha ao criar o ambiente virtual."
        pause
        exit 1
    }

    Write-Host "Instalando dependencias iniciais..."
    & $pythonPath -m pip install --upgrade pip
    & $pythonPath -m pip install -r (Join-Path $projectDir "requirements.txt")
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Falha ao instalar dependencias."
        pause
        exit 1
    }
}

$apiKey = $env:OPENAI_API_KEY
if ([string]::IsNullOrWhiteSpace($apiKey)) {
    $apiKey = [Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "User")
}
if ([string]::IsNullOrWhiteSpace($apiKey)) {
    $apiKey = [Environment]::GetEnvironmentVariable("OPENAI_API_KEY", "Machine")
}

if ([string]::IsNullOrWhiteSpace($apiKey)) {
    Write-Host "OPENAI_API_KEY nao encontrada no ambiente de usuario."
    Write-Host "Defina a chave e tente novamente."
    pause
    exit 1
}

$env:OPENAI_API_KEY = $apiKey
$appPassword = $env:APP_ACCESS_PASSWORD
if ([string]::IsNullOrWhiteSpace($appPassword)) {
    $appPassword = [Environment]::GetEnvironmentVariable("APP_ACCESS_PASSWORD", "User")
}
if ([string]::IsNullOrWhiteSpace($appPassword)) {
    $appPassword = [Environment]::GetEnvironmentVariable("APP_ACCESS_PASSWORD", "Machine")
}

if (-not [string]::IsNullOrWhiteSpace($appPassword)) {
    $env:APP_ACCESS_PASSWORD = $appPassword
}

# Encerra instancias antigas do mesmo app para evitar conflito de porta.
Get-CimInstance Win32_Process |
    Where-Object { $_.Name -eq "python.exe" -and $_.CommandLine -like "*uvicorn app:app*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

Start-Process -FilePath $pythonPath `
    -ArgumentList "-m", "uvicorn", "app:app", "--host", "127.0.0.1", "--port", "$port" `
    -WorkingDirectory $projectDir `
    -WindowStyle Hidden | Out-Null

Start-Sleep -Seconds 2
Start-Process $url | Out-Null

Write-Host "Assistente iniciado em $url"
Write-Host "Janela pode ser fechada. O servidor segue em execucao."
