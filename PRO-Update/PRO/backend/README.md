# University Cafe Management System – Backend

Node.js/Express/MongoDB API for Bahir Dar University Cafe Management System.

## Tech Stack

- Express.js
- MongoDB with Mongoose
- JWT authentication
- Role-based access (Admin, CafeStaff, Student)

## Setup

```bash
cd backend
npm install
cp .env.example .env   # or create .env manually
```

Edit `.env`:

```env
MONGO_URI=mongodb://localhost:27017/cafe_system
JWT_SECRET=supersecretjwt
PORT=5000
```

## Run

```bash
npm run dev   # with nodemon
# or
npm start
```

API base URL: `http://localhost:5000/api`

## Seed default users

```bash
node seed.js
```

This creates three accounts:

- Admin – email: `admin@bdu.edu`, password: `Admin@123`
- Cafe staff – email: `staff@bdu.edu`, password: `Staff@123`
- Student – email: `student@bdu.edu`, password: `Student@123`

