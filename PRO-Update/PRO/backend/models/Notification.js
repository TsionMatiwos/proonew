import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    type: {
      type: String,
      enum: ["info", "warning", "success", "error"],
      default: "info",
    },
    // Target group: students by cafe category, all users, admins only, or cafe staff
    audience: {
      type: String,
      enum: ["cafe", "special-cafe", "non-cafe", "all", "admin", "staff"],
      default: "cafe",
    },
    source: {
      type: String,
      enum: ["staff", "system"],
      default: "staff",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);

