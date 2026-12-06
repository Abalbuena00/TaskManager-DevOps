# TaskManager | Proyecto final DevOps – ITLA

TaskManager es una aplicación web para administrar tareas, desarrollada a partir de la plantilla de la asignatura Electiva 1: Introducción a DevOps (ITLA, 2026-C-3). El proyecto amplía la aplicación original con persistencia SQLite, una interfaz con estadísticas, pruebas automatizadas, análisis estático, contenedores, publicación de imágenes, monitoreo y despliegue automático local.

## Objetivo

Implementar un flujo DevOps que permita validar el código, construir una imagen de producción y desplegar nuevas versiones automáticamente, manteniendo los datos de la aplicación.

## Funcionalidades

- Registrar y consultar tareas.
- Completar, reabrir y eliminar tareas.
- Mostrar los totales de tareas, pendientes y completadas.
- Validar títulos y mostrar confirmaciones de operaciones.
- Conservar los datos en SQLite al reiniciar el servidor o recrear el contenedor.
- Consultar el estado de la aplicación y sus métricas.
- Detectar interrupciones y recuperaciones del servicio.

## Tecnologías

| Tecnología | Uso |
|---|---|
| HTML, CSS y JavaScript | Interfaz web |
| Node.js 24 y Express | Servidor y API REST |
| SQLite (`node:sqlite`) | Persistencia de tareas |
| Jest y Supertest | Pruebas unitarias y de integración |
| ESLint 9 | Análisis estático del backend y las pruebas |
| Git y GitHub | Control de versiones |
| GitHub Actions | Integración continua y publicación de imágenes |
| Docker y Docker Compose | Ejecución de la aplicación y del monitor |
| GitHub Container Registry (GHCR) | Almacenamiento de imágenes |
| PowerShell y Programador de tareas de Windows | Despliegue automático local |

## Inicio rápido

Requisitos: Git, Docker Desktop con contenedores Linux y Docker Compose v2. Para ejecutar el código sin Docker también se necesita Node.js 24 y npm.

```powershell
git clone https://github.com/Abalbuena00/TaskManager-DevOps.git
cd TaskManager-DevOps
docker compose up -d --build
docker compose ps
```

Abrir <http://localhost:3000>. El puerto 3000 debe estar disponible. Para ejecutar en modo local, detener primero los contenedores con `docker compose down` y utilizar:

```powershell
npm ci
npm run lint
npm test
npm start
```

## API REST

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Verifica la disponibilidad del servicio y de SQLite |
| GET | `/metrics` | Devuelve solicitudes, errores 5xx, tareas y segundos de actividad |
| GET | `/api/tareas` | Consulta todas las tareas |
| POST | `/api/tareas` | Registra una tarea a partir de `{"titulo":"Nueva tarea"}` |
| PATCH | `/api/tareas/:id` | Alterna entre pendiente y completada |
| DELETE | `/api/tareas/:id` | Elimina la tarea indicada |

Un registro exitoso devuelve HTTP 201; un título vacío o inválido, HTTP 400; una tarea inexistente al completar o eliminar, HTTP 404.

## Arquitectura y pipeline

```mermaid
flowchart TD
    A[Desarrollador] -->|git push| B[GitHub]
    B --> C[GitHub Actions: ESLint y pruebas]
    C --> D[Docker build y verificacion de endpoints]
    D --> E[GitHub Container Registry]
    E -->|Descarga periodica| F[PowerShell y Programador de tareas]
    F --> G[Docker Compose]
    G --> H[TaskManager: Express y SQLite]
    G --> I[Monitor]
    I -->|health y metrics| H
    H --> J[(Volumen de datos)]
    H --> K[(Logs centralizados)]
    I --> K
```

El workflow `.github/workflows/ci.yml` se ejecuta en los cambios de `main`, pull requests dirigidos a `main` y ejecuciones manuales. La publicación en GHCR requiere que CI finalice exitosamente y solo se ejecuta para `main`, fuera de los pull requests. Se publican las etiquetas `latest` y la SHA del commit.

El despliegue local se realiza mediante `scripts/deploy.ps1`, programado en Windows. Descarga la imagen, actualiza los servicios y comprueba `/health`. Los volúmenes Docker conservan la base de datos y los logs. El equipo debe estar encendido, con sesión iniciada y Docker Desktop disponible.

## Estructura principal

```text
.github/workflows/ci.yml   Pipeline de GitHub Actions
public/index.html         Interfaz web
src/app.js                API y middleware
src/server.js             Inicio del servidor
src/database.js           Conexión y esquema SQLite
src/validaciones.js       Validación de títulos
src/logger.js             Registro estructurado
src/monitor.js            Monitoreo y alertas
tests/app.test.js         Pruebas de integración
tests/validaciones.test.js Pruebas unitarias
scripts/deploy.ps1        Despliegue local
Dockerfile                Imagen de producción
docker-compose.yml        Servicios y volúmenes
eslint.config.cjs         Configuración de ESLint
package.json              Dependencias y comandos
package-lock.json         Versiones reproducibles
docs/                     Documentación técnica
```

Los directorios `data/`, `coverage/` y `node_modules/`, así como `deploy.log`, se generan durante la ejecución y no deben subirse a Git.

## Pruebas y resultados

```powershell
npm run lint
npm test
Start-Process .\coverage\lcov-report\index.html
```

En las verificaciones realizadas durante el desarrollo se aprobaron 17 pruebas: 5 unitarias y 12 de integración. Después de incorporar el logger, el reporte del 6 de diciembre de 2026 mostró:

| Indicador | Cobertura |
|---|---:|
| Sentencias | 89.18% |
| Ramas | 68.42% |
| Funciones | 92.85% |
| Líneas | 89.04% |

Estas cifras corresponden al reporte observado, no a una garantía de cobertura de todos los archivos. El monitor y el frontend se verificaron mediante pruebas funcionales; el logger no cuenta con una suite unitaria propia.

## Monitoreo

```powershell
docker compose ps
docker compose logs --tail=10 monitor
docker compose exec monitor tail -n 20 /app/logs/central.jsonl
```

El monitor consulta `/health` y `/metrics` aproximadamente cada 10 segundos. Registra métricas y eventos `ALERTA`, `RECUPERACION` y `ALERTA_ERRORES`. Los registros de la aplicación y el monitor se concentran en el volumen compartido `taskmanager_logs`.

## Documentación

- [Guía de instalación](docs/instalacion.md)
- [Documentación del pipeline](docs/pipeline.md)
- [Manual de operaciones](docs/operaciones.md)
- [Repositorio GitHub](https://github.com/Abalbuena00/TaskManager-DevOps)
- [Historial de GitHub Actions](https://github.com/Abalbuena00/TaskManager-DevOps/actions)
- [Ejecución exitosa documentada](https://github.com/Abalbuena00/TaskManager-DevOps/actions/runs/47605434082)

## Alcance y mejoras futuras

El despliegue es automático en un equipo local de demostración, no en un servicio público de Internet. Las alertas se almacenan en logs, no se envían por correo. Se pueden incorporar rotación del archivo centralizado, pruebas del monitor y logger, un umbral obligatorio de cobertura y rollback automático. Este proyecto es de carácter académico y se basa en la plantilla proporcionada en la asignatura.
