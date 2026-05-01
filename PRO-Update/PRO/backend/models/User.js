import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    // Basic Information
    name: { 
      type: String, 
      required: true, 
      trim: true,
      maxlength: 100 
    },
    // Ethiopian name fields (Amharic)
    firstNameAmharic: { 
      type: String, 
      trim: true,
      maxlength: 50 
    },
    lastNameAmharic: { 
      type: String, 
      trim: true,
      maxlength: 50 
    },
    // Student Information
    studentId: { 
      type: String, 
      trim: true, 
      unique: true, 
      sparse: true,
      maxlength: 20 
    },
    registrarId: {
      type: String,
      trim: true,
      maxlength: 20 
    },
    // Contact Information
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true,
      maxlength: 100 
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20
    },
    // Authentication
    password: { 
      type: String, 
      required: true,
      minlength: 6 
    },
    lastLogin: {
      type: Date,
      default: null
    },
    loginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date,
      default: null
    },
    // Role and Permissions
    role: {
      type: String,
      enum: ["Admin", "CafeStaff", "Student"],
      default: "Student",
    },
    permissions: [{
      type: String,
      enum: ["user_management", "menu_management", "reports", "analytics", "face_verification", "special_registration"]
    }],
    // Student Status
    isCafeStudent: {
      type: Boolean,
      default: true,
    },
    isSpecialCase: {
      type: Boolean,
      default: false,
    },
    specialCaseReason: {
      type: String,
      trim: true,
      maxlength: 200
    },
    status: {
      type: String,
      enum: ["active", "inactive", "suspended", "graduated"],
      default: "active",
    },
    // Academic Information
    department: { 
      type: String, 
      trim: true,
      maxlength: 100 
    },
    year: { 
      type: String, 
      trim: true,
      enum: ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Graduate"]
    },
    program: {
      type: String,
      trim: true,
      maxlength: 100
    },
    admissionDate: {
      type: Date
    },
    // Biometric Data
    faceEmbedding: {
      type: [Number], // array of floats from face-api.js
      default: [],
      validate: {
        validator: function(arr) {
          return arr.length === 0 || arr.length === 128; // face-api.js typically returns 128 dimensions
        },
        message: "Face embedding must be empty or contain exactly 128 values"
      }
    },
    faceRegistered: {
      type: Boolean,
      default: false
    },
    faceRegistrationDate: {
      type: Date
    },
    // Meal Preferences and Restrictions
    dietaryRestrictions: [{
      type: String,
      enum: ["vegetarian", "vegan", "halal", "gluten-free", "dairy-free", "nut-allergy", "other"]
    }],
    dietaryNotes: {
      type: String,
      trim: true,
      maxlength: 300
    },
    // System Fields
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    lastModifiedById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  { 
    timestamps: true,
    toJSON: { 
      virtuals: true,
      transform: function(doc, ret) {
        delete ret.password;
        delete ret.faceEmbedding;
        delete ret.loginAttempts;
        delete ret.lockUntil;
        return ret;
      }
    }
  }
);

// Indexes for better performance
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index({ department: 1 });
userSchema.index({ isCafeStudent: 1 });
userSchema.index({ faceRegistered: 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  if (this.firstNameAmharic && this.lastNameAmharic) {
    return `${this.firstNameAmharic} ${this.lastNameAmharic}`;
  }
  return this.name;
});

// Virtual for meal eligibility
userSchema.virtual('isMealEligible').get(function() {
  return this.isCafeStudent && this.status === 'active' && !this.isSpecialCase;
});

// Pre-save middleware
userSchema.pre('save', function(next) {
  if (this.isModified('faceEmbedding') && this.faceEmbedding.length > 0) {
    this.faceRegistered = true;
    this.faceRegistrationDate = new Date();
  }
  next();
});

export default mongoose.model("User", userSchema);

