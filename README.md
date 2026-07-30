# UniGigs

Campus Skill & Micro-Gig Exchange Platform — a full-stack college project built with React, Node.js, Express, and MySQL.

Students post micro-tasks (tutoring, design, development) and peers bid on them. The platform demonstrates relational DBMS concepts including ACID transactions, pessimistic locking, triggers, stored procedures, and views.

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React (Vite), Tailwind CSS, Chart.js, Axios     |
| Backend  | Node.js, Express (REST, MVC-style routers)      |
| Database | MySQL 8+ (mysql2/promise connection pool)       |
| Auth     | JWT + bcrypt                                    |

## Project Structure

```
UniGigs/
├── backend/
│   ├── config/          # DB pool, JWT helpers
│   ├── controllers/     # Route handlers
│   ├── database/
│   │   ├── schema.sql   # Tables, triggers, procedures, views
│   │   └── seed.sql     # Sample campus data
│   ├── middleware/      # Auth, error handling
│   ├── routes/          # Express routers
│   └── server.js
└── frontend/
    └── src/
        ├── api/           # Axios client
        ├── components/    # Navbar, modals, cards
        ├── context/       # Auth + theme
        └── pages/         # Feed, Dashboard, etc.
```

## Database Setup

1. Start MySQL and create the schema:

```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p < backend/database/seed.sql
```

### DB Features Implemented

- **3NF schema** with foreign keys and CHECK constraints (college email, positive budgets, rating range)
- **`v_active_gigs` view** — open gigs with poster details and bid counts
- **`after_review_insert` trigger** — auto-recalculates `Users.rating_avg`
- **`CheckTimeSlotCollision` procedure** — prevents double-booking assigned workers
- **Pessimistic locking** — `SELECT ... FOR UPDATE` during bid acceptance (see `applicationController.js`)

## Backend Setup

```bash
cd backend
cp .env.example .env    # Edit DB credentials
npm install
npm run dev             # http://localhost:5000
```

### API Endpoints

| Method | Route                              | Description                    |
|--------|------------------------------------|--------------------------------|
| POST   | `/api/auth/register`               | Register with college email    |
| POST   | `/api/auth/login`                  | Login                          |
| GET    | `/api/auth/me`                     | Current user + skills          |
| GET    | `/api/gigs`                        | List/search/filter gigs        |
| POST   | `/api/gigs`                        | Create gig (auth)              |
| GET    | `/api/gigs/:id`                    | Gig detail + applications      |
| POST   | `/api/gigs/:id/apply`              | Submit bid                     |
| PATCH  | `/api/applications/:appId/accept`  | Accept bid (transaction)       |
| PATCH  | `/api/gigs/:id/complete`           | Complete + payout              |
| GET    | `/api/users/dashboard`             | Stats + chart data             |
| POST   | `/api/users/reviews`               | Submit review                  |

## Frontend Setup

```bash
cd frontend
npm install
npm run dev             # http://localhost:5173
```

The Vite dev server proxies `/api` requests to the backend.

## Demo Accounts

All seed users share password: **Password@123**

| Email                         | Role in seed data        |
|-------------------------------|--------------------------|
| arjun.mehta@college.edu.in    | Posts dev gigs           |
| priya.sharma@college.edu.in   | Design freelancer        |
| rohan.kapoor@college.edu.in   | Tutor / developer        |
| sneha.iyer@college.edu.in     | Math tutor               |

## Regenerating Password Hashes

```bash
cd backend
node scripts/hashPassword.js YourPassword
```

Copy the output hash into `seed.sql` if you change the demo password.

## License

MIT — built for academic demonstration.
