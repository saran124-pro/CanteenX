const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Kept in memory for now. MySQL will replace these later.
const MENU = [
  { id: 1, name: 'Masala dosa', price: 45, type: 'Tiffin' },
  { id: 2, name: 'Idli (2 pcs)', price: 25, type: 'Tiffin' },
  { id: 3, name: 'Egg fried rice', price: 80, type: 'Meals' },
  { id: 4, name: 'Curd rice', price: 35, type: 'Meals' },
  { id: 5, name: 'Samosa', price: 15, type: 'Snacks' },
  { id: 6, name: 'Veg puff', price: 20, type: 'Snacks' },
  { id: 7, name: 'Tea', price: 12, type: 'Drinks' },
  { id: 8, name: 'Lime juice', price: 20, type: 'Drinks' }
];
const orders = [];

app.get('/menu', (req, res) => res.json(MENU));

app.get('/orders', (req, res) => res.json(orders));

// Expects: { "cart": { "3": 2 }, "payment": "Pay at counter" }
app.post('/orders', (req, res) => {
  const { cart, payment } = req.body || {};
  const entries = Object.entries(cart || {});
  const valid = entries.length > 0 && entries.every(([id, qty]) =>
    MENU.some(m => m.id === Number(id)) && Number.isInteger(qty) && qty > 0 && qty <= 20);

  const validPayment = ['Paid online', 'Pay at counter'].includes(payment);

  if (!valid || !validPayment) return res.status(400).json({ error: 'Invalid order' });

  // The server calculates the total, so nobody can fake a price
  const total = entries.reduce((sum, [id, qty]) =>
    sum + MENU.find(m => m.id === Number(id)).price * qty, 0);

  const order = { token: orders.length + 1, cart, payment, total, status: 'New' };
  orders.push(order);
  res.status(201).json(order);
});

// Student checks one order
app.get('/orders/:token', (req, res) => {
  const order = orders.find(o => o.token === Number(req.params.token));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// Staff changes an order's status
app.patch('/orders/:token', (req, res) => {
  const order = orders.find(o => o.token === Number(req.params.token));
  const { status } = req.body || {};
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (!['Preparing', 'Ready', 'Collected', 'Rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  order.status = status;
  res.json(order);
});

app.listen(3000, () => console.log('Server running at http://localhost:3000'));

