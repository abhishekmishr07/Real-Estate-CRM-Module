const User = require('../models/User');

// ─── GET /api/users ───────────────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/users/:id ───────────────────────────────────────────────────────
exports.updateUser = async (req, res) => {
  try {
    const { password, ...updateData } = req.body; // never update password here
    const user = await User.findByIdAndUpdate(req.params.id, updateData, {
      new: true, runValidators: true
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/users/:id (soft delete) ─────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: `User "${user.name}" deactivated`, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
