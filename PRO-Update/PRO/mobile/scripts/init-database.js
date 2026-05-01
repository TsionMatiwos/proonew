import { initializeDatabase, User, MealRecord, Menu, Notification } from '../src/database/index.js';

const initializeAppData = async () => {
  try {
    console.log('🚀 Initializing BDU Cafe Mobile Database...');
    
    // Initialize database connection
    const dbConnected = await initializeDatabase();
    if (!dbConnected) {
      throw new Error('Failed to connect to database');
    }

    console.log('✅ Database connected successfully!');

    // Create sample users if none exist
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('👤 Creating sample users...');
      
      const sampleUsers = [
        {
          studentId: 'BDU2024001',
          name: 'Abebe Kebede',
          email: 'abebe.kebede@bdu.edu.et',
          password: 'password123',
          role: 'Student',
          isActive: true
        },
        {
          studentId: 'BDU2024002',
          name: 'Tigist Haile',
          email: 'tigist.haile@bdu.edu.et',
          password: 'password123',
          role: 'Student',
          isActive: true
        },
        {
          studentId: 'BDU2024003',
          name: 'Kassa Bekele',
          email: 'kassa.bekele@bdu.edu.et',
          password: 'password123',
          role: 'Student',
          isActive: true
        }
      ];

      await User.insertMany(sampleUsers);
      console.log(`✅ Created ${sampleUsers.length} sample users`);
    }

    // Create sample menu for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingMenu = await Menu.findOne({ date: today });
    if (!existingMenu) {
      console.log('📋 Creating today\'s menu...');
      
      const todayMenu = new Menu({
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
            },
            {
              name: 'Salad',
              description: 'Fresh vegetable salad',
              category: 'side',
              calories: 80,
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
          totalCalories: 1640,
          protein: 45,
          carbs: 220,
          fat: 35,
          fiber: 15
        },
        specialNotes: 'Balanced meal with traditional Ethiopian dishes',
        isActive: true,
        createdBy: 'system'
      });

      await todayMenu.save();
      console.log('✅ Today\'s menu created successfully');
    }

    // Create sample notifications
    const notificationCount = await Notification.countDocuments();
    if (notificationCount === 0) {
      console.log('📢 Creating sample notifications...');
      
      const sampleNotifications = [
        {
          title: 'Welcome to BDU Cafe Mobile',
          message: 'Your cafe access is active for this semester. Enjoy your meals!',
          type: 'success',
          priority: 'medium',
          targetAudience: 'students',
          isActive: true,
          createdBy: 'system'
        },
        {
          title: 'Peak Hours Reminder',
          message: 'Peak lunch time is 12:00–12:45. Come slightly earlier to reduce queue time.',
          type: 'info',
          priority: 'low',
          targetAudience: 'students',
          isActive: true,
          createdBy: 'system'
        },
        {
          title: 'Menu Update',
          message: 'Today\'s menu features traditional Ethiopian dishes including Chechebsa and Wot.',
          type: 'announcement',
          priority: 'medium',
          targetAudience: 'students',
          isActive: true,
          createdBy: 'system'
        }
      ];

      await Notification.insertMany(sampleNotifications);
      console.log(`✅ Created ${sampleNotifications.length} sample notifications`);
    }

    // Create sample meal records
    const mealRecordCount = await MealRecord.countDocuments();
    if (mealRecordCount === 0) {
      console.log('🍽️ Creating sample meal records...');
      
      const users = await User.find({ role: 'Student' }).limit(3);
      const sampleMealRecords = [];

      users.forEach((user, userIndex) => {
        // Create records for the past 3 days
        for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
          const recordDate = new Date();
          recordDate.setDate(recordDate.getDate() - dayOffset);
          recordDate.setHours(0, 0, 0, 0);

          ['breakfast', 'lunch', 'dinner'].forEach((mealType, mealIndex) => {
            const randomTime = new Date(recordDate);
            
            if (mealType === 'breakfast') {
              randomTime.setHours(7, 30, 0, 0);
            } else if (mealType === 'lunch') {
              randomTime.setHours(12, 30, 0, 0);
            } else {
              randomTime.setHours(18, 30, 0, 0);
            }

            // Randomly decide if meal was received (80% chance)
            const received = Math.random() > 0.2;

            sampleMealRecords.push({
              studentId: user.studentId,
              date: recordDate,
              mealType: mealType,
              status: received ? 'received' : 'skipped',
              timeReceived: received ? randomTime : null,
              items: received ? [
                {
                  name: mealType === 'breakfast' ? 'Chechebsa' : 
                         mealType === 'lunch' ? 'Rice & Wot' : 'Pasta',
                  category: 'main',
                  quantity: 1
                }
              ] : [],
              verificationMethod: 'manual',
              calories: received ? 350 : 0,
              notes: received ? 'Enjoyed the meal!' : 'Missed this meal'
            });
          });
        }
      });

      await MealRecord.insertMany(sampleMealRecords);
      console.log(`✅ Created ${sampleMealRecords.length} sample meal records`);
    }

    console.log('🎉 Database initialization completed successfully!');
    console.log('📊 Database Summary:');
    console.log(`   - Users: ${await User.countDocuments()}`);
    console.log(`   - Menus: ${await Menu.countDocuments()}`);
    console.log(`   - Meal Records: ${await MealRecord.countDocuments()}`);
    console.log(`   - Notifications: ${await Notification.countDocuments()}`);

    return true;

  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    return false;
  }
};

// Run initialization
initializeAppData()
  .then((success) => {
    if (success) {
      console.log('🚀 BDU Cafe Mobile Database is ready for production!');
      process.exit(0);
    } else {
      console.log('💥 Database initialization failed!');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('💥 Unexpected error during initialization:', error);
    process.exit(1);
  });
