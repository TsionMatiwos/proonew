import { connectDB, disconnectDB, getConnectionStatus } from './flexible-connection.js';
import User from './models/User.js';
import MealRecord from './models/MealRecord.js';
import Menu from './models/Menu.js';
import Notification from './models/Notification.js';

// Export all models
export {
  User,
  MealRecord,
  Menu,
  Notification
};

// Export connection functions
export {
  connectDB,
  disconnectDB,
  getConnectionStatus
};

// Initialize database connection
export const initializeDatabase = async () => {
  try {
    await connectDB();
    console.log('🗄️ Database models initialized successfully');

    // Test basic database operations
    const status = getConnectionStatus();
    console.log('📊 Database Status:', status);

    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    return false;
  }
};

// Graceful shutdown handler
process.on('SIGINT', async () => {
  console.log('\n🔄 Received SIGINT, closing database connection...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Received SIGTERM, closing database connection...');
  await disconnectDB();
  process.exit(0);
});

export default {
  User,
  MealRecord,
  Menu,
  Notification,
  connectDB,
  disconnectDB,
  getConnectionStatus,
  initializeDatabase
};
