import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const uri = process.env.MONGO_URI;
console.log('MONGO_URI:', uri ? uri.replace(/:([^@]+)@/, ':****@') : 'NOT SET');
console.log('');

if (!uri) {
  console.error('❌ MONGO_URI is not defined in .env file');
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log('✅ Connected!');
  console.log('Database:', mongoose.connection.name);
  await mongoose.disconnect();
} catch (err) {
  console.error('❌ Error:', err.message);
  console.log('\nFull error:', err);
}
