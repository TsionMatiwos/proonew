import mongoose from "mongoose";

const menuSchema = new mongoose.Schema(
  {
    date: { 
      type: Date, 
      required: true, 
      unique: true,
      validate: {
        validator: function(date) {
          return !isNaN(date.getTime());
        },
        message: "Invalid date format"
      }
    },
    // Meal items with nutritional information
    breakfast: {
      main: { type: String, default: "", maxlength: 100 },
      side: { type: String, default: "", maxlength: 100 },
      beverage: { type: String, default: "", maxlength: 100 },
      calories: { type: Number, min: 0 },
      vegetarian: { type: Boolean, default: false },
      vegan: { type: Boolean, default: false },
      halal: { type: Boolean, default: true },
      allergens: [{ type: String, enum: ["gluten", "dairy", "nuts", "eggs", "soy", "shellfish"] }]
    },
    lunch: {
      main: { type: String, default: "", maxlength: 100 },
      side: { type: String, default: "", maxlength: 100 },
      beverage: { type: String, default: "", maxlength: 100 },
      calories: { type: Number, min: 0 },
      vegetarian: { type: Boolean, default: false },
      vegan: { type: Boolean, default: false },
      halal: { type: Boolean, default: true },
      allergens: [{ type: String, enum: ["gluten", "dairy", "nuts", "eggs", "soy", "shellfish"] }]
    },
    dinner: {
      main: { type: String, default: "", maxlength: 100 },
      side: { type: String, default: "", maxlength: 100 },
      beverage: { type: String, default: "", maxlength: 100 },
      calories: { type: Number, min: 0 },
      vegetarian: { type: Boolean, default: false },
      vegan: { type: Boolean, default: false },
      halal: { type: Boolean, default: true },
      allergens: [{ type: String, enum: ["gluten", "dairy", "nuts", "eggs", "soy", "shellfish"] }]
    },
    // Menu status
    status: {
      type: String,
      enum: ["draft", "published", "cancelled"],
      default: "draft"
    },
    // Special notes for the day
    specialNotes: {
      type: String,
      trim: true,
      maxlength: 300
    },
    // Holiday or special event
    isSpecialDay: {
      type: Boolean,
      default: false
    },
    specialEventName: {
      type: String,
      trim: true,
      maxlength: 100
    },
    // Pricing information
    prices: {
      student: { type: Number, min: 0, default: 0 },
      staff: { type: Number, min: 0, default: 0 },
      guest: { type: Number, min: 0, default: 0 }
    },
    // Availability
    availableServings: {
      breakfast: { type: Number, min: 0, default: 0 },
      lunch: { type: Number, min: 0, default: 0 },
      dinner: { type: Number, min: 0, default: 0 }
    },
    // System fields
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true }
  }
);

// Indexes for better performance
menuSchema.index({ status: 1 });
menuSchema.index({ createdBy: 1 });
menuSchema.index({ isSpecialDay: 1 });

// Virtual for formatted date
menuSchema.virtual('formattedDate').get(function() {
  return this.date.toISOString().split('T')[0];
});

// Virtual for day of week
menuSchema.virtual('dayOfWeek').get(function() {
  return this.date.toLocaleDateString('en-US', { weekday: 'long' });
});

// Virtual for total daily calories
menuSchema.virtual('totalCalories').get(function() {
  return (this.breakfast.calories || 0) + 
         (this.lunch.calories || 0) + 
         (this.dinner.calories || 0);
});

// Pre-save middleware to validate menu structure
menuSchema.pre('save', function(next) {
  // Ensure at least one meal has items
  const hasAnyMeal = [
    this.breakfast.main || this.breakfast.side || this.breakfast.beverage,
    this.lunch.main || this.lunch.side || this.lunch.beverage,
    this.dinner.main || this.dinner.side || this.dinner.beverage
  ].some(Boolean);
  
  if (!hasAnyMeal) {
    next(new Error('At least one meal must have items'));
  } else {
    next();
  }
});

export default mongoose.model("Menu", menuSchema);

