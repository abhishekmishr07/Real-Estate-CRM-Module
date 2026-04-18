const Property = require('../models/Property');

// ─── GET /api/properties ──────────────────────────────────────────────────────
exports.getProperties = async (req, res) => {
  try {
    const { status, type, minPrice, maxPrice, city, page = 1, limit = 20, search } = req.query;
    const query = {};

    if (status) query.status = status;
    if (type)   query.type   = type;
    if (city)   query['location.city'] = { $regex: city, $options: 'i' };

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseInt(minPrice);
      if (maxPrice) query.price.$lte = parseInt(maxPrice);
    }

    if (search) {
      query.$or = [
        { title:              { $regex: search, $options: 'i' } },
        { description:        { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
        { 'location.city':    { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Property.countDocuments(query);
    const properties = await Property.find(query)
      .populate('listedBy', 'name email')
      .sort({ featured: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: properties,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/properties ─────────────────────────────────────────────────────
exports.createProperty = async (req, res) => {
  try {
    const property = await Property.create({ ...req.body, listedBy: req.user._id });
    res.status(201).json({ success: true, data: property });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/properties/:id ──────────────────────────────────────────────────
exports.getProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate('listedBy', 'name email');
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    res.json({ success: true, data: property });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/properties/:id ──────────────────────────────────────────────────
exports.updateProperty = async (req, res) => {
  try {
    const property = await Property.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    res.json({ success: true, data: property });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/properties/:id ───────────────────────────────────────────────
exports.deleteProperty = async (req, res) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });
    res.json({ success: true, message: 'Property deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/properties/recommendations ──────────────────────────────────────
exports.getRecommendations = async (req, res) => {
  try {
    const { budget, type, city } = req.query;
    const query = { status: 'Available' };

    if (type && type !== 'any') query.type = type;
    if (city) query['location.city'] = { $regex: city, $options: 'i' };
    if (budget) {
      const b = parseInt(budget);
      query.price = { $gte: b * 0.5, $lte: b * 1.3 };
    }

    const properties = await Property.find(query)
      .sort({ featured: -1, price: 1 })
      .limit(6);

    res.json({ success: true, data: properties });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
