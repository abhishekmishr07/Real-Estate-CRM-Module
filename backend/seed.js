/**
 * ─────────────────────────────────────────────────────────────
 *  Real Estate CRM – Seed Script
 *  Run: npm run seed
 * ─────────────────────────────────────────────────────────────
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const User     = require('./models/User');
const Lead     = require('./models/Lead');
const Property = require('./models/Property');
const Client   = require('./models/Client');
const Deal     = require('./models/Deal');
const Activity = require('./models/Activity');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real-estate-crm';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear all collections
  await Promise.all([
    User.deleteMany({}), Lead.deleteMany({}), Property.deleteMany({}),
    Client.deleteMany({}), Deal.deleteMany({}), Activity.deleteMany({})
  ]);
  console.log('🗑️  Cleared all collections');

  // ─── Users ────────────────────────────────────────────────────────────────
  const [admin, manager, agent1, agent2] = await User.create([
    { name: 'Admin Shah',       email: 'admin@crm.com',   password: 'admin123',   role: 'admin' },
    { name: 'Meera Manager',    email: 'manager@crm.com', password: 'manager123', role: 'manager' },
    { name: 'Arjun Kapoor',     email: 'agent1@crm.com',  password: 'agent123',   role: 'agent' },
    { name: 'Priya Sharma',     email: 'agent2@crm.com',  password: 'agent123',   role: 'agent' }
  ]);
  console.log('👤 Users created');

  // ─── Properties ───────────────────────────────────────────────────────────
  const properties = await Property.create([
    {
      title: 'Skyline Penthouse',
      description: 'Luxurious penthouse with panoramic city views, premium finishes throughout.',
      location: { address: '12 Juhu Beach Road', city: 'Mumbai', state: 'Maharashtra', pincode: '400049' },
      price: 45000000, size: 4200, type: 'penthouse', bedrooms: 5, bathrooms: 4,
      amenities: ['Pool', 'Gym', 'Concierge', 'Parking', 'Garden Terrace'],
      images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800'],
      featured: true, status: 'Available', listedBy: admin._id
    },
    {
      title: 'Green Valley Villa',
      description: 'Spacious 4BHK villa in a gated community with world-class amenities.',
      location: { address: '45 Koregaon Park', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
      price: 22000000, size: 3500, type: 'villa', bedrooms: 4, bathrooms: 3,
      amenities: ['Pool', 'Garden', 'Gym', 'Club House', 'Security'],
      images: ['https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800'],
      featured: true, status: 'Available', listedBy: agent1._id
    },
    {
      title: 'Central Park Apartment',
      description: 'Modern 3BHK with stunning park views and modern interiors.',
      location: { address: '22 MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
      price: 12500000, size: 1800, type: 'apartment', bedrooms: 3, bathrooms: 2,
      amenities: ['Gym', 'Parking', 'Power Backup', 'Security'],
      images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800'],
      featured: false, status: 'Available', listedBy: agent2._id
    },
    {
      title: 'Prime Commercial Space',
      description: 'Grade-A commercial space in the heart of the business district.',
      location: { address: 'Bandra Kurla Complex', city: 'Mumbai', state: 'Maharashtra', pincode: '400051' },
      price: 85000000, size: 8000, type: 'commercial', bedrooms: 0, bathrooms: 4,
      amenities: ['24/7 Security', 'Cafe', 'Conference Rooms', 'Parking', 'High-Speed Internet'],
      images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?w=800'],
      featured: true, status: 'Under Negotiation', listedBy: admin._id
    },
    {
      title: 'Sunrise 2BHK',
      description: 'Affordable and cozy 2BHK apartment with excellent connectivity.',
      location: { address: 'Sector 62', city: 'Noida', state: 'Uttar Pradesh', pincode: '201301' },
      price: 5500000, size: 1100, type: 'apartment', bedrooms: 2, bathrooms: 2,
      amenities: ['Parking', 'Lift', 'Power Backup'],
      images: ['https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800'],
      featured: false, status: 'Available', listedBy: agent1._id
    },
    {
      title: 'Heritage Plot – South Block',
      description: 'Premium residential plot in a fast-developing locality.',
      location: { address: 'Whitefield Extension', city: 'Bengaluru', state: 'Karnataka', pincode: '560066' },
      price: 9800000, size: 2400, type: 'plot', bedrooms: 0, bathrooms: 0,
      amenities: ['Corner Plot', 'Road Facing', 'RERA Approved'],
      images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800'],
      featured: false, status: 'Sold', listedBy: agent2._id
    }
  ]);
  console.log('🏠 Properties created');

  // ─── Leads ────────────────────────────────────────────────────────────────
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const leads = await Lead.create([
    { name: 'Rohit Verma',   email: 'rohit@email.com',  phone: '9876543210', budget: 15000000, status: 'Qualified', source: 'referral',  assignedAgent: agent1._id, preferences: { propertyType: 'villa',      location: 'Pune' },        followUpDate: tomorrow, notes: 'Very interested, ready to visit.' },
    { name: 'Sneha Gupta',   email: 'sneha@email.com',  phone: '9765432100', budget: 8000000,  status: 'Contacted', source: 'website',   assignedAgent: agent1._id, preferences: { propertyType: 'apartment', location: 'Mumbai' },       followUpDate: nextWeek, notes: 'Looking for 3BHK, prefers east-facing.' },
    { name: 'Ankit Joshi',   email: 'ankit@email.com',  phone: '9654321009', budget: 5000000,  status: 'New',       source: 'social',    assignedAgent: agent2._id, preferences: { propertyType: 'apartment', location: 'Noida' } },
    { name: 'Divya Nair',    email: 'divya@email.com',  phone: '9543210098', budget: 25000000, status: 'Qualified', source: 'referral',  assignedAgent: agent2._id, preferences: { propertyType: 'penthouse', location: 'Mumbai' },      followUpDate: tomorrow, notes: 'High-net-worth, interested in Skyline Penthouse.' },
    { name: 'Kiran Mehta',   email: 'kiran@email.com',  phone: '9432100987', budget: 12000000, status: 'Closed',    source: 'manual',    assignedAgent: agent1._id, preferences: { propertyType: 'apartment', location: 'Bengaluru' },    convertedToClient: true },
    { name: 'Suresh Rao',                               phone: '9321009876', budget: 4500000,  status: 'New',       source: 'api',       assignedAgent: agent2._id, preferences: { propertyType: 'any',       location: 'Chennai' } },
    { name: 'Pooja Singh',   email: 'pooja@email.com',  phone: '9210098765', budget: 18000000, status: 'Contacted', source: 'website',   assignedAgent: agent1._id, preferences: { propertyType: 'villa',      location: 'Hyderabad' } },
    { name: 'Rajesh Kumar',  email: 'rajesh@email.com', phone: '9109876543', budget: 7500000,  status: 'Lost',      source: 'social',    assignedAgent: agent2._id, preferences: { propertyType: 'apartment', location: 'Pune' },        notes: 'Budget did not match available stock.' },
    { name: 'Meena Pillai',  email: 'meena@email.com',  phone: '9098765432', budget: 30000000, status: 'Qualified', source: 'referral',  assignedAgent: agent1._id, preferences: { propertyType: 'commercial', location: 'Mumbai' },      followUpDate: nextWeek },
    { name: 'Tarun Bose',    email: 'tarun@email.com',  phone: '8987654321', budget: 6500000,  status: 'New',       source: 'manual',    assignedAgent: agent2._id, preferences: { propertyType: 'plot',      location: 'Bengaluru' } }
  ]);
  console.log('🎯 Leads created');

  // ─── Clients ──────────────────────────────────────────────────────────────
  const clients = await Client.create([
    {
      name: 'Kiran Mehta', email: 'kiran@email.com', phone: '9432100987',
      type: 'buyer', budget: 12000000, assignedAgent: agent1._id,
      preferences: { propertyType: 'apartment', location: 'Bengaluru' },
      linkedLeads: [leads[4]._id], status: 'active',
      notes: 'Converted from lead. Finalized Central Park Apartment.'
    },
    {
      name: 'Rohit Verma', email: 'rohit@email.com', phone: '9876543210',
      type: 'buyer', budget: 15000000, assignedAgent: agent1._id,
      preferences: { propertyType: 'villa', location: 'Pune' },
      linkedLeads: [leads[0]._id], status: 'active'
    },
    {
      name: 'Corporate Spaces Ltd', email: 'corp@spaces.com', phone: '8800123456',
      type: 'seller', assignedAgent: admin._id, status: 'active',
      notes: 'Developer client listing commercial properties in BKC.'
    },
    {
      name: 'Divya Nair', email: 'divya@email.com', phone: '9543210098',
      type: 'buyer', budget: 25000000, assignedAgent: agent2._id,
      preferences: { propertyType: 'penthouse', location: 'Mumbai' },
      linkedLeads: [leads[3]._id], status: 'active'
    }
  ]);
  console.log('👥 Clients created');

  // ─── Deals ────────────────────────────────────────────────────────────────
  const deals = await Deal.create([
    {
      title: 'Central Park Apartment – Kiran Mehta',
      property: properties[2]._id, client: clients[0]._id, agent: agent1._id,
      stage: 'Closed', value: 12500000, commissionRate: 2.5,
      notes: 'Deal closed successfully. Documents verified.',
      closedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      expectedCloseDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
    },
    {
      title: 'Green Valley Villa – Rohit Verma',
      property: properties[1]._id, client: clients[1]._id, agent: agent1._id,
      stage: 'Agreement', value: 22000000, commissionRate: 2.5,
      notes: 'Agreement signed. Waiting for bank sanction.',
      expectedCloseDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000)
    },
    {
      title: 'BKC Commercial Space – Corp Spaces',
      property: properties[3]._id, client: clients[2]._id, agent: agent2._id,
      stage: 'Negotiation', value: 85000000, commissionRate: 1.5,
      notes: 'Price negotiation in progress. Seller flexible.',
      expectedCloseDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000)
    },
    {
      title: 'Skyline Penthouse – Divya Nair',
      property: properties[0]._id, client: clients[3]._id, agent: agent2._id,
      stage: 'Inspection', value: 45000000, commissionRate: 2.0,
      notes: 'Structural inspection scheduled for next week.',
      expectedCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    }
  ]);
  console.log('💼 Deals created');

  // Update clients with linked deals
  await Client.findByIdAndUpdate(clients[0]._id, { linkedDeals: [deals[0]._id] });
  await Client.findByIdAndUpdate(clients[1]._id, { linkedDeals: [deals[1]._id] });
  await Client.findByIdAndUpdate(clients[2]._id, { linkedDeals: [deals[2]._id] });
  await Client.findByIdAndUpdate(clients[3]._id, { linkedDeals: [deals[3]._id] });

  // ─── Activities ───────────────────────────────────────────────────────────
  await Activity.create([
    { type: 'call',          description: 'Initial call with Rohit. He is very interested in the villa.', lead: leads[0]._id, createdBy: agent1._id },
    { type: 'meeting',       description: 'Property site visit scheduled for Saturday.', lead: leads[0]._id, createdBy: agent1._id, scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000) },
    { type: 'email',         description: 'Sent property brochure and price list to Sneha.', lead: leads[1]._id, createdBy: agent1._id },
    { type: 'note',          description: 'Divya confirmed she has pre-approved home loan of 3Cr.', lead: leads[3]._id, createdBy: agent2._id },
    { type: 'status_change', description: 'Lead status changed from "New" → "Qualified"', lead: leads[3]._id, createdBy: agent2._id },
    { type: 'call',          description: 'Called Kiran to confirm deal close documents.', client: clients[0]._id, createdBy: agent1._id },
    { type: 'status_change', description: 'Deal stage moved from "Financing" → "Closed"', deal: deals[0]._id, createdBy: agent1._id },
    { type: 'meeting',       description: 'Agreement signing meeting with Rohit at office.', deal: deals[1]._id, createdBy: agent1._id },
    { type: 'call',          description: 'Price negotiation call. Corp Spaces counter-offered at 8Cr.', deal: deals[2]._id, createdBy: agent2._id },
    { type: 'followup',      description: 'Follow-up scheduled with Meena Pillai about commercial space viewing.', lead: leads[8]._id, createdBy: agent1._id, scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) }
  ]);
  console.log('📅 Activities created');

  console.log('\n✅ Seeding complete!\n');
  console.log('─────────────────────────────────────────');
  console.log('🔐 Login Credentials:');
  console.log('   Admin:   admin@crm.com    / admin123');
  console.log('   Manager: manager@crm.com  / manager123');
  console.log('   Agent 1: agent1@crm.com   / agent123');
  console.log('   Agent 2: agent2@crm.com   / agent123');
  console.log('─────────────────────────────────────────\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
