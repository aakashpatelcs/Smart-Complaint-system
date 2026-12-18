const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const dbDir = path.join(__dirname, '..', 'data');
const dbPath = path.join(dbDir, 'campus-complaints.db');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function initializeDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin')) DEFAULT 'student',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT,
      priority TEXT NOT NULL DEFAULT 'MEDIUM',
      status TEXT NOT NULL DEFAULT 'Open',
      duplicate_of INTEGER,
      duplicate_score REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS complaint_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      complaint_id INTEGER,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (complaint_id) REFERENCES complaints(id)
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (complaint_id) REFERENCES complaints(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const adminExists = await get('SELECT id FROM users WHERE email = ?', ['admin@campus.edu']);
  if (!adminExists) {
    const adminPassword = await bcrypt.hash('admin123', 10);
    await run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Campus Admin', 'admin@campus.edu', adminPassword, 'admin']
    );
  }

  const studentExists = await get('SELECT id FROM users WHERE email = ?', ['student@campus.edu']);
  if (!studentExists) {
    const studentPassword = await bcrypt.hash('student123', 10);
    const studentId = await run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Aarav Sharma', 'student@campus.edu', studentPassword, 'student']
    );

    const complaintSeed = [
      {
        user_id: studentId.id,
        title: 'Water supply issue in hostel block A',
        description: 'The water supply is irregular since morning and the taps are dry in hostel A. Students are facing difficulty in using washrooms and filling water bottles.',
        category: 'Infrastructure',
        location: 'Hostel Block A',
        priority: 'HIGH',
        status: 'In Progress',
      },
      {
        user_id: studentId.id,
        title: 'Laptop lab projector not working',
        description: 'Projector in room 204 is not powering on and students cannot attend classes properly.',
        category: 'Academic',
        location: 'Computer Lab',
        priority: 'MEDIUM',
        status: 'Resolved',
      }
    ];

    for (const complaint of complaintSeed) {
      const result = await run(
        'INSERT INTO complaints (user_id, title, description, category, location, priority, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [complaint.user_id, complaint.title, complaint.description, complaint.category, complaint.location, complaint.priority, complaint.status]
      );

      await run(
        'INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)',
        [studentId.id, result.id, `Complaint #${result.id} has been updated.`]
      );
    }
  }

  try {
    await run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', ['Demo Student', 'demo@student.com', await bcrypt.hash('demo123', 10), 'student']);
  } catch (error) {
    if (!String(error.message).includes('UNIQUE')) {
      throw error;
    }
  }
}

module.exports = {
  db,
  get,
  all,
  run,
  initializeDatabase,
};
