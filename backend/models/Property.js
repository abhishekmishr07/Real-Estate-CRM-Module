const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  location: {
    address: { type: String, required: true },
    city:    { type: String, required: true },
    state:   { type: String, default: '' },
    pincode: { type: String, default: '' }
  },
  price:     { type: Number, required: true, min: 0 },
  size:      { type: Number, default: 0 },   // sq ft
  type: {
    type: String,
    enum: ['apartment', 'villa', 'plot', 'commercial', 'penthouse'],
    required: true
  },
  status: {
    type: String,
    enum: ['Available', 'Sold', 'Rented', 'Under Negotiation'],
    default: 'Available'
  },
  bedrooms:  { type: Number, default: 0 },
  bathrooms: { type: Number, default: 0 },
  amenities: [{ type: String }],
  images:    [{ type: String }],
  featured:  { type: Boolean, default: false },
  listedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Full-text search index
propertySchema.index({ title: 'text', description: 'text', 'location.city': 'text', 'location.address': 'text' });

module.exports = mongoose.model('Property', propertySchema);
