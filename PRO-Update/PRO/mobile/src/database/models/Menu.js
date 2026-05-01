import mongoose from 'mongoose';

const menuSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    unique: true,
    index: true
  },
  meals: {
    breakfast: [{
      name: {
        type: String,
        required: true
      },
      description: {
        type: String,
        trim: true
      },
      category: {
        type: String,
        enum: ['main', 'side', 'drink', 'dessert'],
        default: 'main'
      },
      calories: {
        type: Number,
        default: 0
      },
      allergens: [{
        type: String,
        enum: ['gluten', 'dairy', 'nuts', 'eggs', 'soy', 'fish', 'shellfish']
      }],
      available: {
        type: Boolean,
        default: true
      }
    }],
    lunch: [{
      name: {
        type: String,
        required: true
      },
      description: {
        type: String,
        trim: true
      },
      category: {
        type: String,
        enum: ['main', 'side', 'drink', 'dessert'],
        default: 'main'
      },
      calories: {
        type: Number,
        default: 0
      },
      allergens: [{
        type: String,
        enum: ['gluten', 'dairy', 'nuts', 'eggs', 'soy', 'fish', 'shellfish']
      }],
      available: {
        type: Boolean,
        default: true
      }
    }],
    dinner: [{
      name: {
        type: String,
        required: true
      },
      description: {
        type: String,
        trim: true
      },
      category: {
        type: String,
        enum: ['main', 'side', 'drink', 'dessert'],
        default: 'main'
      },
      calories: {
        type: Number,
        default: 0
      },
      allergens: [{
        type: String,
        enum: ['gluten', 'dairy', 'nuts', 'eggs', 'soy', 'fish', 'shellfish']
      }],
      available: {
        type: Boolean,
        default: true
      }
    }]
  },
  nutritionalInfo: {
    totalCalories: {
      type: Number,
      default: 0
    },
    protein: {
      type: Number,
      default: 0
    },
    carbs: {
      type: Number,
      default: 0
    },
    fat: {
      type: Number,
      default: 0
    },
    fiber: {
      type: Number,
      default: 0
    }
  },
  specialNotes: {
    type: String,
    trim: true,
    maxlength: 500
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: String,
    ref: 'User'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
menuSchema.index({ date: -1 });
menuSchema.index({ isActive: 1 });

// Pre-save middleware to calculate nutritional info
menuSchema.pre('save', function(next) {
  let totalCalories = 0;
  
  // Calculate total calories for all meals
  ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
    if (this.meals[mealType]) {
      totalCalories += this.meals[mealType].reduce((sum, item) => sum + (item.calories || 0), 0);
    }
  });
  
  this.nutritionalInfo.totalCalories = totalCalories;
  this.updatedAt = new Date();
  next();
});

// Static method to get today's menu
menuSchema.statics.getTodayMenu = async function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return this.findOne({
    date: {
      $gte: today,
      $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000)
    },
    isActive: true
  }).populate('createdBy', 'name');
};

// Static method to get menu by date range
menuSchema.statics.getMenuByDateRange = async function(startDate, endDate) {
  return this.find({
    date: {
      $gte: startDate,
      $lte: endDate
    },
    isActive: true
  }).sort({ date: -1 }).populate('createdBy', 'name');
};

export const Menu = mongoose.model('Menu', menuSchema);
export default Menu;
