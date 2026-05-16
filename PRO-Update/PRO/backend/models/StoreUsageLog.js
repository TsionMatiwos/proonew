import mongoose from "mongoose";

const storeUsageLogSchema = new mongoose.Schema(
  {
    supplyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StoreSupply",
      required: true,
    },
    quantity: { type: Number, required: true, min: 0 },
    usedAt: { type: Date, default: Date.now },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

storeUsageLogSchema.index({ usedAt: -1 });
storeUsageLogSchema.index({ supplyId: 1, usedAt: -1 });

export default mongoose.model("StoreUsageLog", storeUsageLogSchema);
