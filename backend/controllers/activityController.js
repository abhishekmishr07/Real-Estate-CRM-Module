const Activity = require('../models/Activity');

// ─── GET /api/activities ──────────────────────────────────────────────────────
exports.getActivities = async (req, res) => {
  try {
    const { lead, client, deal, type, page = 1, limit = 20 } = req.query;
    const query = {};

    if (lead)   query.lead   = lead;
    if (client) query.client = client;
    if (deal)   query.deal   = deal;
    if (type)   query.type   = type;

    const total = await Activity.countDocuments(query);
    const activities = await Activity.find(query)
      .populate('createdBy', 'name')
      .populate('lead',   'name')
      .populate('client', 'name')
      .populate('deal',   'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: activities,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/activities ─────────────────────────────────────────────────────
exports.createActivity = async (req, res) => {
  try {
    const activity = await Activity.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, data: activity });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/activities/:id ──────────────────────────────────────────────────
exports.updateActivity = async (req, res) => {
  try {
    const activity = await Activity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });
    res.json({ success: true, data: activity });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/activities/:id ───────────────────────────────────────────────
exports.deleteActivity = async (req, res) => {
  try {
    const activity = await Activity.findByIdAndDelete(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: 'Activity not found' });
    res.json({ success: true, message: 'Activity deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
