import mongoose from 'mongoose';

const mealRecordSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    ref: 'User'
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  mealType: {
    type: String,
    enum: ['breakfast', 'lunch', 'dinner'],
    required: true
  },
  status: {
    type: String,
    enum: ['received', 'skipped', 'pending'],
    default: 'received'
  },
  timeReceived: {
    type: Date,
    default: Date.now
  },
  items: [{
    name: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['main', 'side', 'drink', 'dessert'],
      default: 'main'
    },
    quantity: {
      type: Number,
      default: 1
    }
  }],
  verificationMethod: {
    type: String,
    enum: ['face', 'manual', 'qr', 'card'],
    default: 'manual'
  },
  verifiedBy: {
    type: String,
    ref: 'User'
  },
  calories: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500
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

// Compound index for efficient queries
mealRecordSchema.index({ studentId: 1, date: -1 });
mealRecordSchema.index({ studentId: 1, mealType: 1 });
mealRecordSchema.index({ date: -1 });
mealRecordSchema.index({ status: 1 });

// Pre-save middleware to update timestamps
mealRecordSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Static method to get student's meal statistics
mealRecordSchema.statics.getStudentStats = async function(studentId, startDate, endDate) {
  const matchStage = {
    studentId: studentId,
    date: {
      $gte: startDate,
      $lte: endDate
    }
  };

  const pipeline = [
    {
      $match: matchStage
    },
    {
      $group: {
        _id: '$mealType',
        count: { $sum: 1 },
        totalCalories: { $sum: '$calories' }
      }
    },
    {
      $group: {
        _id: null,
        totalMeals: { $sum: '$count' },
        breakfastCount: {
          $sum: {
            $cond: [{ $eq: ['$_id', 'breakfast'] }, '$count', 0]
          }
        },
        lunchCount: {
          $sum: {
            $cond: [{ $eq: ['$_id', 'lunch'] }, '$count', 0]
          }
        },
        dinnerCount: {
          $sum: {
            $cond: [{ $eq: ['$_id', 'dinner'] }, '$count', 0]
          }
        },
        totalCalories: { $sum: '$totalCalories' }
      }
    }
  ];

  return this.aggregate(pipeline);
};

export const MealRecord = mongoose.model('MealRecord', mealRecordSchema);
export default MealRecord;
