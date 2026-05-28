const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', 'shecan.db');
let _db;

function persist() {
  const data = _db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function getLastId() {
  const r = _db.exec('SELECT last_insert_rowid()');
  return r[0] ? r[0].values[0][0] : null;
}

function prepare(sql) {
  return {
    run(...params) {
      _db.run(sql, params.flat());
      const id = getLastId();
      persist();
      return { lastInsertRowid: id, changes: _db.getRowsModified() };
    },
    get(...params) {
      const stmt = _db.prepare(sql);
      stmt.bind(params.flat());
      if (stmt.step()) {
        const row = stmt.getAsObject();
        stmt.free();
        return row;
      }
      stmt.free();
      return undefined;
    },
    all(...params) {
      const stmt = _db.prepare(sql);
      stmt.bind(params.flat());
      const rows = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return rows;
    }
  };
}

function exec(sql) {
  _db.run(sql);
  persist();
}

async function init() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    _db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    _db = new SQL.Database();
  }

  _db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  _db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'unread',
    user_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  _db.run(`CREATE TABLE IF NOT EXISTS donations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    amount REAL NOT NULL,
    cause TEXT DEFAULT 'general',
    message TEXT,
    user_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  persist();

  // Seed admin
  const stmt = _db.prepare("SELECT id FROM users WHERE role='admin'");
  const hasAdmin = stmt.step();
  stmt.free();
  if (!hasAdmin) {
    const hash = bcrypt.hashSync('Admin@123', 10);
    _db.run("INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)", ['Admin','admin@shecan.org',hash,'admin']);
    persist();
    console.log('✅ Default admin: admin@shecan.org / Admin@123');
  }
  console.log('✅ Database ready');
}

module.exports = { init, prepare, exec };
