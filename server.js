const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors'); // Import cors

const app = express();
const port = 3000;

app.use(cors()); // Use cors middleware
app.use(express.json()); // Middleware to parse JSON bodies

// Initialize SQLite database
const db = new sqlite3.Database('./dashboard.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        // Create tables if they don't exist
        db.run(`CREATE TABLE IF NOT EXISTS personnel (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            rut TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            position TEXT,
            location TEXT
        )`);
        db.run(`CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            personnel_id INTEGER,
            type TEXT NOT NULL, -- e.g., 'vacation', 'medical_leave', 'permission', 'break'
            start_date TEXT NOT NULL,
            end_date TEXT,
            days INTEGER,
            description TEXT,
            FOREIGN KEY (personnel_id) REFERENCES personnel(id)
        )`);
    }
});

// API Endpoints

// Get all personnel
app.get('/api/personnel', (req, res) => {
    db.all('SELECT * FROM personnel', [], (err, rows) => {
        if (err) {
            res.status(400).json({"error": err.message});
            return;
        }
        res.json({
            "message": "success",
            "data": rows
        });
    });
});

// Add new personnel
app.post('/api/personnel', (req, res) => {
    const { rut, name, position, location } = req.body;
    if (!rut || !name) {
        return res.status(400).json({ "error": "RUT and Name are required." });
    }
    db.run('INSERT INTO personnel (rut, name, position, location) VALUES (?, ?, ?, ?)',
        [rut, name, position, location],
        function (err) {
            if (err) {
                res.status(400).json({"error": err.message});
                return;
            }
            res.status(201).json({
                "message": "success",
                "id": this.lastID
            });
        }
    );
});

// Get all records with filters
app.get('/api/records', (req, res) => {
    const { personnel_id, type, location, start_date, end_date } = req.query;
    let sql = `SELECT r.*, p.name as personnel_name, p.rut as personnel_rut, p.location as personnel_location
                 FROM records r
                 JOIN personnel p ON r.personnel_id = p.id`;
    const params = [];
    const conditions = [];

    if (personnel_id) {
        conditions.push('r.personnel_id = ?');
        params.push(personnel_id);
    }
    if (type) {
        conditions.push('r.type = ?');
        params.push(type);
    }
    if (location) {
        conditions.push('p.location = ?');
        params.push(location);
    }
    if (start_date) {
        conditions.push('r.start_date >= ?');
        params.push(start_date);
    }
    if (end_date) {
        conditions.push('r.start_date <= ?'); // Assuming end_date filters records that start before or on this date
        params.push(end_date);
    }

    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }

    db.all(sql, params, (err, rows) => {
        if (err) {
            res.status(400).json({"error": err.message});
            return;
        }
        res.json({
            "message": "success",
            "data": rows
        });
    });
});

// Add new record
app.post('/api/records', (req, res) => {
    const { personnel_id, type, start_date, end_date, days, description } = req.body;
    if (!personnel_id || !type || !start_date) {
        return res.status(400).json({ "error": "Personnel ID, Type, and Start Date are required." });
    }
    db.run('INSERT INTO records (personnel_id, type, start_date, end_date, days, description) VALUES (?, ?, ?, ?, ?, ?)',
        [personnel_id, type, start_date, end_date, days, description],
        function (err) {
            if (err) {
                res.status(400).json({"error": err.message});
                return;
            }
            res.status(201).json({
                "message": "success",
                "id": this.lastID
            });
        }
    );
});

// Get unique locations for filtering
app.get('/api/locations', (req, res) => {
    db.all('SELECT DISTINCT location FROM personnel WHERE location IS NOT NULL', [], (err, rows) => {
        if (err) {
            res.status(400).json({"error": err.message});
            return;
        }
        res.json({
            "message": "success",
            "data": rows.map(row => row.location)
        });
    });
});

// Get records summary for charts (sum of days by type)
app.get('/api/records/summary', (req, res) => {
    const { personnel_id, type, location, start_date, end_date } = req.query;
    let sql = `SELECT r.type, SUM(r.days) as total_days
                 FROM records r
                 JOIN personnel p ON r.personnel_id = p.id`;
    const params = [];
    const conditions = [];

    if (personnel_id) {
        conditions.push('r.personnel_id = ?');
        params.push(personnel_id);
    }
    if (type) {
        conditions.push('r.type = ?');
        params.push(type);
    }
    if (location) {
        conditions.push('p.location = ?');
        params.push(location);
    }
    if (start_date) {
        conditions.push('r.start_date >= ?');
        params.push(start_date);
    }
    if (end_date) {
        conditions.push('r.start_date <= ?');
        params.push(end_date);
    }

    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' GROUP BY r.type';

    db.all(sql, params, (err, rows) => {
        if (err) {
            res.status(400).json({"error": err.message});
            return;
        }
        res.json({
            "message": "success",
            "data": rows
        });
    });
});
// si usas Express
app.get('/', (req, res) => {
  res.send('API funcionando — cr e n a l backend');
});
// Start the server
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});

