import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";

const users = [
  {
    name: "System Administrator",
    email: "admin@bdu.edu",
    password: "Admin@123",
    role: "Admin",
  },
  {
    name: "Main Cafe Staff",
    email: "staff@bdu.edu",
    password: "Staff@123",
    role: "CafeStaff",
  },
  {
    name: "Sample Student",
    email: "student@bdu.edu",
    password: "Student@123",
    role: "Student",
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log("Mongo connected");

    for (const u of users) {
      const existing = await User.findOne({ email: u.email });
      if (existing) {
        console.log(`User already exists: ${u.email}`);
        continue;
      }
      const hashed = await bcrypt.hash(u.password, 10);
      await User.create({
        name: u.name,
        email: u.email,
        password: hashed,
        role: u.role,
      });
      console.log(`Created user: ${u.email}`);
    }

    console.log("Seeding complete");
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seed();

