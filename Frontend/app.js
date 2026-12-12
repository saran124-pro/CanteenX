const API = 'http://localhost:3000';
let MENU = []; // loaded from the server

const $ = id => document.getElementById(id);
const cart = {}; // { itemId: quantity }
let filter = 'All';

function render() {
  $('filters').innerHTML = ['All', ...new Set(MENU.map(m => m.type))]
    .map(t => `<button data-filter="${t}" aria-pressed="${t === filter}">${t}</button>`).join('');

  $('menu').innerHTML = MENU.filter(m => filter === 'All' || m.type === filter)
    .map(m => `<li class="row"><div><h3>${m.name}</h3><p>₹${m.price}</p></div>
      <button data-add="${m.id}" aria-label="Add ${m.name}">Add</button></li>`).join('');

  const chosen = MENU.filter(m => cart[m.id]);
  $('items').innerHTML = chosen.map(m => `<li class="row">
      <span>${m.name} × ${cart[m.id]}</span>
      <span><button data-remove="${m.id}" aria-label="Remove one ${m.name}">−</button>
      <button data-add="${m.id}" aria-label="Add one ${m.name}">+</button></span></li>`).join('')
    || '<li>Add food from the menu.</li>';

  const count = chosen.reduce((n, m) => n + cart[m.id], 0);
  const total = chosen.reduce((n, m) => n + m.price * cart[m.id], 0);
  $('total').textContent = `₹${total}`;
  $('place').disabled = !count;
  $('bar').hidden = !count;
  $('bar').textContent = `View order (${count}) · ₹${total}`;
}

document.addEventListener('click', e => {
  const { add, remove, filter: f } = e.target.dataset;
  if (add) cart[add] = (cart[add] || 0) + 1;
  if (remove && --cart[remove] <= 0) delete cart[remove];
  if (f) filter = f;
  if (add || remove || f) render();
});

function showMessage(html) {
  $('token').hidden = false;
  $('token').innerHTML = html;
}

const STATUS = {
  New: 'Waiting for the canteen to accept',
  Preparing: 'Your food is being prepared',
  Ready: 'Ready! Collect it at the counter',
  Collected: 'Order collected',
  Rejected: 'Order rejected. Ask at the counter'
};
let timer;

function showOrder(order) {
  showMessage(`Your token<b>${order.token}</b>${order.payment} · ₹${order.total}<p><strong>${STATUS[order.status]}</strong></p>`);
}

// Check the latest order every 3 seconds (this page tracks only the newest one)
function track(token) {
  clearInterval(timer);
  timer = setInterval(async () => {
    try {
      const res = await fetch(`${API}/orders/${token}`);
      if (!res.ok) return;
      const order = await res.json();
      showOrder(order);
      if (['Collected', 'Rejected'].includes(order.status)) clearInterval(timer);
    } catch (err) {
      // Server unreachable: try again on the next tick
    }
  }, 3000);
}

$('place').addEventListener('click', async () => {
  const payment = document.querySelector('input[name="pay"]:checked').value;
  $('place').disabled = true;
  try {
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cart, payment })
    });
    if (!res.ok) throw new Error('Order rejected');
    const order = await res.json();
    showOrder(order);
    track(order.token);
    Object.keys(cart).forEach(id => delete cart[id]);
  } catch (err) {
    showMessage('Order not placed. Check that the server is running and try again.');
  }
  render();
});

async function loadMenu() {
  try {
    const res = await fetch(`${API}/menu`);
    MENU = await res.json();
    render();
  } catch (err) {
    showMessage('Menu did not load. Start the server, then refresh.');
  }
}

loadMenu();


