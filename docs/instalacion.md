# Guía de instalación

## 1. Requisitos

- Git y acceso al repositorio GitHub.
- Node.js 24 y npm para desarrollo sin contenedores.
- Docker Desktop iniciado, con Docker Compose v2 y contenedores Linux.
- Windows y PowerShell para el despliegue programado implementado en el proyecto.
- Puerto 3000 libre y conexión a Internet para instalar dependencias o descargar imágenes.

SQLite forma parte de Node.js 24 en este proyecto; no requiere instalar un servidor de base de datos.

## 2. Obtener el código

```powershell
git clone https://github.com/Abalbuena00/TaskManager-DevOps.git
cd TaskManager-DevOps
node -v
npm -v
git --version
docker info
docker compose version
```

Si ya tienes el proyecto local, utiliza su carpeta en lugar de clonarlo otra vez. Comprueba que no haya modificaciones pendientes antes de actualizar el repositorio.

## 3. Ejecutar en desarrollo

```powershell
npm ci
npm run lint
npm test
npm start
```

Abrir <http://localhost:3000>. La base de datos local se crea en `data/tareas.db`. Para detener el servidor, utilizar `Ctrl + C`. El monitor no se inicia con `npm start`; se ejecuta como servicio independiente al usar Docker Compose.

## 4. Ejecutar con Docker Compose

Detener primero el servidor local para liberar el puerto 3000.

```powershell
docker compose config
docker compose up -d --build
docker compose ps
```

Se espera que `taskmanager` aparezca como `healthy` y `taskmanager-monitor` como `running` (o `Up`). En este modo se utilizan los volúmenes `taskmanager_data` y `taskmanager_logs`, independientes de la base de datos local de desarrollo. Compose puede añadir un prefijo de proyecto a sus nombres reales.

| URL | Verificación |
|---|---|
| http://localhost:3000 | Interfaz web |
| http://localhost:3000/health | `{"estado":"ok"}` |
| http://localhost:3000/metrics | Métricas de la aplicación |
| http://localhost:3000/api/tareas | Tareas almacenadas |

Para detener los servicios: `docker compose down`. No usar `down -v` si se desea conservar datos y logs.

## 5. Ejecutar la imagen publicada

El workflow publica `ghcr.io/abalbuena00/taskmanager-devops:latest`. Si el paquete es privado, autenticar Docker con una credencial autorizada para leer paquetes; no almacenar tokens en el código ni en la documentación.

```powershell
docker pull ghcr.io/abalbuena00/taskmanager-devops:latest
powershell -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\deploy.ps1
docker compose ps
```

El script configura la misma imagen para los dos servicios y valida el endpoint de salud. No ejecutar `docker compose up -d --build` como método de actualización en el entorno de despliegue programado: ese comando está destinado al desarrollo y puede volver a usar imágenes locales.

## 6. Configurar el despliegue periódico

En el Programador de tareas de Windows, crear una tarea denominada `TaskManagerDeploy`, con repetición cada minuto, bajo la cuenta que ejecuta Docker Desktop. Configurar la acción para ejecutar `powershell.exe` con argumentos:

```text
-NoProfile -ExecutionPolicy RemoteSigned -File "C:\Users\HP\plantilla-devops-itla\scripts\deploy.ps1"
```

Sustituir la ruta por la ubicación real del proyecto en otro equipo. Configurar la tarea para ejecutarse con la sesión iniciada y evitar iniciar una segunda instancia si la anterior sigue activa.

Comprobar la programación y el historial:

```powershell
schtasks /Query /TN "TaskManagerDeploy"
Get-Content .\deploy.log -Tail 15
```

El despliegue automático requiere que Windows, la sesión de usuario y Docker Desktop permanezcan disponibles. No publica la aplicación en Internet.
