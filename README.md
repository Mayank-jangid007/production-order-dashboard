# Production Order Dashboard

A small full-stack dashboard for managing production orders in a manufacturing
ERP. Operations staff can see every order on the floor, add new ones, move them
through their lifecycle (Pending → In Progress → Completed / Cancelled), and
search or filter the list. Each order also gets a rule-based **priority score**
so the team can spot which pending orders need attention first.

Built as a pre-interview task for SuDu AI.

**Live demo:** https://production-order-dashboard-si12.onrender.com — hosted on
Render's free tier, so the service sleeps when idle and the first load can take
around 50 seconds.

![Production Order Dashboard](docs/dashboard.png)

## Features

- Stat cards at the top with the total order count and counts per status, refreshed on every change
- List production orders in a paginated table (Order ID, Product, Quantity, Status, Priority, Created date)
- Create a new order with validation on both client and server
- Update an order's status inline from the table, or delete an order
- Search by product name (debounced) and filter by status
- Sort the list by newest first, or by priority score so the most urgent orders come first
- JWT login — only signed-in users can create or update orders; the list is readable without login
- Priority score (0–100) computed from status + quantity
- Loading, error and empty states on the dashboard
- Unit tests on both sides (API + store/component tests)

## Beyond the brief

The core brief asked for the orders table, a create form, status updates,
search/filter, tests and documentation. This submission also covers the brief's
bonus items, plus a few extras:

- **JWT authentication** (bonus) — creating, updating and deleting orders needs a login; the list itself stays readable without one
- **Priority score** (bonus) — every order gets a 0–100 score and a High/Medium/Low label from its status and quantity
- **Live deployment** (bonus) — the frontend and API run as a single service on Render (link above)
- **Stat cards** — total and per-status counts at the top of the dashboard, backed by a dedicated `/api/orders/stats` endpoint that uses one aggregate query
- **Priority sorting** — the list can be ordered by urgency, highest score first, computed in SQL before pagination
- **Delete flow** — orders can be removed from the table (login required, with a confirm step)

## Tech stack

| Part     | Choice                                   | Why |
|----------|------------------------------------------|-----|
| Frontend | Vue 3 (Composition API) + Pinia + Vite   | Required by the task; Pinia keeps the order list, filters and pagination in one predictable store |
| Backend  | Node.js + Express                        | Same language as the frontend, minimal ceremony for a REST CRUD API |
| Database | SQLite via `better-sqlite3` | Zero setup for reviewers — no DB server to install; schema is plain SQL and ports directly to PostgreSQL |
| Auth     | JWT (`jsonwebtoken`) + `bcryptjs`        | Stateless tokens fit a dashboard API; passwords are hashed, never stored raw |
| Tests    | Vitest + Supertest (API), Vitest + Vue Test Utils (client) | One test runner across the stack |

Requires **Node.js 18+**.

## Project structure

```
.
├── client/                 # Vue 3 frontend
│   ├── src/
│   │   ├── api.js          # fetch wrapper for the API
│   │   ├── stores/         # Pinia stores (orders, auth)
│   │   ├── components/     # OrderTable, OrderForm, FilterBar, LoginForm, StatusPill
│   │   └── App.vue
│   └── tests/              # store + component tests
└── server/                 # Express API
    ├── schema.sql          # reference copy of the DB schema
    ├── src/
    │   ├── db.js           # SQLite setup, schema, seed data
    │   ├── routes/         # /api/orders, /api/auth
    │   ├── middleware/     # JWT check
    │   └── lib/            # validation, priority score
    └── tests/              # API + priority tests
```

## Getting started

**1. Start the API**

```bash
cd server
npm install
npm start          # http://localhost:4000
```

The database file (`server/data.db`) is created and seeded automatically on
first boot — 7 sample orders and one demo user.

**2. Start the frontend**

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

Vite proxies `/api` to the server, so no CORS config is needed in dev.

**Demo account** (for creating/updating orders):

```
email:    admin@sudu.local
password: admin123
```

## API reference

| Method | Endpoint              | Auth | Notes |
|--------|-----------------------|------|-------|
| POST   | `/api/auth/login`     | –    | Returns `{ token }` |
| GET    | `/api/orders`         | –    | Query: `search`, `status`, `sort` (`priority` for highest score first, default newest first), `page`, `limit`. Response: `{ data, total, page, limit }`, each order includes `priorityScore` and `priority` |
| GET    | `/api/orders/stats`   | –    | `{ total, byStatus }` — counts per status for the dashboard cards, from one aggregate query |
| GET    | `/api/orders/:id`     | –    | 404 if missing |
| POST   | `/api/orders`         | JWT  | Body: `{ productName, quantity, status? }` |
| PATCH  | `/api/orders/:id/status` | JWT | Body: `{ status }` — the common floor operation |
| PUT    | `/api/orders/:id`     | JWT  | Partial update of name/quantity/status |
| DELETE | `/api/orders/:id`     | JWT  | 204 on success |

