
Set-Location (Join-Path $PSScriptRoot '..')

$env:TASKMANAGER_IMAGE = "ghcr.io/abalbuena00/taskmanager-devops:latest"

$log = Join-Path (Get-Location) 'deploy.log'

function Registrar($mensaje) {
    $fecha = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    "$fecha - $mensaje" | Tee-Object -FilePath $log -Append
}

Registrar "Iniciando verificacion de despliegue"

docker compose pull

if ($LASTEXITCODE -ne 0) {
    Registrar "ERROR: No se pudo descargar la imagen"
    exit 1
}

docker compose up -d --no-build --pull never --wait --wait-timeout 90

if ($LASTEXITCODE -ne 0) {
    Registrar "ERROR: Fallo al actualizar los contenedores"
    exit 1
}

try {
    $salud = Invoke-RestMethod `
        -Uri "http://127.0.0.1:3000/health" `
        -TimeoutSec 10

    if ($salud.estado -ne "ok") {
        throw "Estado incorrecto"
    }

    Registrar "SUCCESS: Despliegue verificado correctamente"

} catch {
    Registrar "ERROR: La aplicacion no responde correctamente"
    exit 1
}
