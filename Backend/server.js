require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
app.use(express.static(path.join(__dirname, '../Frontend')));
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: process.env.DB_PASSWORD,
  database: 'canteenx',
  allowPublicKeyRetrieval: true // local development only
});

// The menu stays here for now. Orders are saved in MySQL.
const MENU = [
  { id: 1, name: 'Masala dosa', price: 45, type: 'Tiffin', image: 'images/masal-dosa.jpg', available: true },
  { id: 2, name: 'Idli (2 pcs)', price: 25, type: 'Tiffin', image: 'images/idli.jpg', available: true },
  { id: 3, name: 'Egg fried rice', price: 80, type: 'Meals', image: 'images/egg-fried-rice.jpg', available: true },
  { id: 4, name: 'Curd rice', price: 35, type: 'Meals', image: 'images/curd-rice.jpg', available: true },
  { id: 5, name: 'Samosa', price: 15, type: 'Snacks', image: 'images/samosa.jpg', available: true },
  { id: 6, name: 'Veg puff', price: 20, type: 'Snacks', image: 'images/veg-puff.jpg', available: true },
  { id: 7, name: 'Tea', price: 12, type: 'Drinks', image: 'images/tea.jpg', available: true },
  { id: 8, name: 'Lime juice', price: 20, type: 'Drinks', image: 'images/lime-juice.jpg', available: true }
];

async function findOrder(token) {
  const [rows] = await db.query('SELECT * FROM orders WHERE token = ?', [Number(token) || 0]);
  return rows[0];
}

// Staff login. Sessions end when the server restarts.
const sessions = new Set();

app.post('/staff/login', (req, res) => {
  const { password } = req.body || {};
  if (!process.env.STAFF_PASSWORD || password !== process.env.STAFF_PASSWORD) {
    return res.status(401).json({ error: 'Wrong password' });
  }
  const key = crypto.randomUUID();
  sessions.add(key);
  res.json({ key });
});

function requireStaff(req, res, next) {
  if (!sessions.has(req.headers.authorization)) {
    return res.status(401).json({ error: 'Staff login required' });
  }
  next();
}

// Verify Student Login Token
function requireStudent(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Please login first' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.student = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired login. Please login again.' });
  }
}

// Student Registration
app.post('/students/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'All fields are required'
      });
    }

    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        error: 'Enter a valid email address'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Password must contain at least 6 characters'
      });
    }

    // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO students (name, email, password) VALUES (?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), hashedPassword]
    );

    res.status(201).json({
      message: 'Registration successful',
      student_id: result.insertId,
      name: name.trim(),
      email: email.trim().toLowerCase()
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Email already registered'
      });
    }

    console.error(error);
    res.status(500).json({
      error: 'Registration failed'
    });
  }
});


 // Student Login
app.post('/students/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    const [rows] = await db.query(
      'SELECT * FROM students WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    const student = rows[0];

    const passwordMatch = await bcrypt.compare(
      password,
      student.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

const token = jwt.sign(
  {
    student_id: student.student_id,
    email: student.email
  },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);

res.json({
  message: 'Login successful',
  token,
  student: {
    student_id: student.student_id,
    name: student.name,
    email: student.email
  }
});

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Login failed'
    });
  }
});


// Get menu with availability from MySQL
app.get('/menu', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT item_id, available FROM food_availability'
    );

    const availabilityMap = new Map(
      rows.map(row => [row.item_id, Boolean(row.available)])
    );

    const updatedMenu = MENU.map(item => ({
      ...item,
      available: availabilityMap.has(item.id)
        ? availabilityMap.get(item.id)
        : true
    }));

    res.json(updatedMenu);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load menu' });
  }
});

// Staff updates food availability
app.patch('/staff/menu/:id/availability', requireStaff, async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    const { available } = req.body;

    const item = MENU.find(m => m.id === itemId);

    if (!item || typeof available !== 'boolean') {
      return res.status(400).json({ error: 'Invalid food item or availability' });
    }

    await db.query(
      `INSERT INTO food_availability (item_id, available)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE available = VALUES(available)`,
      [itemId, available]
    );

    res.json({
      message: 'Food availability updated',
      itemId,
      available
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Availability update failed' });
  }
});

app.get('/orders', requireStaff, async (req, res) => {
  const [rows] = await db.query('SELECT * FROM orders ORDER BY token');
  res.json(rows);
});

// Place Order - Student Login Required
app.post('/orders', requireStudent, async (req, res) => {
  const { cart, payment } = req.body || {};
  const entries = Object.entries(cart || {});

  const valid = entries.length > 0 && entries.every(([id, qty]) =>
    MENU.some(m => m.id === Number(id)) &&
    Number.isInteger(qty) &&
    qty > 0 &&
    qty <= 20
  );

  const validPayment = ['Paid online', 'Pay at counter'].includes(payment);

  if (!valid || !validPayment) {
    return res.status(400).json({ error: 'Invalid order' });
  }

  // Server calculates the total
  const total = entries.reduce((sum, [id, qty]) =>
    sum + MENU.find(m => m.id === Number(id)).price * qty, 0
  );

  const [result] = await db.query(
    'INSERT INTO orders (student_id, cart, payment, total) VALUES (?, ?, ?, ?)',
    [
      req.student.student_id,
      JSON.stringify(cart),
      payment,
      total
    ]
  );

  res.status(201).json(await findOrder(result.insertId));
});

// Student checks only their own order
app.get('/orders/:token', requireStudent, async (req, res) => {
  const order = await findOrder(req.params.token);

  if (!order || Number(order.student_id) !== Number(req.student.student_id)) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json(order);
});

// Staff changes an order's status
app.patch('/orders/:token', requireStaff, async (req, res) => {
  const order = await findOrder(req.params.token);
  const { status } = req.body || {};
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['Preparing', 'Ready', 'Collected', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  await db.query('UPDATE orders SET status = ? WHERE token = ?', [status, order.token]);
  res.json({ ...order, status });
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));
