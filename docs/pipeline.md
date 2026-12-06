# Documentación del pipeline CI/CD

## Propósito

Automatizar la validación del código y la entrega de una imagen de producción; posteriormente, actualizar el entorno local sin reconstruir manualmente la aplicación. El flujo está definido en `.github/workflows/ci.yml` y el despliegue se completa con `scripts/deploy.ps1`.

## Activadores

- `push` a `main`.
- `pull_request` dirigido a `main`.
- `workflow_dispatch` para ejecución manual.

La publicación se realiza únicamente cuando la integración continua termina exitosamente y el evento corresponde a `main`, fuera de un pull request.

## Integración continua (CI)

| Paso | Función |
|---|---|
| Obtener código | Descarga la revisión del repositorio |
| Configurar Node.js | Prepara Node.js 24 y caché npm |
| Instalar dependencias | `npm ci` utiliza el archivo de bloqueo |
| ESLint | Analiza el código de `src` y `tests` |
| Jest y Supertest | Ejecutan las pruebas automatizadas y generan cobertura |
| Docker build | Construye `taskmanager:test` |
| Ejecutar contenedor | Inicia una instancia temporal en el runner |
| Esperar disponibilidad | Realiza hasta 30 intentos de conexión a `/health` |
| Verificar funcionamiento | Consulta `/health`, `/metrics` y `/api/tareas` |
| Mostrar logs y limpiar | Facilita el diagnóstico y elimina el contenedor temporal |

Un error en una comprobación obligatoria impide la publicación. El workflow no tiene configurado actualmente un umbral obligatorio de cobertura; el porcentaje se reporta mediante Jest.

## Entrega continua (CD)

El segundo job depende de CI. Utiliza `GITHUB_TOKEN` con permiso `packages: write` para autenticarse en GitHub Container Registry. Construye la imagen de producción y publica dos etiquetas:

- `ghcr.io/abalbuena00/taskmanager-devops:latest`
- `ghcr.io/abalbuena00/taskmanager-devops:<SHA-del-commit>`

El repositorio debe contar con acceso de escritura al paquete en **Manage Actions access**. No se requieren secretos de Docker Hub para este flujo. Las etiquetas por commit permiten identificar la revisión publicada; `latest` es la etiqueta utilizada por el despliegue local.

## Despliegue automático (pull-based)

El Programador de tareas de Windows ejecuta `deploy.ps1` cada minuto. El script descarga la imagen desde GHCR, ejecuta `docker compose up -d --no-build --pull never --wait --wait-timeout 90`, verifica `/health` y registra el resultado en `deploy.log`.

La aplicación y el monitor utilizan la misma imagen con diferentes comandos. La base de datos y los logs se conservan en volúmenes. El despliegue ocurre en la computadora de demostración y depende de que esté disponible. No se implementó rollback automático ni despliegue público. Solo deben desplegarse imágenes de un repositorio y flujo de trabajo de confianza.

## Resultados y trazabilidad

En la ejecución documentada del workflow, ambos jobs terminaron en estado Success: 25 segundos para integración continua, 20 segundos para publicación y 52 segundos de duración total. Esta medición corresponde a esa ejecución concreta, no a todas las ejecuciones posteriores.

[Ejecución de referencia](https://github.com/Abalbuena00/TaskManager-DevOps/actions/runs/47605434082)

La validación local posterior a la incorporación del monitoreo registró 17 pruebas exitosas. El despliegue programado y la actualización de la versión visual 1.1 fueron confirmados por el equipo al completar la etapa de despliegue.

## Desafíos y soluciones

| Desafío observado | Solución aplicada |
|---|---|
| Git no incluía el workflow, las pruebas y la configuración de ESLint | Se revisaron las exclusiones y se incorporaron los archivos al repositorio |
| `curl` falló con código 56 en la verificación del contenedor | Se introdujo una espera activa de disponibilidad antes de consultar los endpoints |
| GHCR devolvió `denied` al publicar la imagen | Se ajustó el acceso del repositorio al paquete a Write y se repitió la ejecución; después finalizó correctamente |
| Error de resolución DNS al descargar la imagen base | Se revisó la conectividad y se volvió a construir una vez disponible la imagen |
| Las pruebas de validación fallaron porque el archivo no estaba guardado | Se guardó el archivo y se verificó nuevamente; las 17 pruebas pasaron |

## Comprobación de nuevas versiones

1. Cambiar el texto de versión de la interfaz, guardar y enviar el commit a `main`.
2. Comprobar que los dos jobs aparecen en verde en GitHub Actions.
3. Verificar la publicación de la imagen en Packages y esperar la siguiente ejecución de la tarea programada.
4. Actualizar el navegador y confirmar que aparece la nueva versión y que las tareas permanecen.
5. Consultar `deploy.log` para comprobar el resultado de la actualización automática.
