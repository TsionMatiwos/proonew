import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const setupMongoDB = () => {
  console.log('🚀 MongoDB Setup for BDU Cafe Mobile\n');

  // Check OS
  const os = process.platform;
  console.log(`🖥️  Detected OS: ${os}\n`);

  // Installation commands by OS
  const installCommands = {
    win32: {
      download: 'https://www.mongodb.com/try/download/community',
      install: 'Download and run MongoDB Community Server installer',
      start: 'net start MongoDB',
      check: 'mongod --version'
    },
    darwin: {
      download: 'https://www.mongodb.com/try/download/community',
      install: 'brew install mongodb-community',
      start: 'brew services start mongodb-community',
      check: 'mongod --version'
    },
    linux: {
      download: 'https://www.mongodb.com/try/download/community',
      install: 'sudo apt-get install mongodb',
      start: 'sudo systemctl start mongod',
      check: 'mongod --version'
    }
  };

  const commands = installCommands[os] || installCommands.linux;

  // Check if MongoDB is already installed
  try {
    const version = execSync(commands.check, { encoding: 'utf8' });
    console.log(`✅ MongoDB is already installed: ${version.trim()}`);
  } catch (error) {
    console.log('❌ MongoDB is not installed');
    console.log('📥 Installation instructions:');
    console.log(`   Download: ${commands.download}`);
    console.log(`   Install: ${commands.install}\n`);
    
    const shouldInstall = process.argv.includes('--install');
    if (!shouldInstall) {
      console.log('💡 Run with --install flag to auto-install (macOS/Linux only)');
      console.log('   Example: node setup-mongodb.js --install');
      return false;
    }
    
    try {
      console.log('🔧 Installing MongoDB...');
      execSync(commands.install, { stdio: 'inherit' });
      console.log('✅ MongoDB installed successfully');
    } catch (installError) {
      console.error('❌ Installation failed:', installError.message);
      return false;
    }
  }

  // Check if MongoDB is running
  try {
    execSync('mongod --version', { stdio: 'pipe' });
    console.log('✅ MongoDB service is running');
    return true;
  } catch (error) {
    console.log('❌ MongoDB service is not running');
    console.log('🚀 Starting MongoDB service...');
    
    try {
      execSync(commands.start, { stdio: 'inherit' });
      console.log('✅ MongoDB service started successfully');
      return true;
    } catch (startError) {
      console.error('❌ Failed to start MongoDB:', startError.message);
      console.log('\n🔧 Manual startup instructions:');
      
      if (os === 'win32') {
        console.log('1. Open Services (services.msc)');
        console.log('2. Find MongoDB service');
        console.log('3. Right-click and select "Start"');
      } else if (os === 'darwin') {
        console.log('1. Run: brew services start mongodb-community');
        console.log('2. Or: mongod --dbpath /usr/local/var/mongodb');
      } else {
        console.log('1. Run: sudo systemctl start mongod');
        console.log('2. Or: mongod --dbpath /var/lib/mongodb');
      }
      
      return false;
    }
  }
};

// Create/update .env file for new device
const setupEnvFile = () => {
  const envPath = '.env';
  const newDeviceEnvPath = '.env.new-device';
  
  if (!existsSync(envPath)) {
    if (existsSync(newDeviceEnvPath)) {
      console.log('📝 Copying new device configuration...');
      const newDeviceConfig = readFileSync(newDeviceEnvPath, 'utf8');
      writeFileSync(envPath, newDeviceConfig);
      console.log('✅ .env file created from new-device template');
    } else {
      console.log('📝 Creating basic .env file...');
      const basicEnv = `# MongoDB Configuration
CONNECTION_TYPE=local
MONGO_URI_LOCAL=mongodb://localhost:27017/cafe_system_mobile

# JWT Configuration
JWT_SECRET=supersecretjwt

# Server Configuration
PORT=5000

# CORS Configuration
CORS_ORIGINS=http://localhost:19006,http://localhost:3000,http://localhost:8081

# Development/Production
NODE_ENV=development
`;
      writeFileSync(envPath, basicEnv);
      console.log('✅ Basic .env file created');
    }
  }
};

// Test connection
const testConnection = () => {
  console.log('🧪 Testing MongoDB connection...');
  
  try {
    const { testAllConnections } = require('../src/database/flexible-connection.js');
    return testAllConnections();
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    return false;
  }
};

// Main setup function
const main = async () => {
  console.log('🔧 BDU Cafe Mobile - MongoDB Setup Tool\n');
  
  // Setup environment file
  setupEnvFile();
  
  // Setup MongoDB
  const mongoSetup = setupMongoDB();
  
  if (mongoSetup) {
    // Test connection
    console.log('\n' + '='.repeat(50));
    console.log('🧪 Testing database connections...');
    await testConnection();
    console.log('\n🎉 Setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Run: node scripts/init-database.js');
    console.log('2. Run: npm start');
    console.log('3. Open: http://localhost:19006');
  } else {
    console.log('\n💥 Setup incomplete. Please check the errors above.');
  }
};

// Run setup
main().catch(console.error);
