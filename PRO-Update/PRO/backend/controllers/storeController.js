import StoreSupply from "../models/StoreSupply.js";
import StoreUsageLog from "../models/StoreUsageLog.js";
import Notification from "../models/Notification.js";

const DEFAULT_SUPPLIES = [
  { name: "Injera", unit: "pieces", currentStock: 200, minThreshold: 40, category: "food" },
  { name: "Bread", unit: "loaves", currentStock: 80, minThreshold: 15, category: "food" },
  { name: "Pasta", unit: "kg", currentStock: 45, minThreshold: 10, category: "food" },
  { name: "Rice", unit: "kg", currentStock: 120, minThreshold: 25, category: "food" },
  { name: "Cooking oil", unit: "liters", currentStock: 35, minThreshold: 8, category: "food" },
  { name: "Vegetables (mixed)", unit: "kg", currentStock: 60, minThreshold: 12, category: "food" },
];

export const ensureDefaultSupplies = async () => {
  const count = await StoreSupply.countDocuments();
  if (count > 0) return;
  await StoreSupply.insertMany(
    DEFAULT_SUPPLIES.map((s) => ({
      ...s,
      slug: s.name.toLowerCase().replace(/\s+/g, "-"),
    }))
  );
};

export const listStoreSupplies = async (req, res) => {
  try {
    await ensureDefaultSupplies();
    const list = await StoreSupply.find({ isActive: true }).sort({ name: 1 });
    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const createStoreSupply = async (req, res) => {
  try {
    const { name, unit, currentStock, minThreshold, category, notes } = req.body;
    if (!name || typeof name !== "string") {
      return res.status(400).json({ message: "Name is required" });
    }
    const item = await StoreSupply.create({
      name: name.trim(),
      slug: name.trim().toLowerCase().replace(/\s+/g, "-"),
      unit: unit || "unit",
      currentStock: Number(currentStock) || 0,
      minThreshold: Number(minThreshold) || 0,
      category: category || "food",
      notes,
    });
    res.status(201).json(item);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "A supply with this name already exists" });
    }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateStoreSupply = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    ["name", "unit", "currentStock", "minThreshold", "category", "notes", "isActive"].forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    if (updates.currentStock !== undefined) updates.currentStock = Math.max(0, Number(updates.currentStock));
    if (updates.minThreshold !== undefined) updates.minThreshold = Math.max(0, Number(updates.minThreshold));

    const item = await StoreSupply.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Supply not found" });
    res.json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const logStoreUsage = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, note } = req.body;
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: "Positive quantity is required" });
    }

    const supply = await StoreSupply.findById(id);
    if (!supply) return res.status(404).json({ message: "Supply not found" });

    const nextStock = Math.max(0, (supply.currentStock || 0) - qty);
    supply.currentStock = nextStock;
    await supply.save();

    await StoreUsageLog.create({
      supplyId: supply._id,
      quantity: qty,
      usedAt: new Date(),
      recordedBy: req.user._id,
      note: note ? String(note).trim().slice(0, 300) : undefined,
    });

    if (nextStock <= supply.minThreshold) {
      await Notification.create({
        message: `Store alert: "${supply.name}" is at or below minimum (${nextStock} ${supply.unit} remaining, threshold ${supply.minThreshold}).`,
        type: "warning",
        audience: "admin",
        source: "system",
        createdBy: req.user._id,
      });
    }

    res.status(201).json(supply);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

export const getStoreUsageSummary = async (req, res) => {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(from) : new Date(new Date().setHours(0, 0, 0, 0));
    const end = to ? new Date(to) : new Date();

    const logs = await StoreUsageLog.find({ usedAt: { $gte: start, $lte: end } })
      .populate("supplyId", "name unit")
      .lean();

    const bySupplyMap = {};
    const dailyMap = {};
    for (const log of logs) {
      const sup = log.supplyId;
      if (!sup?._id) continue;
      const sid = String(sup._id);
      if (!bySupplyMap[sid]) {
        bySupplyMap[sid] = { supplyId: sup._id, name: sup.name, unit: sup.unit, totalUsed: 0 };
      }
      bySupplyMap[sid].totalUsed += log.quantity || 0;

      const dayKey = new Date(log.usedAt).toISOString().slice(0, 10);
      dailyMap[dayKey] = (dailyMap[dayKey] || 0) + (log.quantity || 0);
    }

    const bySupply = Object.values(bySupplyMap).sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const dailyTotals = Object.entries(dailyMap)
      .map(([date, totalUsed]) => ({ date, totalUsed }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      from: start,
      to: end,
      bySupply,
      dailyTotals,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
