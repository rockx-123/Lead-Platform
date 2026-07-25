# Pipeline — Lead Management Platform

A lead management application a small sales team could actually use: a public capture form, an authenticated dashboard with role-based permissions, a full lead lifecycle (status, assignment, notes, activity trail), and a documented JSON API.

Built for the Digital Heroes Full Stack Development assessment — **Task A**.

---

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React (Vite) + Tailwind CSS + React Router | Fast dev loop, full control over the design system, no framework lock-in |
| Backend | Node.js + Express | Matches the job's stated stack; explicit, easy to reason about middleware/permissions |
| Database | MongoDB + Mongoose | Named directly in the role's requirements |
| Auth | Custom JWT (short-lived access token + httpOnly refresh cookie) | Demonstrates the actual auth mechanics being evaluated, rather than hiding them behind a library |
| Tests | Jest + Supertest + mongodb-memory-server | Isolated, no external DB needed to run the suite |

---

## 2. Architecture

```
lead-platform/
├── backend/
│   └── src/
│       ├── models/        User, Lead, ActivityLog (Mongoose schemas)
│       ├── controllers/   business logic (auth, leads)
│       ├── routes/        route definitions + input validation
│       ├── middleware/    requireAuth, requireRole, error handler
│       ├── utils/         tokens, ApiError, activity logger, seed script
│       └── tests/         auth + lead lifecycle test suites
└── frontend/
    └── src/
        ├── pages/          PublicCapture, Login, Leads, LeadDetail, AdminUsers
        ├── components/     DashboardLayout, PipelineTrack, ProtectedRoute, UI primitives
        ├── context/        AuthContext, ToastContext
        └── lib/            api client (axios + silent token refresh), constants
```

**Data model**

- `User` — name, email, hashed password, role (`admin` | `member`), active flag, refresh-token version (for invalidating sessions).
- `Lead` — contact fields, `status` (pipeline stage), `assignedTo` (ref → User, nullable), embedded `notes[]` (each with author + timestamp).
- `ActivityLog` — one append-only row per meaningful change to a lead (`lead_created`, `status_changed`, `assigned`, `unassigned`, `note_added`). Kept as a **separate collection**, not embedded in `Lead`, so the audit trail can never be edited or lost when a lead document is updated, and so admins can query/report on activity independently.

**Permission model** (enforced server-side on every route, not just hidden in the UI):

| Action | Admin | Member |
|---|---|---|
| View all leads | ✅ | ❌ (only leads assigned to them) |
| View/update an unassigned or another member's lead | ✅ | ❌ → `403` |
| Change status of own assigned lead | ✅ | ✅ |
| Reassign a lead | ✅ | ❌ → `403` |
| Add notes to accessible lead | ✅ | ✅ |
| Delete a lead | ✅ | ❌ → `403` |
| Create/list team accounts | ✅ | ❌ → `403` |

The same `canAccessLead()` check is used by every read *and* write endpoint on leads, so the rule can't drift between routes.

---

## 3. Running locally

### Backend

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI and JWT secrets
npm install
npm run seed               # creates demo admin/member accounts + sample leads
npm run dev                # http://localhost:5000
```

### Frontend

```bash
cd frontend
cp .env.example .env       # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                # http://localhost:5173
```

### Tests

```bash
cd backend
npm test
```

Uses `mongodb-memory-server` to spin up an isolated, ephemeral MongoDB instance — no external database needed. Runs automatically on every push via GitHub Actions (`.github/workflows/backend-tests.yml`).

---

## 4. API documentation

Base URL: `/api`. All responses are JSON in the shape `{ success: boolean, data?: ..., error?: { message, details? } }`.

### Auth

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/auth/login` | — | `{ email, password }` → `{ user, accessToken }` + sets httpOnly refresh cookie. `401` on bad credentials. |
| `POST` | `/auth/refresh` | refresh cookie | Issues a new access token. `401` if cookie missing/invalid/expired. |
| `POST` | `/auth/logout` | — | Clears the refresh cookie. |
| `GET` | `/auth/me` | Bearer token | Returns the current user. |
| `POST` | `/auth/users` | Bearer token, **admin** | Creates a team account. `{ name, email, password, role }`. `409` if email taken. |
| `GET` | `/auth/users` | Bearer token, **admin** | Lists active team members (used to populate assignment dropdowns). |

