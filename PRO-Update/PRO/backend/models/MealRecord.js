import mongoose from "mongoose";

const mealRecordSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: { 
      type: Date, 
      required: true,
      validate: {
        validator: function(date) {
          return !isNaN(date.getTime());
        },
        message: "Invalid date format"
      }
    },
    mealType: {
      type: String,
      enum: ["Breakfast", "Lunch", "Dinner", "breakfast", "lunch", "dinner"],
      required: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.Mixed,
      ref: "User",
      required: false,
    },
    servedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    // Verification method
    verificationMethod: {
      type: String,
      enum: ["face", "manual", "qr", "special", "fingerprint"],
      default: "face"
    },
    // Verification status
    status: {
      type: String,
      enum: ["verified", "pending", "rejected", "cancelled"],
      default: "verified"
    },
    // Timing information
    verificationTime: {
      type: Date,
      default: Date.now
    },
    expectedMealTime: {
      type: Date
    },
    // Location information
    servingLocation: {
      type: String,
      enum: ["main_cafe", "north_cafe", "south_cafe", "special_hall"],
      default: "main_cafe"
    },
    // Additional notes
    notes: {
      type: String,
      trim: true,
      maxlength: 200
    },
    // Special circumstances
    isSpecialMeal: {
      type: Boolean,
      default: false
    },
    specialReason: {
      type: String,
      trim: true,
      maxlength: 200
    },
    // System fields
    ipAddress: {
      type: String,
      trim: true
    },
    userAgent: {
      type: String,
      trim: true
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true }
  }
);

// Compound indexes for better performance
mealRecordSchema.index({ studentId: 1, date: 1, mealType: 1 }, { unique: true });
mealRecordSchema.index({ date: 1, mealType: 1 });
mealRecordSchema.index({ verifiedBy: 1, date: 1 });
mealRecordSchema.index({ status: 1 });
mealRecordSchema.index({ verificationMethod: 1 });
mealRecordSchema.index({ verificationTime: 1 });

// Virtual for meal window
mealRecordSchema.virtual('isWithinMealWindow').get(function() {
  const now = new Date();
  const mealTime = this.expectedMealTime;
  const windowStart = new Date(mealTime.getTime() - 30 * 60 * 1000); // 30 minutes before
  const windowEnd = new Date(mealTime.getTime() + 2 * 60 * 60 * 1000); // 2 hours after
  return now >= windowStart && now <= windowEnd;
});

// Virtual for meal day info
mealRecordSchema.virtual('mealDay').get(function() {
  return this.date.toISOString().split('T')[0];
});

// Pre-validate middleware to ensure expectedMealTime exists before validation
mealRecordSchema.pre('validate', function(next) {
  if (!this.expectedMealTime && this.date && this.mealType) {
    const date = new Date(this.date);
    switch (this.mealType) {
      case "Breakfast":
        date.setHours(7, 30, 0, 0); // 7:30 AM
        break;
      case "Lunch":
        date.setHours(12, 30, 0, 0); // 12:30 PM
        break;
      case "Dinner":
        date.setHours(18, 30, 0, 0); // 6:30 PM
        break;
    }
    this.expectedMealTime = date;
  }
  next();
});

export default mongoose.model("MealRecord", mealRecordSchema);

