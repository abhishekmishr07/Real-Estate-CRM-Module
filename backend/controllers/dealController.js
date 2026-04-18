const Deal     = require('../models/Deal');
const Activity = require('../models/Activity');

// ─── GET /api/deals ───────────────────────────────────────────────────────────
exports.getDeals = async (req, res) => {
  try {
    const { stage, agent } = req.query;
    const query = {};

    if (stage) query.stage = stage;
    if (agent) query.agent = agent;
    if (req.user.role === 'agent') query.agent = req.user._id;

    const deals = await Deal.find(query)
      .populate('property', 'title location price type')
      .populate('client',   'name phone email')
      .populate('agent',    'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: deals });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/deals ──────────────────────────────────────────────────────────
exports.createDeal = async (req, res) => {
  try {
    const deal = await Deal.create({
      ...req.body,
      agent: req.body.agent || req.user._id
    });

    await Activity.create({
      type:        'note',
      description: `Deal "${deal.title}" created at stage "${deal.stage}"`,
      deal:        deal._id,
      createdBy:   req.user._id
    });

    res.status(201).json({ success: true, data: deal });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/deals/:id ───────────────────────────────────────────────────────
exports.getDeal = async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id)
      .populate('property')
      .populate('client')
      .populate('agent', 'name email phone');

    if (!deal) return res.status(404).json({ success: false, message: 'Deal not found' });
    res.json({ success: true, data: deal });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/deals/:id ───────────────────────────────────────────────────────
exports.updateDeal = async (req, res) => {
  try {
    const oldDeal = await Deal.findById(req.params.id);
    if (!oldDeal) return res.status(404).json({ success: false, message: 'Deal not found' });

    const deal = await Deal.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    })
      .populate('property', 'title')
      .populate('client',   'name')
      .populate('agent',    'name');

    // Log stage change
    if (req.body.stage && oldDeal.stage !== req.body.stage) {
      await Activity.create({
        type:        'status_change',
        description: `Deal stage moved from "${oldDeal.stage}" → "${req.body.stage}"`,
        deal:        deal._id,
        createdBy:   req.user._id
      });
    }

    res.json({ success: true, data: deal });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/deals/:id ────────────────────────────────────────────────────
exports.deleteDeal = async (req, res) => {
  try {
    const deal = await Deal.findByIdAndDelete(req.params.id);
    if (!deal) return res.status(404).json({ success: false, message: 'Deal not found' });
    res.json({ success: true, message: 'Deal deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
