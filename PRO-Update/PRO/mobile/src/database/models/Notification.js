import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  type: {
    type: String,
    enum: ['info', 'warning', 'success', 'error', 'announcement'],
    default: 'info'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  targetAudience: {
    type: String,
    enum: ['all', 'students', 'staff', 'admin', 'specific'],
    default: 'all'
  },
  targetUsers: [{
    type: String,
    ref: 'User'
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  scheduledFor: {
    type: Date,
    default: null
  },
  expiresAt: {
    type: Date,
    default: null
  },
  createdBy: {
    type: String,
    ref: 'User'
  },
  readBy: [{
    user: {
      type: String,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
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

// Indexes for efficient queries
notificationSchema.index({ targetAudience: 1, isActive: 1 });
notificationSchema.index({ scheduledFor: 1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ createdAt: -1 });

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Set expiration if not provided (default 30 days)
  if (!this.expiresAt && this.type !== 'announcement') {
    const expiration = new Date();
    expiration.setDate(expiration.getDate() + 30);
    this.expiresAt = expiration;
  }
  
  next();
});

// Static method to get active notifications for user
notificationSchema.statics.getActiveNotifications = async function(userId, userType) {
  const now = new Date();
  
  const matchStage = {
    isActive: true,
    $or: [
      { targetAudience: 'all' },
      { targetAudience: userType },
      { targetUsers: userId }
    ],
    $and: [
      {
        $or: [
          { scheduledFor: null },
          { scheduledFor: { $lte: now } }
        ]
      },
      {
        $or: [
          { expiresAt: null },
          { expiresAt: { $gte: now } }
        ]
      }
    ]
  };

  return this.find(matchStage)
    .sort({ priority: -1, createdAt: -1 })
    .populate('createdBy', 'name')
    .lean();
};

// Static method to mark notification as read
notificationSchema.statics.markAsRead = async function(notificationId, userId) {
  return this.updateOne(
    { _id: notificationId, 'readBy.user': { $ne: userId } },
    { 
      $push: { 
        readBy: { 
          user: userId, 
          readAt: new Date() 
        } 
      } 
    }
  );
};

// Instance method to check if user has read notification
notificationSchema.methods.isReadBy = function(userId) {
  return this.readBy.some(read => read.user.toString() === userId.toString());
};

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
