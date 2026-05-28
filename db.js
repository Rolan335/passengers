'use strict';

const path = require('path');

let Driver;
try{
    Driver = require('better-sqlite3');
} catch (e) {
    Driver = require('node:sqlite').DatabaseSync;
}

class AppDatabase {
  constructor(file = path.join(__dirname, 'passengers.db')) {
    this.db = new Driver(file);
    this.init();
  }

  init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        login      TEXT NOT NULL UNIQUE,
        password   TEXT NOT NULL,
        full_name  TEXT NOT NULL,
        birth_date TEXT NOT NULL,
        phone      TEXT NOT NULL,
        email      TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS applications (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id        INTEGER NOT NULL,
        transport_type TEXT NOT NULL,
        start_date     TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        status         TEXT NOT NULL DEFAULT 'Новая',
        created_at     TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    INTEGER NOT NULL,
        text       TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );
    `);
  }

  getUserByLogin(login) {
    return this.db.prepare('SELECT * FROM users WHERE login = ?').get(login);
  }

  createUser(u) {
    const stmt = this.db.prepare(`
      INSERT INTO users (login, password, full_name, birth_date, phone, email)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(u.login, u.password, u.full_name, u.birth_date, u.phone, u.email);
    return Number(info.lastInsertRowid);
  }

  createApplication(a) {
    const stmt = this.db.prepare(`
      INSERT INTO applications (user_id, transport_type, start_date, payment_method)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(a.user_id, a.transport_type, a.start_date, a.payment_method);
    return Number(info.lastInsertRowid);
  }

  getApplicationsByUser(userId) {
    return this.db
      .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY id DESC')
      .all(userId);
  }

  getAllApplications() {
    return this.db
      .prepare(`
        SELECT a.*, u.full_name, u.login
        FROM applications a
        JOIN users u ON u.id = a.user_id
        ORDER BY a.id DESC
      `)
      .all();
  }

  updateApplicationStatus(id, status) {
    return this.db
      .prepare('UPDATE applications SET status = ? WHERE id = ?')
      .run(status, id).changes;
  }

  createReview(r) {
    const info = this.db
      .prepare('INSERT INTO reviews (user_id, text) VALUES (?, ?)')
      .run(r.user_id, r.text);
    return Number(info.lastInsertRowid);
  }

  getReviewsByUser(userId) {
    return this.db
      .prepare('SELECT * FROM reviews WHERE user_id = ? ORDER BY id DESC')
      .all(userId);
  }
}

module.exports = new AppDatabase();