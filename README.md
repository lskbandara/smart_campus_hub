# Smart Campus Operations Hub — IT3030 PAF 2026

**Group 88** | Programming Applications and Frameworks

A web application for managing a university campus — browse facilities, book rooms, report maintenance issues, and receive notifications. The frontend is branded **SmartUni**.

---

## Table of Contents

1. [What does this app do?](#what-does-this-app-do)
2. [Resource Management Module (Facilities & Assets)](#resource-management-module-facilities--assets) ⭐
3. [Other Modules (Overview)](#other-modules-overview)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [Prerequisites](#prerequisites)
7. [Setup Guide (Step by Step)](#setup-guide-step-by-step)
8. [Test the Resource Management Module](#test-the-resource-management-module)
9. [API Reference — Facilities](#api-reference--facilities)
10. [Environment Variables (Optional)](#environment-variables-optional)
11. [Troubleshooting](#troubleshooting)
12. [Team & Branching](#team--branching)

---

## What does this app do?

Smart Campus helps students and staff manage day-to-day campus operations in one place:

| Feature | Who uses it | What you can do |
|---------|-------------|-----------------|
| **Resource Management** | Everyone / Admins | Browse classrooms, labs, and halls; admins add, edit, and remove facilities |
| **Booking Management** | Students, Staff, Admins | Request and approve room bookings |
| **Incident Ticketing** | Students, Technicians, Admins | Report campus issues and track repairs |
| **Auth & Notifications** | Everyone | Sign up, log in, Google OAuth, profile, alerts |

**User roles:**
- **USER** — browse resources, make bookings, report tickets
- **TECHNICIAN** — handle assigned maintenance tickets
- **ADMIN** — full access including resource management and approvals

---

## Resource Management Module (Facilities & Assets) ⭐

> **This is the module developed by Group 88 (Member 1).**  
> It is the **Facilities & Assets Catalogue** — a central directory of every bookable campus resource.

### What problem does it solve?

Universities have many rooms and facilities (classrooms, labs, auditoriums, sports halls). Before booking, users need to know **what exists**, **where it is**, **how many people it fits**, and **whether it is available**. Admins need a simple way to keep that catalogue up to date.

### What can users do?

| Action | Page | Login required? |
|--------|------|-----------------|
| Browse all facilities | `/resources` | Yes |
| View facility details (image, location, capacity, description) | `/resources/:id` | Yes |
| Add / edit / delete facilities | `/admin/resources` | Yes — **ADMIN only** |

### Facility data fields

Each facility stored in MongoDB (`facilities` collection) has:

| Field | Description | Example |
|-------|-------------|---------|
| `name` | Display name | `Main Building` |
| `type` | Category | `Classroom`, `Lab`, `Auditorium` |
| `capacity` | Max people | `137` |
| `location` | Room / building | `A408` |
| `status` | Availability label | `available`, `unavailable` |
| `description` | Short details | `Non AC, projector included` |
| `imageUrl` | Photo URL or base64 | `https://...` or `data:image/...` |
| `availabilityWindows` | Optional schedule text | `Mon–Fri 8:00–18:00` |

### How it connects to other modules

- **Booking module** uses facility IDs when creating a reservation (`resourceId` in booking requests).
- **Ticketing module** can reference a facility when reporting an issue in a specific room.
- Browsing facilities (`GET /api/facilities`) is **public** — no login needed for the API call, but the React pages require authentication.

### Key files (Resource Management)

**Backend**
```
smart-campus-api/src/main/java/com/smartcampus/smart_campus_api/
├── controller/resource/FacilityController.java   # REST endpoints
├── service/resource/FacilityService.java         # Business logic
├── repository/resource/FacilityRepository.java   # MongoDB access
└── model/resource/Facility.java                  # Data model
```

**Frontend**
```
smart-campus-client/src/
├── pages/resources/ResourcesPage.jsx             # Browse facilities (grid view)
├── pages/resources/ResourceDetailPage.jsx        # Single facility details
├── pages/admin/AdminResourcesManagementPage.jsx # Admin CRUD panel
└── api/facilityApi.js                            # API calls
```

---

## Other Modules (Overview)

| Module | Branch | Main routes |
|--------|--------|-------------|
| Bookings | `feature/module-b-bookings` | `/booking/*`, `/admin/booking/*` |
| Incident Ticketing | `feature/module-c-tickets` | `/tickets`, `/maintenance/*` |
| Auth & Notifications | `feature/module-d-notifications-auth` | `/login`, `/signup`, `/notifications` |

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| Backend | Java 21, Spring Boot 3.3, Spring Data MongoDB, Spring Security, JWT, OAuth 2.0 |
| Frontend | React 19, Vite, React Router, Axios, Tailwind CSS |
| Database | MongoDB Atlas (cloud — already configured) |
| CI/CD | GitHub Actions (`.github/workflows/build.yml`) |

---

## Project Structure

```
IT3030-PAF-2026-Smart-Campus-Group-88-main/
├── smart-campus-api/          # Spring Boot REST API (port 8080)
│   ├── mvnw / mvnw.cmd        # Maven wrapper — no global Maven install needed
│   ├── .env.example           # Optional secrets template
│   └── src/main/resources/
│       ├── application.properties
│       └── application-local.properties   # Port 8081 if 8080 is busy
│
├── smart-campus-client/       # React app (port 5173)
│   ├── .env.example
│   └── src/
│
└── README.md
```

---

## Prerequisites

Install these **before** you start:

| Tool | Minimum version | How to check | Download |
|------|-----------------|--------------|----------|
| **Java JDK** | 21+ | `java -version` | [Adoptium](https://adoptium.net/) |
| **Node.js** | 20+ | `node -v` | [nodejs.org](https://nodejs.org/) |
| **npm** | (comes with Node) | `npm -v` | — |
| **Git** | any recent | `git --version` | [git-scm.com](https://git-scm.com/) |

> **MongoDB:** You do **not** need to install MongoDB locally. The API connects to a shared MongoDB Atlas database (configured in `application.properties`).

> **Maven:** You do **not** need to install Maven. Use the included wrapper: `mvnw` (Mac/Linux) or `mvnw.cmd` (Windows).

---

## Setup Guide (Step by Step)

### Step 1 — Clone the repository

```bash
git clone <your-repo-url>
cd IT3030-PAF-2026-Smart-Campus-Group-88-main
```

### Step 2 — Start the backend (API)

Open a terminal in the `smart-campus-api` folder.

**Windows (PowerShell):**
```powershell
cd smart-campus-api

# Default — runs on http://localhost:8080
.\mvnw.cmd spring-boot:run

# If port 8080 is already in use:
$env:SPRING_PROFILES_ACTIVE="local"
.\mvnw.cmd spring-boot:run
# → runs on http://localhost:8081
```

**Mac / Linux:**
```bash
cd smart-campus-api

# Default — port 8080
./mvnw spring-boot:run

# If port 8080 is busy:
SPRING_PROFILES_ACTIVE=local ./mvnw spring-boot:run
# → port 8081
```

**Wait until you see:** `Started SmartCampusApiApplication`

**Verify the API is running:**

Open in browser or run:
```
http://localhost:8080/api/health
```
Expected response:
```json
{"status":"UP","service":"Smart Campus API"}
```
(Use port `8081` if you started with the `local` profile.)

**Verify facilities endpoint (no login needed):**
```
http://localhost:8080/api/facilities
```
You should see a JSON list of campus facilities.

---

### Step 3 — Configure the frontend

Open a **second terminal** in the `smart-campus-client` folder.

```bash
cd smart-campus-client
npm install
```

Create a local environment file:

**Windows:**
```powershell
copy .env.example .env.local
```

**Mac / Linux:**
```bash
cp .env.example .env.local
```

Edit `.env.local` and set the API URL to match your backend port:

```env
# If backend runs on default port:
VITE_API_URL=http://localhost:8080

# If you used the "local" profile:
VITE_API_URL=http://localhost:8081
```

---

### Step 4 — Start the frontend

```bash
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).  
If port 5173 is busy, Vite will automatically use `5174` — that is normal.

---

### Step 5 — Create an account and log in

1. Go to `http://localhost:5173/login` (or the port Vite shows).
2. Click **Sign up** and register with:
   - **Name** (required)
   - **Email**
   - **Password** (minimum 8 characters)
3. After signup you are redirected to the **Dashboard**.

---

## Test the Resource Management Module

### A. Browse facilities (any logged-in user)

1. Log in as a regular user.
2. Open **Resources** from the sidebar → `/resources`.
3. You should see a grid of facility cards (name, type, location, capacity, image).
4. Click **View Details** on any card → `/resources/:id` for full information.

### B. Manage facilities (admin only)

Add, edit, and delete require the **ADMIN** role.

1. Log in with an account that has the `ADMIN` role.
2. Go to **Admin → Resources** → `/admin/resources`.
3. Use **Add Facility** to create a new entry.
4. Use **Edit** or **Delete** on existing rows.

**Required fields when adding a facility:** name, type, capacity, location.

**If you don't have an admin account yet**, ask your team lead to assign the `ADMIN` role, or update your user document in MongoDB Atlas (`users` collection → add `"ADMIN"` to the `roles` array).

### C. Test with curl / Postman (API only)

**Get all facilities (no token needed):**
```bash
curl http://localhost:8080/api/facilities
```

**Add a facility (ADMIN token required):**
```bash
curl -X POST http://localhost:8080/api/facilities \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Computer Lab 1",
    "type": "Lab",
    "capacity": 40,
    "location": "B201",
    "status": "available",
    "description": "40 PCs, air conditioned"
  }'
```

---

## API Reference — Facilities

Base URL: `http://localhost:8080` (or `8081` with `local` profile)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/facilities` | None | List all facilities |
| `POST` | `/api/facilities` | ADMIN | Create a new facility |
| `PUT` | `/api/facilities/{id}` | ADMIN | Update a facility |
| `DELETE` | `/api/facilities/{id}` | ADMIN | Delete a facility |

**Example response (`GET /api/facilities`):**
```json
[
  {
    "id": "69ec8b2e453aad435a4f3abc",
    "name": "Main Building",
    "type": "Classroom",
    "capacity": 137,
    "location": "A408",
    "status": "available",
    "description": "Non AC",
    "imageUrl": "data:image/...",
    "availabilityWindows": null
  }
]
```

---

## Environment Variables (Optional)

These are **not required** for basic signup/login and resource browsing. They unlock extra features.

### Backend — `smart-campus-api/.env`

Copy from `.env.example`:
```bash
cp .env.example .env    # Mac/Linux
copy .env.example .env  # Windows
```

| Variable | Purpose |
|----------|---------|
| `JWT_SECRET` | Secure token signing (change in production) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | "Sign in with Google" button |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | Forgot-password OTP emails (Gmail app password) |
| `CORS_ALLOWED_ORIGINS` | Frontend URL if not `localhost:5173` |

### Frontend — `smart-campus-client/.env.local`

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | Backend URL (must match your API port) |

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| **Port 8080 already in use** | Run with `SPRING_PROFILES_ACTIVE=local` (uses port **8081**). Update `VITE_API_URL` in `.env.local` to match. |
| **Port 5173 already in use** | Vite auto-switches to 5174. CORS already allows both ports. |
| **`mvn` command not found** | Use `.\mvnw.cmd` (Windows) or `./mvnw` (Mac/Linux) instead. |
| **Frontend can't reach API** | Check `VITE_API_URL` in `.env.local` matches the backend port. Restart `npm run dev` after changing `.env.local`. |
| **Resources page shows "Failed to load"** | Confirm API is running (`/api/health` returns UP) and `GET /api/facilities` works in the browser. |
| **Can't add/edit facilities (403 Forbidden)** | Your account needs the **ADMIN** role. |
| **Google login doesn't work** | Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in backend `.env`. Redirect URI must be `http://localhost:8080/login/oauth2/code/google` (or `8081` with local profile). |
| **Java version error** | Install JDK 21 or newer. |

---

## Team & Branching

### Branch strategy

| Branch | Purpose |
|--------|---------|
| `main` | Stable, tested code |
| `dev` | Integration branch |
| `feature/module-a-resources` | **Resource Management** (Facilities & Assets) |
| `feature/module-b-bookings` | Booking Management |
| `feature/module-c-tickets` | Incident Ticketing |
| `feature/module-d-notifications-auth` | Notifications + OAuth |

### Team contributions

| Member | Module | Key endpoints / pages |
|--------|--------|------------------------|
| **Member 1** | **Facilities & Assets (Resource Management)** | `GET/POST/PUT/DELETE /api/facilities` · `/resources` · `/admin/resources` |
| Member 2 | Booking Management | `/api/bookings/*` · `/booking/*` |
| Member 3 | Incident Ticketing | `/api/tickets/*` · `/maintenance/*` |
| Member 4 | Notifications + OAuth | `/api/auth/*` · `/api/notifications/*` |

---

## Quick Reference — Start Everything

**Terminal 1 (API):**
```powershell
cd smart-campus-api
.\mvnw.cmd spring-boot:run
```

**Terminal 2 (Frontend):**
```powershell
cd smart-campus-client
npm install
npm run dev
```

**Then open:** `http://localhost:5173` → Sign up → **Resources** (sidebar)

---

## Application Screenshots

Login Page
<img width="1647" height="861" alt="login page" src="https://github.com/user-attachments/assets/c748c67a-eb6f-4823-88c6-d4260297e93a" />

Signup page
<img width="1650" height="862" alt="signup page" src="https://github.com/user-attachments/assets/4aac2b40-7759-4a1a-9fc2-fa4f8abe5fe7" />

User Dashboard
<img width="1632" height="870" alt="dashboard" src="https://github.com/user-attachments/assets/a4ae1134-6c65-42b8-92b5-10f25b63fcdb" />

Resource pages
<img width="1636" height="861" alt="resource page" src="https://github.com/user-attachments/assets/045d5010-5214-468f-9ddf-37012259bf56" />

<img width="1627" height="872" alt="resource description page" src="https://github.com/user-attachments/assets/459b903c-b985-475a-9a7b-5048b0eed402" />

Admin Dashboard
<img width="1652" height="862" alt="admin dashboard" src="https://github.com/user-attachments/assets/ad31abb0-9837-434f-983a-36025a602035" />

Admin Resource page
<img width="1651" height="852" alt="admin resource page" src="https://github.com/user-attachments/assets/8d778159-16c0-4953-950e-95160d9552bf" />

Add new resource
<img width="1632" height="855" alt="add new resource" src="https://github.com/user-attachments/assets/38546700-1805-4271-bfbf-7a531c8fd433" />

edit resource details
<img width="1622" height="867" alt="edit resource" src="https://github.com/user-attachments/assets/a3a5d7f2-473c-492d-951c-2e00a96846b0" />








*IT3030 PAF 2026 — Smart Campus Group 88*
