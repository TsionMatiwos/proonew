# MongoDB Setup for New Device

## Quick Fix for Your Issue

Since you moved to a new device and `localhost:27017` isn't working, follow these steps:

## Step 1: Install MongoDB

### Windows
1. Download MongoDB Community Server: https://www.mongodb.com/try/download/community
2. Run the installer
3. Start MongoDB service

### macOS
```bash
# Install
brew install mongodb-community

# Start
brew services start mongodb-community
```

### Linux
```bash
# Install
sudo apt-get install mongodb

# Start
sudo systemctl start mongod
```

## Step 2: Configure Connection

Copy the new device configuration:
```bash
cp .env.new-device .env
```

## Step 3: Choose Connection Type

Edit `.env` file and set your preferred connection:

### Option A: Local MongoDB (Recommended)
```env
CONNECTION_TYPE=local
MONGO_URI_LOCAL=mongodb://localhost:27017/cafe_system_mobile
```

### Option B: Remote MongoDB Server
```env
CONNECTION_TYPE=remote
MONGO_URI_REMOTE=mongodb://YOUR_SERVER_IP:27017/cafe_system_mobile
```

### Option C: MongoDB Atlas (Cloud)
```env
CONNECTION_TYPE=atlas
MONGO_URI_ATLAS=mongodb+srv://username:password@cluster.mongodb.net/cafe_system_mobile
```

## Step 4: Run Setup Script

```bash
# Auto-setup MongoDB
node scripts/setup-mongodb.js

# Or with installation (macOS/Linux)
node scripts/setup-mongodb.js --install
```

## Step 5: Test Connection

```bash
# Test all connection types
node -e "import('./src/database/flexible-connection.js').then(m => m.testAllConnections())"

# Test specific connection
node src/database/test-connection.js
```

## Step 6: Initialize Database

```bash
node scripts/init-database.js
```

## Common Issues & Solutions

### Issue: "Connection refused" (ECONNREFUSED)
**Causes:**
- MongoDB not installed
- MongoDB service not running
- Wrong port number
- Firewall blocking connection

**Solutions:**
```bash
# Check if MongoDB is installed
mongod --version

# Start MongoDB service
# Windows
net start MongoDB

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Check if running
netstat -an | grep 27017
```

### Issue: "Host not found" (ENOTFOUND)
**Causes:**
- Wrong hostname/IP
- Network connectivity issues
- DNS problems

**Solutions:**
```bash
# Use IP address instead of hostname
# Find your IP:
ipconfig  # Windows
ifconfig    # macOS/Linux

# Test connection
telnet YOUR_IP 27017
```

### Issue: "Authentication failed"
**Causes:**
- Wrong username/password
- Database doesn't exist
- Permission issues

**Solutions:**
```bash
# Create database without auth first
mongosh

# Create user
use cafe_system_mobile
db.createUser({
  user: "admin",
  pwd: "password",
  roles: ["readWrite"]
})
```

## Automatic Setup Script

Run this command for automatic setup:
```bash
node scripts/setup-mongodb.js
```

This script will:
1. ✅ Check if MongoDB is installed
2. ✅ Install MongoDB if needed
3. ✅ Start MongoDB service
4. ✅ Create .env configuration
5. ✅ Test all connection types
6. ✅ Provide next steps

## Manual Connection Test

If auto-setup doesn't work, test manually:

```bash
# Start MongoDB shell
mongosh

# Test connection
mongosh mongodb://localhost:27017/cafe_system_mobile
```

## Next Steps After Setup

1. **Initialize Database:**
   ```bash
   node scripts/init-database.js
   ```

2. **Start Mobile App:**
   ```bash
   npm start
   ```

3. **Access App:**
   - Mobile: http://localhost:19006
   - Web: http://localhost:19006 (web version)

## Troubleshooting Commands

```bash
# Check MongoDB status
systemctl status mongod  # Linux
brew services list | grep mongodb  # macOS
Get-Service MongoDB  # Windows

# Restart MongoDB
sudo systemctl restart mongod  # Linux
brew services restart mongodb-community  # macOS
Restart-Service MongoDB  # Windows

# Check logs
sudo tail -f /var/log/mongodb/mongod.log  # Linux
brew services list --verbose | grep mongodb  # macOS
Get-EventLog -LogName Application -Source MongoDB  # Windows
```

## Quick Fix Summary

1. **Install MongoDB** on your new device
2. **Copy config:** `cp .env.new-device .env`
3. **Start MongoDB:** `mongod` or service start
4. **Test connection:** `node src/database/test-connection.js`
5. **Initialize data:** `node scripts/init-database.js`

This will solve your `localhost:27017` connection issue!
