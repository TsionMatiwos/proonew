# MongoDB Database Setup for BDU Cafe Mobile

## Prerequisites

1. **Install MongoDB** on your system:
   - **Windows**: Download and install MongoDB Community Server from [mongodb.com](https://www.mongodb.com/try/download/community)
   - **macOS**: `brew install mongodb-community`
   - **Linux**: `sudo apt-get install mongodb`

2. **Start MongoDB Service**:
   - **Windows**: Start MongoDB service from Services or run `mongod`
   - **macOS**: `brew services start mongodb-community`
   - **Linux**: `sudo systemctl start mongod`

## Database Configuration

### Environment Variables
Copy `.env.example` to `.env` and configure:

```bash
# MongoDB Configuration
MONGO_URI=mongodb://localhost:27017/cafe_system_mobile

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here

# Server Configuration
PORT=5000

# CORS Configuration
CORS_ORIGINS=http://localhost:19006,http://localhost:3000,http://localhost:8081

# Development/Production
NODE_ENV=development
```

## Database Models

### User Model
```javascript
{
  studentId: String (unique, required),
  name: String (required),
  email: String (unique, required),
  password: String (required),
  role: String (Student/Admin/CafeStaff),
  faceData: {
    faceDescriptor: [Number],
    faceRegistered: Boolean,
    registeredAt: Date
  },
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### MealRecord Model
```javascript
{
  studentId: String (required),
  date: Date (required),
  mealType: String (breakfast/lunch/dinner),
  status: String (received/skipped/pending),
  timeReceived: Date,
  items: [{
    name: String,
    category: String,
    quantity: Number
  }],
  verificationMethod: String (face/manual/qr/card),
  calories: Number,
  notes: String
}
```

### Menu Model
```javascript
{
  date: Date (unique, required),
  meals: {
    breakfast: [MenuItem],
    lunch: [MenuItem],
    dinner: [MenuItem]
  },
  nutritionalInfo: {
    totalCalories: Number,
    protein: Number,
    carbs: Number,
    fat: Number,
    fiber: Number
  },
  isActive: Boolean,
  createdBy: String
}
```

### Notification Model
```javascript
{
  title: String (required),
  message: String (required),
  type: String (info/warning/success/error/announcement),
  priority: String (low/medium/high/urgent),
  targetAudience: String (all/students/staff/admin),
  targetUsers: [String],
  isActive: Boolean,
  scheduledFor: Date,
  expiresAt: Date,
  readBy: [ReadReceipt]
}
```

## Database Operations

### Initialize Database
```bash
# Test connection
node src/database/test-connection.js

# Initialize with sample data
node scripts/init-database.js
```

### Connection Status
```javascript
import { getConnectionStatus } from './src/database/index.js';

const status = getConnectionStatus();
console.log(status);
// Returns: { status: 'connected', host: 'localhost', name: 'cafe_system_mobile' }
```

## API Endpoints

The database supports the following API endpoints:

### Authentication
- `POST /api/auth/login` - Student login
- `POST /api/auth/register` - Student registration
- `POST /api/auth/logout` - User logout

### Student Operations
- `GET /api/student/dashboard` - Dashboard data
- `GET /api/student/meal-status` - Today's meal status
- `GET /api/student/history` - Meal history
- `GET /api/student/menu` - Today's menu
- `GET /api/student/notifications` - User notifications
- `POST /api/student/face-register` - Face registration

### Data Management
- `GET /api/menu/today` - Get today's menu
- `POST /api/meal-record` - Record meal consumption
- `GET /api/notifications` - Get notifications
- `POST /api/notifications/read` - Mark notification as read

## Security Features

1. **Password Hashing**: All passwords are hashed using bcrypt
2. **JWT Authentication**: Secure token-based authentication
3. **Input Validation**: All inputs are validated and sanitized
4. **Rate Limiting**: API endpoints are rate-limited
5. **CORS Protection**: Cross-origin requests are controlled

## Performance Optimizations

1. **Database Indexes**: All models have appropriate indexes for fast queries
2. **Connection Pooling**: Maintains up to 10 database connections
3. **Caching**: Frequently accessed data is cached
4. **Pagination**: Large datasets are paginated

## Backup and Recovery

1. **Regular Backups**: Schedule regular database backups
2. **Export/Import**: Support for data export and import
3. **Recovery**: Point-in-time recovery capabilities

## Troubleshooting

### Connection Issues
- Check if MongoDB is running: `mongod --version`
- Verify connection string in `.env`
- Check firewall settings
- Ensure MongoDB service is started

### Performance Issues
- Check database indexes
- Monitor connection pool usage
- Optimize query performance
- Check server resources

### Data Issues
- Validate data integrity
- Check for duplicate records
- Verify relationships between models
- Run database diagnostics

## Production Deployment

1. **MongoDB Atlas**: Use MongoDB Atlas for cloud deployment
2. **Environment Variables**: Set production environment variables
3. **Security**: Enable authentication and encryption
4. **Monitoring**: Set up database monitoring
5. **Backups**: Configure automated backups

## Sample Data

The initialization script creates:
- 3 sample student accounts
- Today's menu with breakfast, lunch, and dinner
- Sample meal records for past 3 days
- Welcome notifications and announcements

## Next Steps

1. Start MongoDB service
2. Run database initialization
3. Test API endpoints
4. Verify mobile app connectivity
5. Deploy to production environment
