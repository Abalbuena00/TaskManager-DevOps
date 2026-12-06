const path = require('path');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;

const archivo = path.join(
    __dirname, '..', 'data', 'tareas.db'
);

const app = createApp(archivo);

app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});