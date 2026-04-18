const Lead     = require('../models/Lead');
const Activity = require('../models/Activity');

// ─── GET /api/leads ───────────────────────────────────────────────────────────
exports.getLeads = async (req, res) => {
  try {
    const { status, source, assignedAgent, page = 1, limit = 20, search } = req.query;
    const query = {};

    if (status)        query.status = status;
    if (source)        query.source = source;
    if (assignedAgent) query.assignedAgent = assignedAgent;

    // Agents only see their own leads
    if (req.user.role === 'agent') query.assignedAgent = req.user._id;

    if (search) {
      query.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('assignedAgent', 'name email')
      .populate('client', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: leads,
      pagination: {
        total,
        page:  parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/leads ──────────────────────────────────────────────────────────
exports.createLead = async (req, res) => {
  try {
    const lead = new Lead(req.body);
    await lead.save();

    await Activity.create({
      type:        'note',
      description: `Lead "${lead.name}" was created`,
      lead:        lead._id,
      createdBy:   req.user._id
    });

    res.status(201).json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/leads/:id ───────────────────────────────────────────────────────
exports.getLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id)
      .populate('assignedAgent', 'name email phone')
      .populate('client');

    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });
    res.json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/leads/:id ───────────────────────────────────────────────────────
exports.updateLead = async (req, res) => {
  try {
    const oldLead = await Lead.findById(req.params.id);
    if (!oldLead) return res.status(404).json({ success: false, message: 'Lead not found' });

    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    }).populate('assignedAgent', 'name email');

    // Log status change activity
    if (req.body.status && oldLead.status !== req.body.status) {
      await Activity.create({
        type:        'status_change',
        description: `Status changed from "${oldLead.status}" → "${req.body.status}"`,
        lead:        lead._id,
        createdBy:   req.user._id
      });
    }

    res.json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/leads/:id ────────────────────────────────────────────────────
exports.deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });
    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/leads/:id/assign ────────────────────────────────────────────────
exports.assignLead = async (req, res) => {
  try {
    const { agentId } = req.body;
    const lead = await Lead.findByIdAndUpdate(
      req.params.id,
      { assignedAgent: agentId },
      { new: true }
    ).populate('assignedAgent', 'name email');

    if (!lead) return res.status(404).json({ success: false, message: 'Lead not found' });

    await Activity.create({
      type:        'note',
      description: `Lead assigned to ${lead.assignedAgent?.name || 'an agent'}`,
      lead:        lead._id,
      createdBy:   req.user._id
    });

    res.json({ success: true, data: lead });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
