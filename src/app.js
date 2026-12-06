
const express = require('express');
const { registrarLog } = require('./logger');
const { validarTitulo } = require('./validaciones');
const path = require('path');
const { conectarDB } = require('./database');


function createApp(archivo = ':memory:') {
    const app = express();
    const db = conectarDB(archivo);

    app.locals.cerrarDB = () => db.close();

    const metricas = {
        solicitudes: 0,
        errores: 0,
        inicio: Date.now()
    };

    app.use((req, res, next) => {
        metricas.solicitudes++;
        const t0 = Date.now();

        res.on('finish', () => {
            if (res.statusCode >= 500) {
                metricas.errores++;
            }

            if (process.env.NODE_ENV !== 'test') {
                registrarLog('taskmanager', {
                    nivel: res.statusCode >= 500 ? 'error' : 'info',
                    evento: 'solicitud',
                    metodo: req.method,
                    ruta: req.path,
                    estado: res.statusCode,
                    ms: Date.now() - t0
                });
            }
        });

        next();
    });

    app.use(express.json());
    app.use(express.static(
        path.join(__dirname, '..', 'public')
    ));

    function convertirTarea(tarea) {
        return {
            id: tarea.id,
            titulo: tarea.titulo,
            completada: Boolean(tarea.completada)
        };
    }

    app.get('/health', (req, res) => {
        db.prepare('SELECT 1').get();
        res.json({ estado: 'ok' });
    });

    app.get('/metrics', (req, res) => {
        const resultado = db.prepare(
            'SELECT COUNT(*) AS total FROM tareas'
        ).get();

        res.json({
            solicitudes: metricas.solicitudes,
            errores: metricas.errores,
            tareas: resultado.total,
            segundosActivo: Math.round(
                (Date.now() - metricas.inicio) / 1000
            )
        });
    });

    app.get('/api/tareas', (req, res) => {
        const tareas = db.prepare(
            'SELECT * FROM tareas ORDER BY id'
        ).all();

        res.json(tareas.map(convertirTarea));
    });

    app.post('/api/tareas', (req, res) => {
        const titulo = validarTitulo(req.body?.titulo);

        if (!titulo) {
            return res.status(400).json({
                error: 'El título es obligatorio'
            });
        }

        const resultado = db.prepare(
            'INSERT INTO tareas (titulo) VALUES (?)'
        ).run(titulo);

        const tarea = db.prepare(
            'SELECT * FROM tareas WHERE id = ?'
        ).get(resultado.lastInsertRowid);

        res.status(201).json(convertirTarea(tarea));
    });

    app.patch('/api/tareas/:id', (req, res) => {
        const id = Number(req.params.id);

        const resultado = db.prepare(`
            UPDATE tareas
            SET completada = 1 - completada
            WHERE id = ?
        `).run(id);

        if (resultado.changes === 0) {
            return res.status(404).json({
                error: 'Tarea no encontrada'
            });
        }

        const tarea = db.prepare(
            'SELECT * FROM tareas WHERE id = ?'
        ).get(id);

        res.json(convertirTarea(tarea));
    });

    app.delete('/api/tareas/:id', (req, res) => {
        const id = Number(req.params.id);

        const resultado = db.prepare(
            'DELETE FROM tareas WHERE id = ?'
        ).run(id);

        if (resultado.changes === 0) {
            return res.status(404).json({
                error: 'Tarea no encontrada'
            });
        }

        res.json({
            mensaje: 'Tarea eliminada correctamente'
        });
    });

    return app;
}

module.exports = { createApp };
