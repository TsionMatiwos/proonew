import mongoose from "mongoose";

const storeSupplySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, trim: true, lowercase: true, sparse: true },
    unit: { type: String, default: "unit", trim: true, maxlength: 32 },
    currentStock: { type: Number, default: 0, min: 0 },
    minThreshold: { type: Number, default: 0, min: 0 },
    category: { type: String, default: "food", trim: true, maxlength: 64 },
    notes: { type: String, trim: true, maxlength: 500 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

storeSupplySchema.index({ name: 1 }, { unique: true });

export default mongoose.model("StoreSupply", storeSupplySchema);