### Leads

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/public/leads` | — (rate-limited: 10 / 15 min / IP) | Public capture form. `{ name, email, phone?, company?, message? }` → `201`, creates lead with `status: "new"`. `400` on invalid payload. |
| `GET` | `/leads` | Bearer token | Paginated, filterable list. See query params below. Members are automatically scoped to their own assigned leads server-side. |
| `GET` | `/leads/:id` | Bearer token | Single lead with populated assignee + note authors. `403` if a member requests a lead not assigned to them. `404` if not found. |
| `PATCH` | `/leads/:id` | Bearer token | Update `status` and/or `assignedTo`. Reassignment is **admin-only** (`403` for members). Writes to the activity trail. |
| `POST` | `/leads/:id/notes` | Bearer token | `{ text }` → appends a timestamped note. `201`. |
| `GET` | `/leads/:id/activity` | Bearer token | Full activity trail for a lead, most recent first. |
| `DELETE` | `/leads/:id` | Bearer token, **admin** | Deletes a lead and its activity log. |

**`GET /leads` query parameters**

| Param | Type | Example | Notes |
|---|---|---|---|
| `page` | int | `?page=2` | Default `1` |
| `limit` | int | `?limit=20` | Default `10`, max `100` |
| `status` | string (comma-separated) | `?status=new,contacted` | Filters to any of the given pipeline stages |
| `assignedTo` | ObjectId \| `"unassigned"` | `?assignedTo=64f...` | Admin only — ignored (overridden) for members |
| `search` | string | `?search=acme` | Full-text search across name/email/company |
| `sort` | string | `?sort=-createdAt` | `-` prefix = descending. Default `-createdAt` |

Example response:

```json
{
  "success": true,
  "data": {
    "leads": [ { "id": "...", "name": "...", "status": "contacted", "assignedTo": { "id": "...", "name": "..." }, "notes": [...] } ],
    "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5, "hasNextPage": true, "hasPrevPage": false }
  }
}
```

### Status codes used

`200` OK · `201` Created · `400` validation error · `401` not authenticated / bad credentials · `403` authenticated but not permitted · `404` not found · `409` conflict (duplicate email) · `429` rate limited · `500` unexpected server error.

---

## 5. Deployment (Render, free tier)

1. Push this repo to GitHub.
2. **Backend** — Render → New → Web Service → connect the repo, root directory `backend`, build command `npm install`, start command `npm start`. Add environment variables from `.env.example` (use a MongoDB Atlas free-tier cluster for `MONGO_URI`, generate real random strings for the two JWT secrets). Set `CLIENT_ORIGINS` to your frontend's Render URL once you have it. After first deploy, run `npm run seed` once via Render's shell tab (or a one-off job) to create demo accounts.
3. **Frontend** — Render → New → Static Site → connect the repo, root directory `frontend`, build command `npm install && npm run build`, publish directory `dist`. Set `VITE_API_URL` to your backend's Render URL + `/api`.
4. Update the backend's `CLIENT_ORIGINS` env var with the final frontend URL and redeploy the backend so CORS allows it.

**Live app:** https://lead-platform-1-px9h.onrender.com
**API base URL:** https://lead-platform-hn6y.onrender.com/api
**Demo credentials:**
- Admin — `admin@digitalheroes.test` / `Admin@12345`
- Member — `member@digitalheroes.test` / `Member@12345`

(Change `SEED_ADMIN_PASSWORD` / `SEED_MEMBER_PASSWORD` in production before seeding if you want different credentials.)

---

## 6. Design notes

The UI intentionally leans into a glassmorphism style — translucent, blurred panels over a soft gradient-mesh background, rounded-2xl corners, a coral→violet accent — closer to a modern consumer product (Swiggy, Meetmux) than a typical internal admin panel, since the brief asked for something attractive and eye-catching rather than a bare CRUD screen. The one recurring "signature" element is the **pipeline track**: a small dot-progression next to every lead showing exactly where it sits in the lifecycle (new → contacted → qualified → proposal, or a closed won/lost pill) — a genuine encoding of the domain concept rather than decoration.
