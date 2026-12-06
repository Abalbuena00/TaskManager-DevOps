const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function conectarDB(archivo) {
    if (archivo !== ':memory:') {
        fs.mkdirSync(path.dirname(archivo), { recursive: true });
    }

    const db = new DatabaseSync(archivo);

    db.exec(`
        CREATE TABLE IF NOT EXISTS tareas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titulo TEXT NOT NULL,
            completada INTEGER NOT NULL DEFAULT 0
                CHECK (completada IN (0, 1))
        )
    `);

    return db;
}

module.exports = { conectarDB };