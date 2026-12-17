const API = 'http://localhost:3000';
let MENU = []; // loaded from the server

const $ = id => document.getElementById(id);
const cart = {}; // { itemId: quantity }
let filter = 'All';

function render() {
  $('filters').innerHTML = ['All', ...new Set(MENU.map(m => m.type))]
    .map(t => `<button data-filter="${t}" aria-pressed="${t === filter}">${t}</button>`).join('');

  $('menu').innerHTML = MENU.filter(m => filter === 'All' || m.type === filter)
  .map(m => `<li class="food">
    <img src="${m.image}" alt="" loading="lazy" onerror="this.remove()">

    <div class="row">
      <div>
        <h3>${m.name}</h3>
        <p>₹${m.price}</p>
        <small style="color:${m.available ? 'green' : 'red'}">
          ${m.available ? '● Available' : '● Sold Out'}
        </small>
      </div>

      <button
        data-add="${m.id}"
        aria-label="Add ${m.name}"
        ${m.available ? '' : 'disabled'}>
        ${m.available ? 'Add' : 'Sold Out'}
      </button>
    </div>
  </li>`).join('');

  const chosen = MENU.filter(m => cart[m.id]);
  $('items').innerHTML = chosen.map(m => `<li class="row">
      <span>${m.name} × ${cart[m.id]}</span>
      <span><button data-remove="${m.id}" aria-label="Remove one ${m.name}">−</button>
      <button data-add="${m.id}" aria-label="Add one ${m.name}">+</button></span></li>`).join('')
    || '<li>Add food from the menu.</li>';

  const count = chosen.reduce((n, m) => n + cart[m.id], 0);
  const total = chosen.reduce((n, m) => n + m.price * cart[m.id], 0);
  $('total').textContent = `₹${total}`;

const isLoggedIn =
  !!sessionStorage.getItem('canteenxToken') &&
  !!sessionStorage.getItem('canteenxStudent');

$('place').disabled = !count || !isLoggedIn;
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
function showTrackingMessage(message) {
  const box = $('trackingResult');
  box.hidden = false;
  box.textContent = message;
}

function showTrackingOrder(order) {
  const box = $('trackingResult');
  box.hidden = false;

  box.innerHTML = `
    <h3>Order Details</h3>
    <p>Token: <strong>${Number(order.token)}</strong></p>
    <p>Payment: ${order.payment}</p>
    <p>Total: ₹${Number(order.total)}</p>
    <p>Status: <strong>${STATUS[order.status] || order.status}</strong></p>
  `;
}
let timer;

function showOrder(order) {
  showMessage(`Your token<b>${order.token}</b>${order.payment} · ₹${order.total}<p><strong>${STATUS[order.status]}</strong></p>`);
}

// Check the latest order every 3 seconds (this page tracks only the newest one)
async function updateTracking(token) {
  try {

  const loginToken = sessionStorage.getItem('canteenxToken');

const res = await fetch(`${API}/orders/${token}`, {
  headers: {
    'Authorization': `Bearer ${loginToken}`
  }
});

    if (res.status === 404) {
      showTrackingMessage('Order not found. Please check your token number.');
      clearInterval(timer);
      return;
    }

    if (!res.ok) {
      showTrackingMessage('Unable to track order. Try again.');
      return;
    }

    const order = await res.json();

    showOrder(order);
    showTrackingOrder(order);

    if (['Collected', 'Rejected'].includes(order.status)) {
      clearInterval(timer);
    }

  } catch (err) {
    showTrackingMessage('Server connection failed. Retrying...');
  }
}

function track(token) {
  clearInterval(timer);

  localStorage.setItem('canteenxLastToken', token);

  updateTracking(token);

  timer = setInterval(() => {
    updateTracking(token);
  }, 3000);
}

$('trackBtn').addEventListener('click', () => {
  const token = Number($('trackToken').value);

  if (!Number.isInteger(token) || token <= 0) {
    showTrackingMessage('Please enter a valid token number.');
    return;
  }

  track(token);
});
$('place').addEventListener('click', async () => {
  const payment = document.querySelector('input[name="pay"]:checked').value;
  $('place').disabled = true;
  try {
const token = sessionStorage.getItem('canteenxToken');

const res = await fetch(`${API}/orders`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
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
const savedToken = localStorage.getItem('canteenxLastToken');

if (savedToken) {
  $('trackToken').value = savedToken;
  track(Number(savedToken));
}

// Refresh food availability every 5 seconds
setInterval(loadMenu, 5000);

// Student Account - Switch between Login and Register

$('showLogin').addEventListener('click', () => {
  $('loginForm').hidden = false;
  $('registerForm').hidden = true;
  $('authMessage').textContent = '';
});

$('showRegister').addEventListener('click', () => {
  $('loginForm').hidden = true;
  $('registerForm').hidden = false;
  $('authMessage').textContent = '';
});
// Student Login Popup

function openAuthPopup() {
  $('auth').classList.add('show');
  $('authOverlay').classList.add('show');
}

function closeAuthPopup() {
  $('auth').classList.remove('show');
  $('authOverlay').classList.remove('show');
}

// Restore student login
const savedStudent = sessionStorage.getItem('canteenxStudent');
const savedLoginToken = sessionStorage.getItem('canteenxToken');

if (savedStudent && savedLoginToken) {
  const student = JSON.parse(savedStudent);

  $('accountStatus').textContent = `Welcome, ${student.name}`;
  $('logoutBtn').hidden = false;
  closeAuthPopup();
} else {
  openAuthPopup();
}

$('authOverlay').addEventListener('click', () => {
  // Do not close popup by clicking outside
});
$('closeAuth').addEventListener('click', () => {
  $('auth').classList.remove('show');
  $('authOverlay').classList.remove('show');
});
// Connect Student Login Form

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = $('loginEmail').value;
  const password = $('loginPassword').value;

  $('authMessage').textContent = 'Logging in...';

  try {
    const res = await fetch(`${API}/students/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      $('authMessage').textContent = data.error || 'Login failed';
      return;
    }

    sessionStorage.setItem('canteenxToken', data.token);
    sessionStorage.setItem(
      'canteenxStudent',
      JSON.stringify(data.student)
    );

    $('authMessage').textContent = 'Login successful!';

    $('accountStatus').textContent =
      `Welcome, ${data.student.name}`;

      $('logoutBtn').hidden = false;

    closeAuthPopup();

  } catch (error) {
    $('authMessage').textContent =
      'Server connection failed. Please try again.';
  }
});
// Connect Student Registration Form

$('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = $('registerName').value;
  const email = $('registerEmail').value;
  const password = $('registerPassword').value;

  $('authMessage').textContent = 'Creating account...';

  try {
    const res = await fetch(`${API}/students/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      $('authMessage').textContent = data.error || 'Registration failed';
      return;
    }

    $('authMessage').textContent = 'Registration successful! Please login.';

    $('registerForm').reset();
    $('registerForm').hidden = true;
    $('loginForm').hidden = false;

    $('loginEmail').value = email;

  } catch (error) {
    $('authMessage').textContent = 'Server connection failed.';
  }
});
// Student Logout

$('logoutBtn').addEventListener('click', () => {
  sessionStorage.removeItem('canteenxToken');
  sessionStorage.removeItem('canteenxStudent');

  $('accountStatus').textContent = 'Not logged in';
  $('logoutBtn').hidden = true;

  openAuthPopup();
  render();
});