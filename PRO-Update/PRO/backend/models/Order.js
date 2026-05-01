import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    // Table information
    tableNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 999,
      validate: {
        validator: function(v) {
          return Number.isInteger(v);
        },
        message: "Table number must be an integer"
      }
    },
    
    // Order items
    items: [{
      menuItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Menu",
        required: true
      },
      name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
      },
      quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: {
          validator: function(v) {
            return Number.isInteger(v);
          },
          message: "Quantity must be an integer"
        }
      },
      price: {
        type: Number,
        required: true,
        min: 0,
        validate: {
          validator: function(v) {
            return v >= 0;
          },
          message: "Price must be non-negative"
        }
      },
      specialInstructions: {
        type: String,
        trim: true,
        maxlength: 200
      }
    }],
    
    // Pricing
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function(v) {
          return v >= 0;
        },
        message: "Total price must be non-negative"
      }
    },
    
    // Order status
    status: {
      type: String,
      enum: ["pending", "confirmed", "preparing", "ready", "served", "cancelled"],
      default: "pending"
    },
    
    // Customer information
    customerName: {
      type: String,
      trim: true,
      maxlength: 100
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 100
    },
    customerPhone: {
      type: String,
      trim: true,
      maxlength: 20
    },
    
    // Order timing
    orderTime: {
      type: Date,
      default: Date.now
    },
    estimatedTime: {
      type: Date
    },
    completedTime: {
      type: Date
    },
    
    // Payment information
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "mobile", "student_id"],
      default: "cash"
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending"
    },
    
    // Staff information
    takenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    preparedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    servedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    
    // Additional notes
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    },
    
    // Priority
    priority: {
      type: String,
      enum: ["low", "normal", "high", "urgent"],
      default: "normal"
    }
  },
  {
    timestamps: true,
    toJSON: { 
      virtuals: true,
      transform: function(doc, ret) {
        // Calculate order duration if completed
        if (ret.orderTime && ret.completedTime) {
          ret.duration = Math.round((ret.completedTime - ret.orderTime) / 1000 / 60); // in minutes
        }
        return ret;
      }
    }
  }
);

// Indexes for better performance
orderSchema.index({ status: 1 });
orderSchema.index({ orderTime: -1 });
orderSchema.index({ tableNumber: 1 });
orderSchema.index({ customerEmail: 1 });
orderSchema.index({ priority: 1 });

// Virtual for order number
orderSchema.virtual('orderNumber').get(function() {
  return `ORD${this._id.toString().slice(-8).toUpperCase()}`;
});

// Virtual for formatted total price
orderSchema.virtual('formattedTotalPrice').get(function() {
  return `ETB ${this.totalPrice.toFixed(2)}`;
});

// Virtual for order age in minutes
orderSchema.virtual('orderAgeMinutes').get(function() {
  return Math.round((Date.now() - this.orderTime) / 1000 / 60);
});

// Pre-save middleware to validate items
orderSchema.pre('save', function(next) {
  // Validate that items array is not empty
  if (this.items.length === 0) {
    return next(new Error('Order must contain at least one item'));
  }
  
  // Calculate total price if not provided
  if (!this.isModified('totalPrice') || this.totalPrice === 0) {
    this.totalPrice = this.items.reduce((total, item) => {
      return total + (item.price * item.quantity);
    }, 0);
  }
  
  // Set estimated time if not set and order is confirmed
  if (!this.estimatedTime && this.status === 'confirmed') {
    this.estimatedTime = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes from now
  }
  
  // Set completed time when order is served
  if (this.isModified('status') && this.status === 'served' && !this.completedTime) {
    this.completedTime = new Date();
  }
  
  next();
});

// Static method to get orders by status
orderSchema.statics.findByStatus = function(status) {
  return this.find({ status }).sort({ orderTime: -1 });
};

// Static method to get active orders
orderSchema.statics.findActiveOrders = function() {
  return this.find({ 
    status: { $in: ['pending', 'confirmed', 'preparing', 'ready'] }
  }).sort({ priority: -1, orderTime: 1 });
};

// Instance method to update status
orderSchema.methods.updateStatus = function(newStatus, updatedBy) {
  this.status = newStatus;
  
  if (newStatus === 'served' && !this.completedTime) {
    this.completedTime = new Date();
  }
  
  if (updatedBy) {
    switch(newStatus) {
      case 'confirmed':
        this.takenBy = updatedBy;
        break;
      case 'preparing':
        this.preparedBy = updatedBy;
        break;
      case 'served':
        this.servedBy = updatedBy;
        break;
    }
  }
  
  return this.save();
};

export default mongoose.model("Order", orderSchema);
