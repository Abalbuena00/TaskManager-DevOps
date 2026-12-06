# Manual de operaciones

## 1. Gestión de servicios

Ejecutar los comandos desde la raíz del proyecto.

| Operación | Comando |
|---|---|
| Ver estado | `docker compose ps` |
| Iniciar servicios existentes | `docker compose start` |
| Detener servicios | `docker compose stop` |
| Ver logs recientes | `docker compose logs --tail=20` |
| Ver logs del monitor | `docker compose logs --tail=10 monitor` |
| Consultar volúmenes | `docker volume ls` |
| Actualizar desde GHCR | `powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\deploy.ps1` |

En desarrollo, utilizar `docker compose up -d --build` para construir y ejecutar el código local. En el entorno de despliegue, usar el script de actualización para conservar la configuración de imágenes de GHCR.

## 2. Monitoreo y métricas

```powershell
Invoke-RestMethod http://localhost:3000/health
Invoke-RestMethod http://localhost:3000/metrics
docker compose exec monitor tail -n 20 /app/logs/central.jsonl
```

`/metrics` devuelve el número de solicitudes, los errores HTTP 5xx registrados, el total de tareas y los segundos de actividad del proceso. Los contadores de solicitudes, errores y tiempo se reinician al reiniciar el servidor. El total de tareas se consulta desde SQLite. Las solicitudes incluyen las consultas del propio monitor y del healthcheck.

El monitor realiza comprobaciones aproximadamente cada 10 segundos y registra un aviso cuando cambia el estado del servicio. Los registros contienen fecha UTC, servicio, nivel y evento. Los logs de consola de Docker tienen límites configurados; el archivo `central.jsonl` no cuenta aún con rotación automática.

| Evento | Significado |
|---|---|
| `metricas` | Servicio disponible y métricas recopiladas |
| `ALERTA` | No se pudo consultar correctamente el servicio |
| `RECUPERACION` | El servicio volvió a estar disponible |
| `ALERTA_ERRORES` | Aumentó el contador de errores 5xx respecto de la comprobación anterior |

## 3. Simular una interrupción

Deshabilitar temporalmente la tarea programada para que el despliegue no reinicie la aplicación durante la demostración. Comprobar que no haya una ejecución del script todavía activa.

```powershell
schtasks /Change /TN "TaskManagerDeploy" /DISABLE
docker compose stop taskmanager
Start-Sleep -Seconds 15
docker compose logs --tail=10 monitor
```

Debe aparecer el evento `ALERTA`. Después, restaurar la aplicación:

```powershell
docker compose start taskmanager
Start-Sleep -Seconds 15
docker compose logs --tail=10 monitor
schtasks /Change /TN "TaskManagerDeploy" /ENABLE
```

Si la recuperación tarda más de lo previsto, comprobar `docker compose ps` y volver a consultar los logs. No detener el monitor mientras se realiza la prueba.

En la prueba registrada el 6 de diciembre de 2026, se observó una alerta a las 00:54:11 y una recuperación a las 00:55:26 (hora dominicana). Antes de la caída había 64 solicitudes y 4 tareas. Después del reinicio permanecían las 4 tareas. El intervalo entre ambos eventos fue de aproximadamente 75 segundos; no representa una medición exacta del tiempo real de indisponibilidad.

## 4. Persistencia y precauciones

- `taskmanager_data`: contiene `/app/data/tareas.db`.
- `taskmanager_logs`: contiene `/app/logs/central.jsonl`.
- No ejecutar `docker compose down -v` ni eliminar volúmenes para realizar actualizaciones normales.
- La base de datos local de desarrollo es independiente del volumen Docker.

Para realizar una copia simple de SQLite, deshabilitar la tarea programada, esperar que no haya un despliegue activo y detener el servicio de aplicación. La base de datos de este proyecto utiliza la configuración SQLite predeterminada. Con la aplicación detenida, crear una carpeta externa al repositorio y copiar el archivo:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\TaskManagerBackup"
docker cp taskmanager:/app/data/tareas.db "$env:USERPROFILE\TaskManagerBackup\tareas.db"
```

Verificar que el archivo existe y conservarlo en un lugar protegido. Reiniciar el servicio y habilitar la tarea programada. Esta es una pauta de respaldo manual; no se ha implementado ni validado un proceso automático de copia y restauración.

## 5. Solución de problemas

| Síntoma | Acción |
|---|---|
| `no configuration file provided` | Verificar que `docker-compose.yml` está guardado en la raíz |
| Puerto 3000 ocupado | Detener el servidor local con `Ctrl + C` o revisar qué servicio utiliza el puerto |
| Error DNS al descargar una imagen | Verificar conexión, resolución DNS y estado de Docker Desktop; repetir `docker pull` |
| GitHub Actions no detecta el workflow | Revisar `git ls-files .github/workflows/` y `.gitignore` |
| GHCR rechaza la publicación | Revisar permisos `packages: write` y acceso del repositorio al paquete |
| El script no descarga la imagen | Comprobar visibilidad del paquete o autenticación de lectura en GHCR |
| El servicio no responde | Revisar `docker compose ps`, logs y `/health` |
| El despliegue automático no se ejecuta | Comprobar la tarea programada, la sesión de Windows y Docker Desktop |
| Las pruebas fallan o ESLint indica configuración vacía | Guardar todos los archivos, revisar la configuración y repetir los comandos |

## 6. Detener la demostración

```powershell
schtasks /Change /TN "TaskManagerDeploy" /DISABLE
docker compose down
```

Para reanudar, iniciar Docker Desktop, ejecutar el script de despliegue y habilitar la tarea nuevamente. No eliminar volúmenes salvo que se pretenda borrar deliberadamente los datos.
