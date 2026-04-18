const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema({
  title:    { type: String, required: true, trim: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
  client:   { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  agent:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  stage: {
    type: String,
    enum: ['Negotiation', 'Agreement', 'Inspection', 'Financing', 'Closed', 'Lost'],
    default: 'Negotiation'
  },
  value:          { type: Number, required: true, min: 0 },
  commissionRate: { type: Number, default: 2.5 },  // percentage
  commission:     { type: Number, default: 0 },
  documents: [{
    name:       { type: String },
    url:        { type: String },
    uploadedAt: { type: Date, default: Date.now }
  }],
  notes:            { type: String, default: '' },
  expectedCloseDate: { type: Date },
  closedAt:          { type: Date }
}, { timestamps: true });

// ─── Auto-calc commission before save ─────────────────────────────────────────
dealSchema.pre('save', function (next) {
  if (this.value && this.commissionRate) {
    this.commission = parseFloat(((this.value * this.commissionRate) / 100).toFixed(2));
  }
  if (this.stage === 'Closed' && !this.closedAt) {
    this.closedAt = new Date();
  }
  next();
});

// ─── Auto-calc commission on update ───────────────────────────────────────────
dealSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.value && update.commissionRate) {
    update.commission = parseFloat(((update.value * update.commissionRate) / 100).toFixed(2));
  }
  if (update.stage === 'Closed') {
    update.closedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Deal', dealSchema);
