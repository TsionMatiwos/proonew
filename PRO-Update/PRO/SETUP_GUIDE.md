# BDU Cafe Management System - Complete Setup Guide

## ✅ Current Status

All three applications are now running:
- **Backend**: Running on http://localhost:5000
- **Frontend**: Running on http://localhost:5173
- **Mobile**: Expo development server started

## 📋 What Was Done

1. ✅ Installed all dependencies for backend, frontend, and mobile
2. ✅ Started backend server (running in limited mode without MongoDB)
3. ✅ Started frontend development server
4. ✅ Started mobile Expo development server
5. ✅ Added Face Registration screen to mobile navigation (both web and native)
6. ✅ Created JSON import script for your CMS database

## 🗄️ Database Setup (Required for Full Functionality)

### Option 1: Install MongoDB Locally (Recommended)

1. **Download MongoDB Community Server**:
   - Visit: https://www.mongodb.com/try/download/community
   - Download for Windows
   - Run the installer and choose "Complete" installation
   - Install as a Windows Service

2. **Start MongoDB Service**:
   - Open Services (press Win+R, type `services.msc`)
   - Find "MongoDB" in the list
   - Right-click and select "Start"

3. **Import Your JSON Data**:
   ```bash
   cd "PRO-Update/PRO/backend"
   npm run import-json
   ```

### Option 2: Use MongoDB Atlas (Cloud)

1. Create a free account at https://cloud.mongodb.com
2. Create a new cluster
3. Get your connection string
4. Update `backend/.env`:
   ```
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/cafe_system?retryWrites=true&w=majority
   ```
5. Import data using MongoDB Compass or mongorestore

## 🔧 Testing the System

### Demo Login Credentials

From your JSON data:
- **Admin**: admin@bdu.edu / (password in database is hashed)
- **Staff**: staff@bdu.edu / (password in database is hashed)
- **Student**: student@bdu.edu / (password in database is hashed)

### Test Face Registration

1. **Frontend (Web)**:
   - Go to http://localhost:5173
   - Login as a student
   - Navigate to Face Registration page
   - Allow camera permissions
   - Register your face

2. **Mobile (Native)**:
   - Open Expo Go app on your phone
   - Scan the QR code from the terminal
   - The Face Registration tab is now in the bottom navigation
   - Tap the camera icon to access face registration

3. **Mobile (Web Preview)**:
   - Press 'w' in the Expo terminal
   - Open browser to the shown URL
   - Face Registration is in the bottom tabs

## 📱 Mobile App Updates

The Face Registration screen has been added to both navigation systems:

### Native Mobile (AppNavigator.js)
- Added "Face Reg" tab with camera icon
- Positioned between Menu and History tabs

### Web Preview (SimpleNavigator.js)
- Added "Face Reg" tab with camera icon
- Positioned between Dashboard and Meal Status

## 🔗 API Endpoints

### Health Check
- GET http://localhost:5000/api/health

### Public Ping
- GET http://localhost:5000/api/public/ping

### Authentication
- POST http://localhost:5000/api/auth/login

### Student Endpoints (require auth)
- GET http://localhost:5000/api/student/profile
- PUT http://localhost:5000/api/student/face-embedding
- POST http://localhost:5000/api/student/face-register
- GET http://localhost:5000/api/student/meal-status
- GET http://localhost:5000/api/student/menu-today
- GET http://localhost:5000/api/student/notifications
- GET http://localhost:5000/api/student/meal-history

## 🌐 Network Access

The backend is accessible on your local network at:
- http://192.168.137.247:5000/api

Update your mobile `.env` if needed:
```
EXPO_PUBLIC_API_URL=http://192.168.137.247:5000/api
```

## 🚨 Current Issues

1. **MongoDB Not Connected**: The backend is running in limited mode because MongoDB is not installed/running.
   - **Solution**: Install MongoDB or use MongoDB Atlas (see Database Setup above)

2. **JSON Import**: Your CMS JSON data needs to be imported after MongoDB is running.
   - **Solution**: Run `npm run import-json` in the backend folder

## 📝 Next Steps

1. **Install MongoDB** (or set up Atlas)
2. **Import your JSON data** using the provided script
3. **Test the face registration** on both web and mobile
4. **Update mobile API URL** if testing on a physical device

## 💡 Tips

- If the mobile app can't connect to the backend, make sure:
  - Both devices are on the same Wi-Fi network
  - The EXPO_PUBLIC_API_URL in mobile/.env matches your PC's IP
  - Windows Firewall allows connections to port 5000

- For face registration to work properly:
  - Ensure good lighting
  - Keep your face centered in the camera
  - Stay still during capture

## 🎯 Face Registration Feature

The face registration page in the mobile app now matches the frontend:
- Real-time face detection
- Visual feedback with face landmarks
- Progress indicator during registration
- Success/error messages
- Support for re-registration
- Bilingual (English/Amharic)

The mobile app uses expo-camera and expo-face-detector for native devices, with a fallback for web preview.

---

**All applications are running! Just need to set up MongoDB to complete the system.**