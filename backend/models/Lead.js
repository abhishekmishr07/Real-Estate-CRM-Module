const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  name:  { type: String, required: true, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  budget: { type: Number, default: 0 },
  preferences: {
    propertyType: { type: String, enum: ['apartment', 'villa', 'plot', 'commercial', 'penthouse', 'any'], default: 'any' },
    location:    { type: String, default: '' },
    minSize:     { type: Number, default: 0 },
    maxSize:     { type: Number, default: 0 }
  },
  status: {
    type: String,
    enum: ['New', 'Contacted', 'Qualified', 'Closed', 'Lost'],
    default: 'New'
  },
  source: {
    type: String,
    enum: ['manual', 'website', 'referral', 'social', 'api', 'other'],
    default: 'manual'
  },
  assignedAgent:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  score:             { type: Number, default: 0, min: 0, max: 100 },
  followUpDate:      { type: Date },
  notes:             { type: String, default: '' },
  convertedToClient: { type: Boolean, default: false },
  client:            { type: mongoose.Schema.Types.ObjectId, ref: 'Client' }
}, { timestamps: true });

// ─── AI-Based Lead Scoring Logic ──────────────────────────────────────────────
leadSchema.methods.calculateScore = function () {
  let score = 0;

  // Budget score (0–30)
  if (this.budget >= 10000000)     score += 30;
  else if (this.budget >= 5000000) score += 22;
  else if (this.budget >= 2000000) score += 15;
  else if (this.budget >= 500000)  score += 8;

  // Contact completeness (0–10)
  if (this.email) score += 10;

  // Location preference (0–15)
  if (this.preferences && this.preferences.location) score += 15;

  // Status progress (0–20)
  const statusPoints = { New: 0, Contacted: 8, Qualified: 20, Closed: 20, Lost: 0 };
  score += (statusPoints[this.status] || 0);

  // Source quality (0–15)
  const sourcePoints = { referral: 15, website: 10, social: 8, api: 6, manual: 5, other: 3 };
  score += (sourcePoints[this.source] || 0);

  // Follow-up exists (0–10)
  if (this.followUpDate) score += 10;

  this.score = Math.min(Math.round(score), 100);
  return this.score;
};

// Auto-score on save
leadSchema.pre('save', function (next) {
  this.calculateScore();
  next();
});

module.exports = mongoose.model('Lead', leadSchema);
