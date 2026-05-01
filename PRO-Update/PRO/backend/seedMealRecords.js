import mongoose from "mongoose";
import dotenv from "dotenv";
import MealRecord from "./models/MealRecord.js";
import User from "./models/User.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";

const mealRecords = [
  // Today's meals
  {
    date: new Date(),
    mealType: "Breakfast",
    expectedMealTime: new Date(new Date().setHours(7, 30, 0, 0)),
    verificationMethod: "face",
    servingLocation: "main_cafe"
  },
  {
    date: new Date(),
    mealType: "Lunch",
    expectedMealTime: new Date(new Date().setHours(12, 30, 0, 0)),
    verificationMethod: "face",
    servingLocation: "main_cafe"
  },
  // Yesterday's meals
  {
    date: new Date(Date.now() - 24 * 60 * 60 * 1000),
    mealType: "Breakfast",
    expectedMealTime: new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(7, 30, 0, 0),
    verificationMethod: "face",
    servingLocation: "main_cafe"
  },
  {
    date: new Date(Date.now() - 24 * 60 * 60 * 1000),
    mealType: "Lunch",
    expectedMealTime: new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(12, 30, 0, 0),
    verificationMethod: "face",
    servingLocation: "main_cafe"
  },
  {
    date: new Date(Date.now() - 24 * 60 * 60 * 1000),
    mealType: "Dinner",
    expectedMealTime: new Date(Date.now() - 24 * 60 * 60 * 1000).setHours(18, 30, 0, 0),
    verificationMethod: "face",
    servingLocation: "main_cafe"
  }
];

async function seedMealRecords() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Mongo connected");

    // Get student and staff users
    const student = await User.findOne({ role: "Student" });
    const staff = await User.findOne({ role: "CafeStaff" });

    if (!student || !staff) {
      console.log("Student or staff user not found. Please run seed.js first.");
      return;
    }

    for (const mealData of mealRecords) {
      // Check if record already exists
      const existing = await MealRecord.findOne({
        studentId: student._id,
        date: mealData.date,
        mealType: mealData.mealType
      });

      if (existing) {
        console.log(`Meal record already exists for ${mealData.date.toDateString()} - ${mealData.mealType}`);
        continue;
      }

      await MealRecord.create({
        ...mealData,
        studentId: student._id,
        verifiedBy: staff._id,
        verificationTime: new Date()
      });

      console.log(`Created meal record: ${mealData.date.toDateString()} - ${mealData.mealType}`);
    }

    console.log("Meal records seeding complete");
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seedMealRecords();
