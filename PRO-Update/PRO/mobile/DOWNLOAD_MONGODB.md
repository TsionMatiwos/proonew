# Download MongoDB Community Server

## Direct Download Links for Windows

### MongoDB 7.0 (Latest) - RECOMMENDED
```
Download Link: https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.12-signed.msi
Filename: mongodb-7.0.12.msi
Size: ~150MB
```

### MongoDB 6.0 (Stable)
```
Download Link: https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-6.0.16-signed.msi
Filename: mongodb-6.0.16.msi
Size: ~140MB
```

### MongoDB 5.0 (Legacy)
```
Download Link: https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-5.0.26-signed.msi
Filename: mongodb-5.0.26.msi
Size: ~130MB
```

## Quick Download Steps

### Option 1: Direct Download (Recommended)
1. Click one of the links above
2. Save the `.msi` file to your mobile folder
3. Double-click the file to install
4. Follow the installation wizard

### Option 2: Browser Download
1. Open your web browser
2. Go to: https://www.mongodb.com/try/download/community
3. Select "Windows" platform
4. Choose "MSI" package
5. Download and run the installer

## Installation Instructions

### During Installation:
1. **Choose "Complete" installation** (recommended)
2. **Install MongoDB as a Windows Service**
3. **Install MongoDB Compass** (optional, for database management)
4. **Leave default settings** for data directory

### After Installation:
1. **Start MongoDB Service**
   - Press `Win + R`
   - Type `services.msc`
   - Find "MongoDB" service
   - Right-click → "Start"

2. **Verify Installation**
   - Open Command Prompt
   - Run: `mongod --version`
   - Should show version number

3. **Test Connection**
   - Run: `node src/database/test-connection.js`
   - Should show "✅ MongoDB Connected"

## Configuration After Installation

### Step 1: Copy Configuration
```bash
cp .env.new-device .env
```

### Step 2: Test Database
```bash
node src/database/test-connection.js
```

### Step 3: Initialize Data
```bash
node scripts/init-database.js
```

## Troubleshooting

### Issue: "Service won't start"
**Solutions:**
1. Run Command Prompt as Administrator
2. Check Windows Event Viewer for errors
3. Reinstall with different options
4. Check if port 27017 is blocked

### Issue: "Connection refused"
**Solutions:**
1. Verify MongoDB service is running
2. Check firewall settings
3. Try: `telnet localhost 27017`
4. Restart MongoDB service

### Issue: "Access denied"
**Solutions:**
1. Run Command Prompt as Administrator
2. Check file permissions
3. Reinstall with proper permissions

## Next Steps After Setup

1. **Start Mobile App**
   ```bash
   npm start
   ```

2. **Access Application**
   - Mobile: http://localhost:19006
   - Web: http://localhost:19006 (web version)

3. **Test Features**
   - Student login
   - Dashboard functionality
   - Meal status tracking

## Quick Commands

```bash
# Check MongoDB version
mongod --version

# Start MongoDB shell
mongosh

# Check running services
netstat -an | findstr 27017

# Test database connection
node src/database/test-connection.js

# Initialize with sample data
node scripts/init-database.js
```

## Need Help?

If you encounter issues:
1. Check MongoDB documentation: https://docs.mongodb.com
2. Verify Windows compatibility
3. Try different MongoDB version
4. Contact system administrator

**Download MongoDB 7.0 (Recommended):**
https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.12-signed.msi
