import User from "../models/User.js";

// Get specific user by ID
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("-password -faceEmbedding");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Update user
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select("-password -faceEmbedding");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "User updated successfully",
      user
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Update user status by ID
export const updateUserStatusById = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status || !['active', 'inactive'].includes(status)) {
      return res.status(400).json({ message: "Valid status (active/inactive) is required" });
    }
    
    const user = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select("-password -faceEmbedding");
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: `User ${status} successfully`,
      user
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get students with filtering
export const getStudentsWithFilters = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = "", userType = "", status = "" } = req.query;
    
    // Build filter
    const filter = { role: "Student" };
    
    // Build search filter
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } }
      ];
    }
    
    // Add additional filters
    if (userType) {
      filter.userType = userType;
    }
    if (status) {
      filter.status = status;
    }
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Get total count for pagination
    const total = await User.countDocuments(filter);
    
    // Get students with pagination
    const students = await User.find(filter)
      .select("-password -faceEmbedding")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);
    
    res.json({
      students,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
        hasNext: pageNum * limitNum < total,
        hasPrev: pageNum > 1
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Bulk delete users by IDs (admin-only). Prevents deleting Admin role users.
export const deleteUsersByIds = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: "ids array is required" });
    }

    const users = await User.find({ _id: { $in: ids } }).select("role");
    const idsToDelete = users.filter((u) => u.role !== "Admin").map((u) => u._id);

    const result = await User.deleteMany({ _id: { $in: idsToDelete } });

    res.json({
      deletedCount: result.deletedCount || 0,
      skippedCount: Math.max(0, ids.length - idsToDelete.length),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete one user by ID (admin-only). Prevent deleting Admin role users.
export const deleteUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("role");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "Admin") {
      return res.status(400).json({ message: "Admin users cannot be deleted" });
    }

    await User.findByIdAndDelete(id);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
