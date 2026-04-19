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
// Creates a new lead and calculates AI score
// Source can be: manual, website, referral, social, api (from webhook), other
exports.createLead = async (req, res) => {
  try {
    const { name, phone, email, budget, source } = req.body;

    // Final validation (in case middleware was bypassed)
    if (!name || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Name and phone are required fields'
      });
    }

    // Check for duplicates (same phone number)
    const existingLead = await Lead.findOne({ phone: phone.trim() });
    if (existingLead) {
      return res.status(409).json({
        success: false,
        message: 'A lead with this phone number already exists',
        existingLeadId: existingLead._id
      });
    }

    // Create lead
    const lead = new Lead(req.body);
    
    // Calculate AI score before saving
    lead.calculateScore();
    
    // Ensure source defaults to 'api' if not provided (webhook leads)
    if (!lead.source) {
      lead.source = source || 'api';
    }
    
    await lead.save();

    // Log activity
    const sourceLabel = {
      manual: 'manually created',
      website: 'from website',
      referral: 'from referral',
      social: 'from social media',
      api: 'from webhook/API',
      other: 'created'
    };

    await Activity.create({
      type:        'note',
      description: `Lead "${lead.name}" was ${sourceLabel[lead.source] || 'created'} (Score: ${lead.score})`,
      lead:        lead._id,
      createdBy:   req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: lead
    });
  } catch (err) {
    // Handle MongoDB validation errors
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    // Handle duplicate key errors
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(409).json({
        success: false,
        message: `A lead with this ${field} already exists`
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || 'Failed to create lead'
    });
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
// Updates an existing lead
exports.updateLead = async (req, res) => {
  try {
    const oldLead = await Lead.findById(req.params.id);
    if (!oldLead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    // Check for duplicate phone (if phone is being updated)
    if (req.body.phone && req.body.phone !== oldLead.phone) {
      const existing = await Lead.findOne({
        phone: req.body.phone.trim(),
        _id: { $ne: req.params.id }
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Another lead with this phone number already exists'
        });
      }
    }

    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('assignedAgent', 'name email');

    // Recalculate score on update
    lead.calculateScore();
    await lead.save();

    // Log status change activity
    if (req.body.status && oldLead.status !== req.body.status) {
      await Activity.create({
        type:        'status_change',
        description: `Status changed from "${oldLead.status}" → "${req.body.status}"`,
        lead:        lead._id,
        createdBy:   req.user._id
      });
    }

    res.json({
      success: true,
      message: 'Lead updated successfully',
      data: lead
    });
  } catch (err) {
    // Handle MongoDB validation errors
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || 'Failed to update lead'
    });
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
