
const { registrarLog } = require('./logger');

const URL = process.env.APP_URL || 'http://localhost:3000';
const INTERVALO = 10000;

let estadoAnterior = null;
let erroresAnteriores = 0;

async function consultar(ruta) {
    const respuesta = await fetch(URL + ruta, {
        signal: AbortSignal.timeout(3000)
    });

    if (!respuesta.ok) {
        throw new Error('HTTP ' + respuesta.status);
    }

    return respuesta.json();
}

async function monitorear() {
    try {
        const salud = await consultar('/health');
        const metricas = await consultar('/metrics');

        if (salud.estado !== 'ok') {
            throw new Error('Estado del servicio incorrecto');
        }

        registrarLog('monitor', {
            nivel: 'info',
            evento: 'metricas',
            estado: 'disponible',
            ...metricas
        });

        if (estadoAnterior === false) {
            registrarLog('monitor', {
                nivel: 'info',
                evento: 'RECUPERACION',
                mensaje: 'TaskManager vuelve a estar disponible'
            });
        }

        if (metricas.errores > erroresAnteriores) {
            registrarLog('monitor', {
                nivel: 'warning',
                evento: 'ALERTA_ERRORES',
                mensaje: 'Se detectaron nuevos errores',
                errores: metricas.errores
            });
        }

        erroresAnteriores = metricas.errores;
        estadoAnterior = true;

    } catch (error) {
        if (estadoAnterior !== false) {
            registrarLog('monitor', {
                nivel: 'error',
                evento: 'ALERTA',
                mensaje: 'TaskManager no esta disponible',
                detalle: error.message
            });
        }

        estadoAnterior = false;

    } finally {
        setTimeout(monitorear, INTERVALO);
    }
}

registrarLog('monitor', {
    nivel: 'info',
    evento: 'inicio',
    mensaje: 'Servicio de monitoreo iniciado'
});

monitorear();
