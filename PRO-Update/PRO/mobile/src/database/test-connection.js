import { initializeDatabase, User, MealRecord, Menu, Notification } from './index.js';

// Test database connection and basic operations
const testDatabaseConnection = async () => {
  try {
    console.log('🧪 Testing database connection...');

    // Initialize database
    const dbInitialized = await initializeDatabase();
    if (!dbInitialized) {
      throw new Error('Database initialization failed');
    }

    console.log('✅ Database connection successful!');

    // Test User model
    console.log('👤 Testing User model...');
    const userCount = await User.countDocuments();
    console.log(`📊 Total users: ${userCount}`);

    // Test MealRecord model
    console.log('🍽️ Testing MealRecord model...');
    const mealCount = await MealRecord.countDocuments();
    console.log(`📊 Total meal records: ${mealCount}`);

    // Test Menu model
    console.log('📋 Testing Menu model...');
    const menuCount = await Menu.countDocuments();
    console.log(`📊 Total menus: ${menuCount}`);

    // Test Notification model
    console.log('📢 Testing Notification model...');
    const notificationCount = await Notification.countDocuments();
    console.log(`📊 Total notifications: ${notificationCount}`);

    // Test creating a sample menu
    console.log('🔧 Testing menu creation...');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sampleMenu = await Menu.findOneAndUpdate(
      { date: today },
      {
        date: today,
        meals: {
          breakfast: [
            {
              name: 'Chechebsa',
              description: 'Traditional Ethiopian spiced bread',
              category: 'main',
              calories: 350,
              allergens: ['gluten'],
              available: true
            },
            {
              name: 'Milk',
              description: 'Fresh milk',
              category: 'drink',
              calories: 150,
              allergens: ['dairy'],
              available: true
            }
          ],
          lunch: [
            {
              name: 'Rice',
              description: 'Steamed rice',
              category: 'main',
              calories: 200,
              allergens: [],
              available: true
            },
            {
              name: 'Wot',
              description: 'Spicy Ethiopian stew',
              category: 'main',
              calories: 400,
              allergens: [],
              available: true
            }
          ],
          dinner: [
            {
              name: 'Pasta',
              description: 'Italian style pasta',
              category: 'main',
              calories: 380,
              allergens: ['gluten'],
              available: true
            },
            {
              name: 'Sauce',
              description: 'Tomato sauce',
              category: 'side',
              calories: 80,
              allergens: [],
              available: true
            }
          ]
        },
        nutritionalInfo: {
          totalCalories: 1560,
          protein: 45,
          carbs: 220,
          fat: 35,
          fiber: 15
        },
        isActive: true,
        createdBy: 'system'
      },
      { upsert: true, new: true }
    );

    if (sampleMenu) {
      console.log('✅ Sample menu created/updated successfully');
    }

    // Test creating a sample notification
    console.log('📢 Testing notification creation...');
    const sampleNotification = await Notification.findOneAndUpdate(
      { title: 'Welcome to BDU Cafe Mobile' },
      {
        title: 'Welcome to BDU Cafe Mobile',
        message: 'Your cafe access is active for this semester. Peak lunch time is 12:00–12:45. Come slightly earlier to reduce queue time.',
        type: 'info',
        priority: 'medium',
        targetAudience: 'students',
        isActive: true,
        createdBy: 'system'
      },
      { upsert: true, new: true }
    );

    if (sampleNotification) {
      console.log('✅ Sample notification created/updated successfully');
    }

    console.log('🎉 All database tests passed successfully!');
    return true;

  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    return false;
  }
};

// Run test if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testDatabaseConnection()
    .then((success) => {
      if (success) {
        console.log('🚀 Database is ready for use!');
        process.exit(0);
      } else {
        console.log('💥 Database setup failed!');
        process.exit(1);
      }
    })
    .catch((error) => {
      console.error('💥 Unexpected error:', error);
      process.exit(1);
    });
}

export default testDatabaseConnection;
