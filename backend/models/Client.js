const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  name:  { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  type:  { type: String, enum: ['buyer', 'seller', 'both'], default: 'buyer' },
  address: { type: String, default: '' },
  budget:  { type: Number, default: 0 },
  preferences: {
    propertyType: { type: String, default: '' },
    location:     { type: String, default: '' }
  },
  linkedLeads:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lead' }],
  linkedDeals:   [{ type: mongoose.Schema.Types.ObjectId, ref: 'Deal' }],
  assignedAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes:  { type: String, default: '' },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' }
}, { timestamps: true });

module.exports = mongoose.model('Client', clientSchema);
