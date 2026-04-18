const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['call', 'email', 'meeting', 'note', 'followup', 'status_change'],
    required: true
  },
  description: { type: String, required: true },
  lead:         { type: mongoose.Schema.Types.ObjectId, ref: 'Lead' },
  client:       { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  deal:         { type: mongoose.Schema.Types.ObjectId, ref: 'Deal' },
  createdBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  scheduledAt:  { type: Date },
  completed:    { type: Boolean, default: false }
}, { timestamps: true });

// Index for efficient querying by entity
activitySchema.index({ lead: 1, createdAt: -1 });
activitySchema.index({ client: 1, createdAt: -1 });
activitySchema.index({ deal: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
