'use strict';

const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = 3000;

const ADMIN_LOGIN = 'Admin26';
const ADMIN_PASSWORD = 'Demo20';

const TRANSPORT_TYPES = ['Автобус', 'Электробус', 'Трамвай'];
const PAYMENT_METHODS = ['Наличные', 'Банковская карта', 'Онлайн-перевод'];
const STATUSES = ['Новая', 'Идет обучение', 'Обучение завершено'];

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'passengers-rf-secret',
  resave: false,
  saveUninitialized: false,
}));

function requireUser(req, res, next) {
    if (!req.session.userId) return res.status(401).json({error: 'Требуется вход'});
    next();
}

function requireAdmin(req, res, next) {
  if (!req.session.isAdmin) return res.status(403).json({ error: 'Доступ только для администратора' });
  next();
}

app.post('/api/register', (req, res) => {
  const { login, password, full_name, birth_date, phone, email } = req.body;

  if (!login || !password || !full_name || !birth_date || !phone || !email) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }
  if (!/^[a-zA-Z0-9]{6,}$/.test(login)) {
    return res.status(400).json({ error: 'Логин: минимум 6 символов, только латинские буквы и цифры' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Пароль: минимум 8 символов' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Некорректный e-mail' });
  }
  if (db.getUserByLogin(login)) {
    return res.status(409).json({ error: 'Такой логин уже занят' });
  }

  const id = db.createUser({ login, password, full_name, birth_date, phone, email });
  res.json({ ok: true, id });
});

app.post('/api/login', (req, res) => {
  const { login, password } = req.body;
  const user = db.getUserByLogin(login);
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  }
  req.session.userId = user.id;
  req.session.fullName = user.full_name;
  res.json({ ok: true, full_name: user.full_name });
});

app.post('/api/admin/login', (req, res) => {
  const { login, password } = req.body;
  if (login !== ADMIN_LOGIN || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Неверный логин или пароль администратора' });
  }
  req.session.isAdmin = true;
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  res.json({
    userId: req.session.userId || null,
    fullName: req.session.fullName || null,
    isAdmin: !!req.session.isAdmin,
  });
});

app.post('/api/applications', requireUser, (req, res) => {
  const { transport_type, start_date, payment_method } = req.body;
  if (!TRANSPORT_TYPES.includes(transport_type)) {
    return res.status(400).json({ error: 'Выберите вид транспорта' });
  }
  if (!start_date) {
    return res.status(400).json({ error: 'Укажите дату начала обучения' });
  }
  if (!PAYMENT_METHODS.includes(payment_method)) {
    return res.status(400).json({ error: 'Выберите способ оплаты' });
  }
  const id = db.createApplication({
    user_id: req.session.userId,
    transport_type,
    start_date,
    payment_method,
  });
  res.json({ ok: true, id });
});

app.get('/api/applications', requireUser, (req, res) => {
  res.json(db.getApplicationsByUser(req.session.userId));
});

app.post('/api/reviews', requireUser, (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Введите текст отзыва' });

  const apps = db.getApplicationsByUser(req.session.userId);
  const allowed = apps.some(a => a.status !== 'Новая');
  if (!allowed) {
    return res.status(403).json({ error: 'Отзыв можно оставить после того, как администратор изменит статус вашей заявки' });
  }

  const id = db.createReview({ user_id: req.session.userId, text: text.trim() });
  res.json({ ok: true, id: Number(id) });
});

app.get('/api/reviews', requireUser, (req, res) => {
  res.json(db.getReviewsByUser(req.session.userId));
});

app.get('/api/admin/applications', requireAdmin, (req, res) => {
  res.json(db.getAllApplications());
});

app.put('/api/admin/applications/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Недопустимый статус' });
  }
  const changes = db.updateApplicationStatus(Number(req.params.id), status);
  if (!changes) return res.status(404).json({ error: 'Заявка не найдена' });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Портал Пассажирам.РФ запущен: http://localhost:${PORT}`);
});