const request = require('supertest');
const { createApp } = require('../src/app');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

describe('API de tareas', () => {
  let app;
  beforeEach(() => { app = createApp(); });
  afterEach(() => {
      app.locals.cerrarDB();     
  });

  test('GET /health responde ok', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body.estado).toBe('ok');
  });

  test('POST /api/tareas crea una tarea', async () => {
    const r = await request(app).post('/api/tareas').send({ titulo: 'Configurar pipeline' });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ id: 1, titulo: 'Configurar pipeline', completada: false });
  });

  test('POST /api/tareas sin título devuelve 400', async () => {
    const r = await request(app).post('/api/tareas').send({});
    expect(r.status).toBe(400);
  });

  test('PATCH /api/tareas/:id alterna completada', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const r = await request(app).patch('/api/tareas/1');
    expect(r.body.completada).toBe(true);
  });

  test('PATCH de una tarea inexistente devuelve 404', async () => {
    const r = await request(app).patch('/api/tareas/99');
    expect(r.status).toBe(404);
  });

  test('GET /metrics cuenta solicitudes y tareas', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const r = await request(app).get('/metrics');
    expect(r.body.tareas).toBe(1);
    expect(r.body.solicitudes).toBeGreaterThanOrEqual(2);
  });

  
  test('GET /api/tareas consulta las tareas registradas', async () => {
      await request(app)
          .post('/api/tareas')
          .send({ titulo: 'Configurar Docker' });

      const r = await request(app).get('/api/tareas');

      expect(r.status).toBe(200);
      expect(r.body).toHaveLength(1);
      expect(r.body[0].titulo).toBe('Configurar Docker');
  });

  test('DELETE elimina una tarea correctamente', async () => {
      await request(app)
          .post('/api/tareas')
          .send({ titulo: 'Eliminar tarea' });

      const r = await request(app).delete('/api/tareas/1');

      expect(r.status).toBe(200);

      const consulta = await request(app).get('/api/tareas');

      expect(consulta.body).toHaveLength(0);
  });

  test('DELETE de una tarea inexistente devuelve 404', async () => {
      const r = await request(app).delete('/api/tareas/999');

      expect(r.status).toBe(404);
  });

  test('PATCH permite reabrir una tarea completada', async () => {
      await request(app)
          .post('/api/tareas')
          .send({ titulo: 'Ejecutar pruebas' });

      await request(app).patch('/api/tareas/1');

      const r = await request(app).patch('/api/tareas/1');

      expect(r.status).toBe(200);
      expect(r.body.completada).toBe(false);
  });

  test('POST rechaza títulos con espacios vacíos', async () => {
      const r = await request(app)
          .post('/api/tareas')
          .send({ titulo: '   ' });

      expect(r.status).toBe(400);
  });

  test('SQLite conserva los datos al cerrar y abrir la aplicación', async () => {
      const carpeta = fs.mkdtempSync(
          path.join(os.tmpdir(), 'taskmanager-')
      );

      const archivo = path.join(carpeta, 'prueba.db');

      try {
          const primeraApp = createApp(archivo);

          try {
              const registro = await request(primeraApp)
                  .post('/api/tareas')
                  .send({ titulo: 'Tarea persistente' });

              expect(registro.status).toBe(201);

              const cambio = await request(primeraApp)
                  .patch('/api/tareas/1');

              expect(cambio.status).toBe(200);
          } finally {
              primeraApp.locals.cerrarDB();
          }

          const segundaApp = createApp(archivo);

          try {
              const r = await request(segundaApp)
                  .get('/api/tareas');

              expect(r.status).toBe(200);
              expect(r.body).toHaveLength(1);
              expect(r.body[0]).toMatchObject({
                  titulo: 'Tarea persistente',
                  completada: true
              });
          } finally {
              segundaApp.locals.cerrarDB();
          }
      } finally {
          fs.rmSync(carpeta, {
              recursive: true,
              force: true
          });
      }
  });

});
