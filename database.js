const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error al abrir la base de datos:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
        db.run(`CREATE TABLE IF NOT EXISTS personnel (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            rut TEXT UNIQUE,
            name TEXT,
            position TEXT,
            location TEXT
        )`);
        db.run(`CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            personnel_id INTEGER,
            type TEXT,
            start_date TEXT,
            end_date TEXT,
            days INTEGER,
            description TEXT,
            FOREIGN KEY (personnel_id) REFERENCES personnel(id)
        )`);
    }
});

module.exports = db;
