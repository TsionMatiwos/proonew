import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['Student', 'Admin', 'CafeStaff'],
    default: 'Student'
  },
  faceData: {
    faceDescriptor: {
      type: [Number],
      default: null
    },
    faceRegistered: {
      type: Boolean,
      default: false
    },
    registeredAt: {
      type: Date,
      default: null
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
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

// Index for faster queries
userSchema.index({ studentId: 1 });
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });

// Method to compare password (would be implemented with bcrypt)
userSchema.methods.comparePassword = async function(candidatePassword) {
  // This would typically use bcrypt.compare
  return candidatePassword === this.password; // Simplified for demo
};

// Pre-save middleware to update timestamps
userSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const User = mongoose.model('User', userSchema);
export default User;
