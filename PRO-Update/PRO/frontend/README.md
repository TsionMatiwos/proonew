# University Cafe Management System – Frontend

React + Vite + Tailwind CSS UI for Bahir Dar University Cafe Management System.

## Tech Stack

- React (Vite)
- Tailwind CSS
- React Router
- Axios

## Setup

```bash
cd frontend
npm install
```

## Run

```bash
npm run dev
```

Open the URL printed in the terminal (usually `http://localhost:5173`).

## Login (3 roles, one login page)

After seeding the backend (`cd backend && node seed.js`), use:

- Admin: `admin@bdu.edu` / `Admin@123`
- Cafe Staff: `staff@bdu.edu` / `Staff@123`
- Student: `student@bdu.edu` / `Student@123`

The login page will:

- Authenticate via `POST http://localhost:5000/api/auth/login`
- Store the JWT in `localStorage`
- Redirect automatically based on role:
  - `Admin` → `/admin`
  - `CafeStaff` → `/staff`
  - `Student` → `/student`

