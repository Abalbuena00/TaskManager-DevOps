const fs = require('node:fs');

function registrarLog(servicio, datos) {
    const registro = JSON.stringify({
        fecha: new Date().toISOString(),
        servicio,
        ...datos
    });

    console.log(registro);

    if (process.env.LOG_FILE) {
        try {
            fs.appendFileSync(
                process.env.LOG_FILE,
                registro + '\n'
            );
        } catch (error) {
            console.error('Error al guardar log:', error.message);
        }
    }
}

module.exports = { registrarLog };