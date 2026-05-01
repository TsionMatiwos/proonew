import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Multiple connection options for different environments
const CONNECTION_OPTIONS = {
  // Local MongoDB (default)
  local: {
    uri: process.env.MONGO_URI_LOCAL || 'mongodb://localhost:27017/cafe_system_mobile',
    name: 'Local MongoDB'
  },
  // MongoDB Atlas (cloud)
  atlas: {
    uri: process.env.MONGO_URI_ATLAS || 'mongodb+srv://username:password@cluster.mongodb.net/cafe_system_mobile',
    name: 'MongoDB Atlas'
  },
  // Remote MongoDB server
  remote: {
    uri: process.env.MONGO_URI_REMOTE || 'mongodb://192.168.1.100:27017/cafe_system_mobile',
    name: 'Remote MongoDB Server'
  },
  // Docker MongoDB
  docker: {
    uri: process.env.MONGO_URI_DOCKER || 'mongodb://host.docker.internal:27017/cafe_system_mobile',
    name: 'Docker MongoDB'
  }
};

// Get preferred connection type from environment
const CONNECTION_TYPE = process.env.CONNECTION_TYPE || 'local';

// Connection options
const connectionOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};

// Get connection URI based on type
const getConnectionURI = () => {
  const connection = CONNECTION_OPTIONS[CONNECTION_TYPE];
  if (!connection) {
    console.error(`❌ Invalid connection type: ${CONNECTION_TYPE}`);
    console.log('Available types:', Object.keys(CONNECTION_OPTIONS));
    process.exit(1);
  }
  return connection.uri;
};

// Connect to MongoDB with fallback options
export const connectDB = async () => {
  const connectionURI = getConnectionURI();
  const connection = CONNECTION_OPTIONS[CONNECTION_TYPE];
  
  try {
    const conn = await mongoose.connect(connectionURI, connectionOptions);
    console.log(`✅ MongoDB Connected: ${connection.name}`);
    console.log(`📊 Database: ${conn.connection.name}`);
    console.log(`🔗 Connection Type: ${CONNECTION_TYPE}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
      if (err.name === 'MongoNetworkError') {
        console.log('💡 Network error detected. Check:');
        console.log('   - MongoDB is running');
        console.log('   - Connection string is correct');
        console.log('   - Firewall settings');
        console.log('   - Network connectivity');
      }
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB reconnected');
    });

    return conn;
  } catch (error) {
    console.error(`❌ MongoDB connection failed (${CONNECTION_TYPE}):`, error.message);
    
    // Provide specific help based on error type
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n🔧 Connection Refused - Solutions:');
      console.log('1. Install MongoDB: https://www.mongodb.com/try/download/community');
      console.log('2. Start MongoDB service: mongod');
      console.log('3. Check if MongoDB is running: mongod --version');
      console.log('4. Try different connection type in .env');
    }
    
    if (error.message.includes('ENOTFOUND')) {
      console.log('\n🔧 Host Not Found - Solutions:');
      console.log('1. Check connection string in .env');
      console.log('2. Verify network connectivity');
      console.log('3. Use IP address instead of hostname');
    }
    
    console.log('\n📋 Available Connection Types:');
    Object.entries(CONNECTION_OPTIONS).forEach(([key, value]) => {
      console.log(`   ${key}: ${value.name}`);
    });
    
    console.log('\n💡 To switch connection type, add to .env:');
    console.log(`CONNECTION_TYPE=local|atlas|remote|docker`);
    
    return null;
  }
};

// Test all connection types
export const testAllConnections = async () => {
  console.log('🧪 Testing all MongoDB connection types...\n');
  
  for (const [type, config] of Object.entries(CONNECTION_OPTIONS)) {
    console.log(`Testing ${config.name} (${type})...`);
    try {
      const testConn = await mongoose.connect(config.uri, {
        ...connectionOptions,
        serverSelectionTimeoutMS: 2000, // Shorter timeout for testing
      });
      
      await testConn.connection.close();
      console.log(`✅ ${config.name}: Connected successfully\n`);
    } catch (error) {
      console.log(`❌ ${config.name}: ${error.message}\n`);
    }
  }
};

// Get current connection info
export const getConnectionInfo = () => {
  return {
    type: CONNECTION_TYPE,
    uri: getConnectionURI(),
    name: CONNECTION_OPTIONS[CONNECTION_TYPE]?.name || 'Unknown',
    available: Object.keys(CONNECTION_OPTIONS)
  };
};

export default {
  connectDB,
  testAllConnections,
  getConnectionInfo,
  CONNECTION_OPTIONS
};
