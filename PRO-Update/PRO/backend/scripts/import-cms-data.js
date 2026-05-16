import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/cafe_system";
const projectRoot = path.resolve(process.cwd(), "..");
const cmsDir = path.join(projectRoot, "CMS");

function convertExtendedJson(value) {
  if (Array.isArray(value)) {
    return value.map(convertExtendedJson);
  }

  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length === 1 && keys[0] === "$oid") {
      return new mongoose.Types.ObjectId(value.$oid);
    }
    if (keys.length === 1 && keys[0] === "$date") {
      return new Date(value.$date);
    }

    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = convertExtendedJson(v);
    }
    return out;
  }

  return value;
}

async function importCollection(fileName, collectionName) {
  const fullPath = path.join(cmsDir, fileName);
  const raw = await fs.readFile(fullPath, "utf8");
  const parsed = JSON.parse(raw);
  const docs = convertExtendedJson(parsed);

  const collection = mongoose.connection.collection(collectionName);
  await collection.deleteMany({});

  if (!Array.isArray(docs) || docs.length === 0) {
    console.log(`- ${collectionName}: no data`);
    return;
  }

  await collection.insertMany(docs, { ordered: false });
  console.log(`- ${collectionName}: imported ${docs.length} documents`);
}

async function main() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`Connected to MongoDB: ${mongoose.connection.name}`);

    await importCollection("cafe_system.users.json", "users");
    await importCollection("cafe_system.menus.json", "menus");
    await importCollection("cafe_system.mealrecords.json", "mealrecords");
    await importCollection("cafe_system.notifications.json", "notifications");

    console.log("CMS data import completed.");
  } catch (error) {
    console.error("Import failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
