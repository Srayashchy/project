# DocSpot Backend API

Node.js + Express + PostgreSQL backend for the DocSpot Chittagong Doctor Directory.

---

## 📁 Project Structure

```
docspot-backend/
├── src/
│   ├── index.js                  ← Entry point (Express app)
│   ├── db/
│   │   ├── pool.js               ← PostgreSQL connection
│   │   └── schema.sql            ← Database tables + seed data
│   ├── middleware/
│   │   └── auth.js               ← JWT auth + admin guard
│   ├── controllers/
│   │   ├── authController.js     ← Register, Login, Me
│   │   ├── doctorController.js   ← CRUD for doctors
│   │   └── contactController.js  ← Contact form
│   └── routes/
│       ├── auth.js
│       ├── doctors.js
│       └── contact.js
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Setup Instructions

### 1. Prerequisites
- **Node.js** v18+ → https://nodejs.org
- **PostgreSQL** v14+ → https://www.postgresql.org/download/

---

### 2. Install Dependencies

```bash
cd docspot-backend
npm install
```

---

### 3. Create the Database

Open **pgAdmin** or the **psql** terminal and run:

```sql
CREATE DATABASE docspot;
```

Then import the schema:

```bash
psql -U postgres -d docspot -f src/db/schema.sql
```

This will create all tables and insert sample doctors + an admin user.

---

### 4. Configure Environment Variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=docspot
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
JWT_SECRET=some_long_random_secret_string
CLIENT_URL=http://127.0.0.1:5500
```

> **CLIENT_URL** should match where you open your HTML files (e.g. VS Code Live Server uses port 5500).

---

### 5. Start the Server

```bash
# Development (auto-restart on file change)
npm run dev

# Production
npm start
```

You should see:
```
✅ Connected to PostgreSQL database
🚀 DocSpot API running at http://localhost:5000
```

---

## 🔑 Default Admin Account

| Email               | Password  |
|---------------------|-----------|
| admin@docspot.com   | admin123  |

---

## 📡 API Endpoints

### Auth
| Method | Endpoint              | Access  | Description          |
|--------|-----------------------|---------|----------------------|
| POST   | /api/auth/register    | Public  | Register new user    |
| POST   | /api/auth/login       | Public  | Login, returns token |
| GET    | /api/auth/me          | 🔒 User | Get current user     |

### Doctors
| Method | Endpoint              | Access  | Description                         |
|--------|-----------------------|---------|-------------------------------------|
| GET    | /api/doctors          | Public  | List doctors (supports filters)     |
| GET    | /api/doctors/:id      | Public  | Get single doctor with full profile |
| POST   | /api/doctors          | 🔒 Admin| Add new doctor                      |
| PUT    | /api/doctors/:id      | 🔒 Admin| Update doctor                       |
| DELETE | /api/doctors/:id      | 🔒 Admin| Delete doctor                       |
| GET    | /api/doctors/stats    | 🔒 Admin| Dashboard stats                     |

### Contact
| Method | Endpoint              | Access  | Description             |
|--------|-----------------------|---------|-------------------------|
| POST   | /api/contact          | Public  | Submit contact form     |
| GET    | /api/contact          | 🔒 Admin| View all messages       |

---

## 🔍 Query Parameters for GET /api/doctors

```
GET /api/doctors?q=rahim&specialty=Cardiology&area=Agrabad&availability=Today
```

| Param        | Example            | Description                  |
|--------------|--------------------|------------------------------|
| q            | rahim              | Search name/spec/hospital/tag|
| specialty    | Cardiology         | Filter by specialty          |
| area         | Agrabad            | Filter by area               |
| availability | Today              | Filter by availability       |

---

## 🌐 Connecting Your Frontend to the API

In your frontend JS files, replace the hardcoded `doctors` arrays with API calls.

### Example — fetch doctors list:

```javascript
const API = 'http://localhost:5000/api';

async function loadDoctors() {
  const res = await fetch(`${API}/doctors`);
  const data = await res.json();
  renderDoctors(data.doctors); // use your existing renderDoctors()
}
loadDoctors();
```

### Example — login:

```javascript
async function handleLogin() {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (data.token) {
    localStorage.setItem('token', data.token);
    window.location.href = 'admin.html';
  }
}
```

### Example — send contact form:

```javascript
async function submitContactForm(formData) {
  const res = await fetch(`${API}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData)
  });
  const data = await res.json();
  alert(data.message);
}
```

### Example — admin: add doctor (with token):

```javascript
const token = localStorage.getItem('token');

async function addDoctor(doctorData) {
  const res = await fetch(`${API}/doctors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(doctorData)
  });
  const data = await res.json();
  console.log(data);
}
```

---

## 🛠️ Tech Stack

| Layer      | Technology               |
|------------|--------------------------|
| Runtime    | Node.js v18+             |
| Framework  | Express.js               |
| Database   | PostgreSQL                |
| Auth       | JWT (jsonwebtoken)        |
| Passwords  | bcryptjs (hashed)         |
| CORS       | cors middleware           |
| Dev tool   | nodemon                  |
