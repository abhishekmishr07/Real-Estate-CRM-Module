const Client   = require('../models/Client');
const Activity = require('../models/Activity');

// ─── GET /api/clients ─────────────────────────────────────────────────────────
exports.getClients = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20, search } = req.query;
    const query = {};

    if (type)   query.type   = type;
    if (status) query.status = status;
    if (req.user.role === 'agent') query.assignedAgent = req.user._id;

    if (search) {
      query.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const total   = await Client.countDocuments(query);
    const clients = await Client.find(query)
      .populate('assignedAgent', 'name email')
      .populate('linkedLeads',   'name status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: clients,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/clients ────────────────────────────────────────────────────────
exports.createClient = async (req, res) => {
  try {
    const client = await Client.create({
      ...req.body,
      assignedAgent: req.body.assignedAgent || req.user._id
    });
    res.status(201).json({ success: true, data: client });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/clients/:id ─────────────────────────────────────────────────────
exports.getClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('assignedAgent', 'name email')
      .populate('linkedLeads')
      .populate('linkedDeals');

    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, data: client });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/clients/:id ─────────────────────────────────────────────────────
exports.updateClient = async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, data: client });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/clients/:id ──────────────────────────────────────────────────
exports.deleteClient = async (req, res) => {
  try {
    const client = await Client.findByIdAndDelete(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, message: 'Client deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
