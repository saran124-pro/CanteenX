# CanteenX

A web-based college canteen pre-ordering and queue management system. Students order from their phone or PC, get a token number, and track the order while canteen staff manage it from a dashboard.

## Features

- Menu with food-type filters and a cart
- Choice of simulated online payment or cash at the counter
- Token number for each order
- Live order status for the student: New, Preparing, Ready, Collected or Rejected
- Staff dashboard to accept, reject and update orders
- Orders stored in MySQL
- Responsive layout for mobile and desktop

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | MySQL |

## Project structure

```
CanteenX/
├── Backend/
│   ├── server.js
│   └── package.json
├── Frontend/
│   ├── index.html    (student page)
│   ├── staff.html    (staff dashboard)
│   ├── app.js
│   └── style.css
└── .gitignore
```

## Setup

You need Node.js and MySQL Server installed.

### 1. Create the database

```sql
CREATE DATABASE canteenx;
USE canteenx;

CREATE TABLE orders (
  token INT AUTO_INCREMENT PRIMARY KEY,
  cart JSON NOT NULL,
  payment VARCHAR(20) NOT NULL,
  total INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'New',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Configure the backend

Create `Backend/.env` with your MySQL root password:

```
DB_PASSWORD=your_password
```

### 3. Run the server

```
cd Backend
npm install
node server.js
```

The server runs at `http://localhost:3000`.

### 4. Open the app

Open `Frontend/index.html` to order, and `Frontend/staff.html` to manage orders.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/menu` | List food items |
| GET | `/orders` | List all orders |
| GET | `/orders/:token` | Get one order |
| POST | `/orders` | Place an order |
| PATCH | `/orders/:token` | Update order status |

## Current limitations

- No login yet, so anyone with access can open the staff dashboard or change orders
- Payments are simulated
- The menu is defined in `server.js`
- Refreshing the student page stops tracking the current order
- Runs on the local machine only

## Planned

- Staff and student login
- Menu management for the admin
- Pickup time slots and estimated ready time
- QR code token verification