Validation errors return `400` with a plain message; bad or missing tokens
return `401`.

## Architecture

```
Browser (Vue 3 + Pinia)
        │  fetch (JSON, JWT in Authorization header)
        ▼
Express API ── routes ── validation ── priority scoring
        │
        ▼
SQLite (production_orders, users)   ← schema.sql
```

The frontend never talks to the database directly; the store is the single
source of truth on the client and every mutation goes through the API, so the
same backend can serve a mobile app or another ERP module later.

## Scalability notes

How this would grow from a demo to thousands of orders across factories:

- **Pagination + indexes already in place.** The list endpoint is paginated and
  `status` / `product_name` are indexed, so reads stay flat as the table grows.
- **Move to PostgreSQL.** The SQL used is standard; swapping `better-sqlite3` for
  `pg` behind the same route handlers is a small change. SQLite was chosen only
  to make local review frictionless.
- **Split into services along domain lines.** Orders, inventory and auth are
  natural seams: the auth middleware and the `/api/orders` router can be lifted
  into separate services behind an API gateway with no client changes.
- **Cache the hot reads.** The order list for a factory is read far more often
  than it changes — a short-TTL Redis cache (invalidated on writes) would take
  most read load off the database.
- **Stateless API.** JWT auth means any number of API instances can sit behind
  a load balancer; no session store to share.
- **Priority score as a service.** Today it is a pure function; with real data
  it could become a small ML model (lead time, machine load, order value)
  without changing the API shape.

## Testing

```bash
cd server && npm test     # API endpoints, auth guard, validation, priority scoring
cd client && npm test     # orders store (fetch/filter/status flows), StatusPill component
```

The API tests run against an in-memory database, so they don't touch your
seeded data. Core logic covered: order creation (happy path + unauthorised +
invalid payload), status updates, search/filter behaviour, the stats endpoint,
priority sorting, and the priority
rules (large pending orders score high, finished orders score zero, quantity
contribution is capped).

## How this fits SuDu AI's goal of automating 80% of routine manufacturing work

Most of what an operations team does with production orders is routine:
checking what is pending, chasing the orders that matter, and keeping statuses
up to date. This dashboard attacks exactly that layer — orders are visible in
one place instead of scattered spreadsheets, the priority score automatically
surfaces the orders a human would otherwise have to hunt for every morning,
and status changes are a single click that propagates instantly. It is a small
example of the same pattern SuDu applies at ERP scale: let the system watch,
rank and update the routine work, so people only step in where judgement is
actually needed.

## AI Usage Log

AI assistance was used during this task, as encouraged. I used it where it
speeds up routine work — the brief breakdown, the first draft of the code and
the first set of tests. The design decisions, the changes on top of that draft,
the full code review and the final verification are my own work.

1. **Understanding the task brief**
   - Prompt: "Explain this pre-task document in simple words — what exactly has to be built, what are the deliverables and deadlines?"
   - Used for: breaking the brief into a checklist (features, tests, docs) before writing any code. The technical choices were mine — e.g. I picked SQLite over MongoDB so the reviewer needs zero setup.

2. **Initial implementation pass**
   - Prompt: "Build a production order dashboard: Vue 3 + Pinia frontend, Express API, CRUD for production orders with search/filter, JWT auth, and a rule-based priority score. Keep the code natural and modular."
   - Output: first working version of the server and client structure.
   - What I changed after reviewing it: simplified the auth flow (writes protected, reads open), rewrote the seed data with realistic manufacturing products, adjusted the priority formula so quantity points are capped, and split status updates into their own PATCH endpoint.

3. **Testing**
   - Prompt: "Write Vitest tests for the orders API covering create, validation failure, unauthorised create, status update and filtering."
   - Used as a starting point; I added the priority-score edge cases (completed = 0, cap at 100) and the store tests myself after running the suite.

4. **Full code review (done by me)**
   - Once the code was ready, I reviewed the complete codebase file by file to make sure the AI had not introduced anything wrong — I checked the auth middleware, the validation rules, the SQL queries and the priority formula by hand.
   - I then ran the full test suite (backend + frontend), built the frontend with `vite build` and smoke-tested the API live with curl, and fixed what I found during the review before finalising.

I can walk through any part of the code in the interview.

## Possible improvements

- Role-based access (operator vs supervisor) instead of a single demo login
- Real-time updates with WebSockets when an order changes on another terminal
- Due dates on orders, feeding a smarter priority model
- Docker Compose for one-command setup of client + server
