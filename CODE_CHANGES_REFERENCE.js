/**
 * ═══════════════════════════════════════════════════════════════════════════
 * EXACT CODE CHANGES – COPY & PASTE REFERENCE
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ═════════════════════════════════════════════════════════════════════════
   1. FRONTEND: app.js - submitLeadForm() function (Lines 645-709)
   ═════════════════════════════════════════════════════════════════════════ */

const FRONTEND_LEAD_SUBMISSION = `
async function submitLeadForm(e) {
  e.preventDefault();
  const id  = document.getElementById('lead-id').value;
  const btn = document.getElementById('save-lead-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';

  const payload = {
    name:   document.getElementById('lead-name').value?.trim(),
    email:  document.getElementById('lead-email').value?.trim(),
    phone:  document.getElementById('lead-phone').value?.trim(),
    budget: parseInt(document.getElementById('lead-budget').value) || 0,
    status: document.getElementById('lead-status').value,
    source: id ? document.getElementById('lead-source').value : 'api', // New leads from webhook get 'api' source
    notes:  document.getElementById('lead-notes').value?.trim(),
    preferences: {
      propertyType: document.getElementById('lead-ptype')?.value    || 'any',
      location:     document.getElementById('lead-location')?.value?.trim() || '',
    },
    assignedAgent: document.getElementById('lead-agent')?.value    || undefined,
    followUpDate:  document.getElementById('lead-followup')?.value || undefined,
  };

  try {
    // Validation
    if (!payload.name) throw new Error('Lead name is required');
    if (!payload.phone) throw new Error('Phone number is required');
    if (payload.email && !isValidEmail(payload.email)) throw new Error('Invalid email format');

    if (id) {
      // UPDATE: Skip webhook for updates, just update backend
      await api(\`/leads/\${id}\`, { method: 'PUT', body: JSON.stringify(payload) });
      Toast.success('Lead updated successfully!');
    } else {
      // NEW LEAD: Send to both n8n webhook AND backend API
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Sending to webhook…';
      
      await sendToN8nWebhook(payload);
      Toast.info('Webhook call sent');
      
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving to database…';
      await api('/leads', { method: 'POST', body: JSON.stringify(payload) });
      Toast.success('Lead created and synced successfully!');
    }
    
    Modal.close('lead-modal');
    fetchLeads();
  } catch (err) {
    Toast.error(err.message || 'Failed to save lead');
  }

  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Lead';
}
`;

/* ═════════════════════════════════════════════════════════════════════════
   2. FRONTEND: app.js - sendToN8nWebhook() function (NEW)
   ═════════════════════════════════════════════════════════════════════════ */

const FRONTEND_WEBHOOK_SENDER = `
/**
 * Send lead data to n8n webhook
 * @param {Object} leadData - Lead information
 */
async function sendToN8nWebhook(leadData) {
  const webhookUrl = 'https://agnayi2026.app.n8n.cloud/webhook-test/new-lead';
  
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        source: 'crm-app',
        ...leadData
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('n8n webhook error:', errorText);
      throw new Error(\`Webhook returned \${response.status}: \${errorText}\`);
    }

    const result = await response.json();
    console.log('n8n webhook response:', result);
    return result;
  } catch (err) {
    console.error('n8n webhook call failed:', err);
    // Don't throw - let the backend save happen even if webhook fails
    Toast.warning('Webhook call failed, but lead will be saved locally');
  }
}
`;

/* ═════════════════════════════════════════════════════════════════════════
   3. FRONTEND: app.js - isValidEmail() helper (NEW)
   ═════════════════════════════════════════════════════════════════════════ */

const FRONTEND_EMAIL_VALIDATOR = `
/**
 * Email validation helper
 */
function isValidEmail(email) {
  return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
}
`;

/* ═════════════════════════════════════════════════════════════════════════
   4. BACKEND: routes/leads.js (UPDATED)
   ═════════════════════════════════════════════════════════════════════════ */

const BACKEND_ROUTES_UPDATED = `
const express  = require('express');
const router   = express.Router();
const { getLeads, createLead, getLead, updateLead, deleteLead, assignLead } = require('../controllers/leadController');
const { protect }      = require('../middleware/auth');
const { roleCheck }    = require('../middleware/roleCheck');
const { validateLead } = require('../middleware/validateLead');  // ← NEW IMPORT

router.use(protect);

router.route('/')
  .get(getLeads)
  .post(validateLead, createLead);  // ← Added validateLead middleware

router.route('/:id')
  .get(getLead)
  .put(validateLead, updateLead)  // ← Added validateLead middleware
  .delete(roleCheck('admin', 'manager'), deleteLead);

router.put('/:id/assign', roleCheck('admin', 'manager'), assignLead);

module.exports = router;
`;

/* ═════════════════════════════════════════════════════════════════════════
   5. BACKEND: middleware/validateLead.js (NEW FILE)
   ═════════════════════════════════════════════════════════════════════════ */

