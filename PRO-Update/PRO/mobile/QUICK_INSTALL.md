# Quick MongoDB Installation Guide

## 🚀 Download MongoDB (Windows)

### Direct Download Link:
```
https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.12-signed.msi
```

### Steps:
1. **Click the link above** to download MongoDB 7.0
2. **Save the .msi file** to your mobile folder
3. **Double-click the .msi file** to start installation
4. **Choose "Complete" installation** (recommended)
5. **Install as Windows Service** (default option)
6. **Click "Install"** and wait for completion

## 🔧 Start MongoDB Service

### Method 1: Services (Recommended)
1. Press `Win + R`
2. Type `services.msc` and press Enter
3. Find "MongoDB" in the list
4. Right-click → "Start"

### Method 2: Command Line
```bash
# Open Command Prompt as Administrator
net start MongoDB
```

## ⚙️ Configure Database

### Copy Configuration:
```bash
cp .env.new-device .env
```

### Test Connection:
```bash
node src/database/test-connection.js
```

## 🚀 Start Mobile App

### Initialize Database:
```bash
node scripts/init-database.js
```

### Start App:
```bash
npm start
```

## 📱 Access Your App

- **Mobile App**: http://localhost:19006
- **Web Version**: http://localhost:19006 (if web enabled)

## 🔍 Verify Installation

### Check MongoDB Version:
```bash
mongod --version
```

### Check Service Status:
```bash
# Command Prompt
netstat -an | findstr 27017

# Should show: TCP    127.0.0.1:27017
```

### Test Database Connection:
```bash
node src/database/test-connection.js
```

## ❌ Common Issues & Fixes

### "Service won't start"
- Run Command Prompt as Administrator
- Check Windows Event Viewer
- Reinstall with different options

### "Connection refused"
- Start MongoDB service
- Check firewall settings
- Verify port 27017 is open

### "Access denied"
- Run as Administrator
- Check file permissions
- Reinstall MongoDB

## 🎯 Success Indicators

✅ MongoDB installed (mongod --version shows version)
✅ Service running (netstat shows port 27017)
✅ Connection working (test script shows success)
✅ Database initialized (init script completes)
✅ App starts (npm start works)
✅ Login works (can access student dashboard)

## 📞 Need Help?

If you encounter issues:
1. Check `DOWNLOAD_MONGODB.md` for detailed instructions
2. Check `MONGODB_NEW_DEVICE.md` for troubleshooting
3. Verify Windows compatibility
4. Try MongoDB 6.0 if 7.0 has issues

## 🔄 Alternative: Use MongoDB Atlas

If local installation fails, use cloud database:

1. Create free account: https://www.mongodb.com/cloud/atlas
2. Create cluster
3. Get connection string
4. Update `.env`:
   ```env
   CONNECTION_TYPE=atlas
   MONGO_URI_ATLAS=mongodb+srv://username:password@cluster.mongodb.net/cafe_system_mobile
   ```

**This avoids local installation completely!**
