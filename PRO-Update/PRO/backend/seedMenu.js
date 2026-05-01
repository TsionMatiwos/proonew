import mongoose from "mongoose";
import dotenv from "dotenv";
import Menu from "./models/Menu.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";

const menus = [
  {
    date: new Date(),
    breakfast: {
      main: "ቸቸብሳ",
      side: "ወተት",
      beverage: "ሻይ",
      calories: 350,
      vegetarian: false,
      vegan: false,
      halal: true,
      allergens: ["gluten"]
    },
    lunch: {
      main: "ሩዝ ከበርቤ",
      side: "ወተት",
      beverage: "ውሃ",
      calories: 550,
      vegetarian: true,
      vegan: false,
      halal: true,
      allergens: ["gluten"]
    },
    dinner: {
      main: "ፓስታ ከሶስ",
      side: "ሰለጠም",
      beverage: "ጁስ",
      calories: 650,
      vegetarian: false,
      vegan: false,
      halal: true,
      allergens: ["gluten", "dairy"]
    },
    status: "published",
    createdBy: null, // Will be set after creating admin user
    prices: {
      student: 0,
      staff: 25,
      guest: 50
    },
    availableServings: {
      breakfast: 500,
      lunch: 500,
      dinner: 500
    }
  },
  {
    date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    breakfast: {
      main: "ፈንጣጣ",
      side: "ምርሳ",
      beverage: "ማልት",
      calories: 400,
      vegetarian: true,
      vegan: false,
      halal: true,
      allergens: ["eggs", "dairy"]
    },
    lunch: {
      main: "ዶሮ ወት",
      side: "ሰለጠም",
      beverage: "ውሃ",
      calories: 600,
      vegetarian: false,
      vegan: false,
      halal: true,
      allergens: []
    },
    dinner: {
      main: "ምሽላ",
      side: "እንቁላል",
      beverage: "ጁስ",
      calories: 500,
      vegetarian: false,
      vegan: false,
      halal: true,
      allergens: ["eggs"]
    },
    status: "published",
    createdBy: null,
    prices: {
      student: 0,
      staff: 25,
      guest: 50
    },
    availableServings: {
      breakfast: 500,
      lunch: 500,
      dinner: 500
    }
  }
];

async function seedMenu() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Mongo connected");

    // Get admin user to set as createdBy
    const admin = await mongoose.connection.db.collection('users').findOne({ role: "Admin" });
    const adminId = admin?._id;

    for (const menuData of menus) {
      const existing = await Menu.findOne({ 
        date: { 
          $gte: new Date(menuData.date.setHours(0, 0, 0, 0)), 
          $lt: new Date(menuData.date.setHours(23, 59, 59, 999)) 
        } 
      });
      
      if (existing) {
        console.log(`Menu already exists for date: ${menuData.date.toDateString()}`);
        continue;
      }

      if (adminId) {
        menuData.createdBy = adminId;
      }

      await Menu.create(menuData);
      console.log(`Created menu for: ${menuData.date.toDateString()}`);
    }

    console.log("Menu seeding complete");
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

seedMenu();