const BACKEND_VALIDATION_MIDDLEWARE = `
/**
 * Lead Validation Middleware
 * Validates lead data before database operations
 */

const validateLead = (req, res, next) => {
  const { name, phone, email, budget, status, source, preferences } = req.body;

  const errors = [];

  // Required fields
  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('Lead name is required and must be a non-empty string');
  }

  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    errors.push('Phone number is required and must be a non-empty string');
  }

  // Optional fields validation
  if (email && typeof email === 'string' && email.trim()) {
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      errors.push('Invalid email format');
    }
  }

  if (budget !== undefined && budget !== null && budget !== '') {
    const budgetNum = Number(budget);
    if (isNaN(budgetNum) || budgetNum < 0) {
      errors.push('Budget must be a non-negative number');
    }
  }

  if (status && !['New', 'Contacted', 'Qualified', 'Closed', 'Lost'].includes(status)) {
    errors.push('Invalid lead status');
  }

  if (source && !['manual', 'website', 'referral', 'social', 'api', 'other'].includes(source)) {
    errors.push('Invalid lead source');
  }

  // Preferences validation
  if (preferences) {
    if (preferences.propertyType && !['apartment', 'villa', 'plot', 'commercial', 'penthouse', 'any'].includes(preferences.propertyType)) {
      errors.push('Invalid property type preference');
    }

    if (preferences.minSize !== undefined && preferences.minSize !== null && preferences.minSize !== '') {
      const minSizeNum = Number(preferences.minSize);
      if (isNaN(minSizeNum) || minSizeNum < 0) {
        errors.push('Property min size must be a non-negative number');
      }
    }

    if (preferences.maxSize !== undefined && preferences.maxSize !== null && preferences.maxSize !== '') {
      const maxSizeNum = Number(preferences.maxSize);
      if (isNaN(maxSizeNum) || maxSizeNum < 0) {
        errors.push('Property max size must be a non-negative number');
      }
    }
  }

  // Return validation errors
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  // Sanitize and normalize data
  req.body.name = name.trim();
  req.body.phone = phone.trim();
  if (email) req.body.email = email.trim().toLowerCase();
  if (budget !== undefined && budget !== null && budget !== '') {
    req.body.budget = Number(budget);
  }

  next();
};

module.exports = { validateLead };
`;

/* ═════════════════════════════════════════════════════════════════════════
   6. BACKEND: controllers/leadController.js - createLead() function (UPDATED)
   ═════════════════════════════════════════════════════════════════════════ */

const BACKEND_CREATE_LEAD = `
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
      description: \`Lead "\${lead.name}" was \${sourceLabel[lead.source] || 'created'} (Score: \${lead.score})\`,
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
        message: \`A lead with this \${field} already exists\`
      });
    }

    res.status(500).json({
      success: false,
      message: err.message || 'Failed to create lead'
    });
  }
};
`;

/* ═════════════════════════════════════════════════════════════════════════
   7. BACKEND: controllers/leadController.js - updateLead() function (UPD)
   ═════════════════════════════════════════════════════════════════════════ */

const BACKEND_UPDATE_LEAD = `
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
        description: \`Status changed from "\${oldLead.status}" → "\${req.body.status}"\`,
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
`;

/* ═════════════════════════════════════════════════════════════════════════
   TESTING QUICK START
   ═════════════════════════════════════════════════════════════════════════ */

const QUICK_TEST = `
TEST 1: Submit from Frontend (Visual Test)
───────────────────────────────────────────
1. Open: http://localhost/leads.html
2. Click "Add Lead"
3. Fill: Name, Phone, Email
4. Click "Save Lead"
5. Watch console (F12 > Console):
   • Should see: "n8n webhook response: {..."
   • Should see: Toast "Lead created and synced successfully!"
   • Should see: New lead in table

TEST 2: Postman Test (API Test)
───────────────────────────────
1. GET auth token:
   POST http://localhost:5000/api/auth/login
   Body: {"email":"agent1@crm.com","password":"agent123"}

2. Copy token to bearer token

3. Create lead:
   POST http://localhost:5000/api/leads
   Header: Authorization: Bearer <TOKEN>
   Body: {
     "name": "Test Lead",
     "phone": "9999999999",
     "email": "test@example.com"
   }

4. Check response: Status 201, Lead in response with score

TEST 3: Check Database
──────────────────────
1. MongoDB shell or Compass:
   db.leads.find()
   • Should see newly created lead
   • Should have score calculated
   • Should have source: 'api'

2. Check Activities log:
   db.activities.find({lead: ObjectId("<LEAD_ID>")})
   • Should see "Lead created..." entry
   • Should have timestamp
`;

module.exports = {
  FRONTEND_LEAD_SUBMISSION,
  FRONTEND_WEBHOOK_SENDER,
  FRONTEND_EMAIL_VALIDATOR,
  BACKEND_ROUTES_UPDATED,
  BACKEND_VALIDATION_MIDDLEWARE,
  BACKEND_CREATE_LEAD,
  BACKEND_UPDATE_LEAD,
  QUICK_TEST
};
