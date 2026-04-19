# N8N Webhook Integration - Implementation Summary

## ✅ What Was Done

Your CRM is now fully integrated with n8n webhooks. When users submit a new lead:
1. **Frontend** sends data to n8n webhook
2. **Backend** saves data to MongoDB
3. **Error handling** ensures no data is lost if either service fails

---

## 📝 Code Changes Summary

### Frontend: `frontend/app.js` (Updated)

**old submitLeadForm function:**
```javascript
async function submitLeadForm(e) {
  // Only called backend API, no webhook integration
}
```

**New submitLeadForm function:**
```javascript
async function submitLeadForm(e) {
  e.preventDefault();
  // Validation: name, phone, email format
  // For NEW leads: 
  //   1. Send to n8n webhook
  //   2. Save to backend API
  // For UPDATE leads:
  //   1. Skip webhook, only update backend
  // Loading states: "Saving..." → "Sending to webhook..." → "Saving to DB..."
  // Error handling: If webhook fails, still saves to DB
}
```

**New Function: `sendToN8nWebhook(leadData)`**
- Sends POST to: `https://agnayi2026.app.n8n.cloud/webhook-test/new-lead`
- Includes timestamp and source metadata
- Gracefully handles failures

**New Function: `isValidEmail(email)`**
- Validates email formats before submission

---

### Backend: `backend/middleware/validateLead.js` (Created)

**Purpose:** Validate all lead data before saving to database

**Validates:**
- ✓ Name: required, non-empty string
- ✓ Phone: required, non-empty string
- ✓ Email: valid format (if provided)
- ✓ Budget: non-negative number
- ✓ Status: valid enum
- ✓ Source: valid enum
- ✓ Preferences: valid types

**Returns:** 400 with detailed errors if validation fails

---

### Backend: `backend/routes/leads.js` (Updated)

**Added validation middleware:**
```javascript
router.route('/')
  .get(getLeads)
  .post(validateLead, createLead);  // ← Added validateLead

router.route('/:id')
  .get(getLead)
  .put(validateLead, updateLead);   // ← Added validateLead (for updates too)
```

---

### Backend: `backend/controllers/leadController.js` (Updated)

**Updated `createLead()` function:**
- ✓ Duplicate phone number check (returns 409)
- ✓ Auto-calculates AI lead score
- ✓ Sets source to 'api' for webhook leads
- ✓ Logs detailed activity
- ✓ Better error messages

**Updated `updateLead()` function:**
- ✓ Duplicate phone check for updates
- ✓ Recalculates score on every update
- ✓ Proper validation error responses

---

## 🧪 How to Test

### Test 1: Submit Lead From Frontend
1. Go to: `http://localhost/leads.html`
2. Click "Add Lead" button
3. Fill form:
   - Name: "Test Lead"
   - Phone: "9999999999"
   - Email: "test@example.com"
   - Budget: 5000000
4. Click "Save Lead"
5. Check browser console (F12):
   - Should see n8n webhook response
   - Should see success toast: "Lead created and synced successfully!"

### Test 2: Test Backend with Postman/Curl

**Get Auth Token:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"agent1@crm.com","password":"agent123"}'
```

**Create Lead:**
```bash
curl -X POST http://localhost:5000/api/leads \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Priya Sharma",
       "phone": "9988776655",
       "email": "priya@email.com",
       "budget": 4500000,
       "preferences": {"propertyType": "villa", "location": "Pune"}
     }'
```

**Expected Response: (201 Created)**
```json
{
  "success": true,
  "message": "Lead created successfully",
  "data": {
    "_id": "...",
    "name": "Priya Sharma",
    "score": 33,
    "status": "New",
    "source": "api",
    ...
  }
}
```

### Test 3: Test Validation Errors

**Missing Required Fields:**
```bash
curl -X POST http://localhost:5000/api/leads \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{}'
```

**Expected Response: (400 Bad Request)**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Lead name is required and must be a non-empty string",
    "Phone number is required and must be a non-empty string"
  ]
}
```

### Test 4: Test Duplicate Phone

**Create two leads with same phone:**
```bash
# First call - succeeds
curl -X POST http://localhost:5000/api/leads ... -d '{"name":"Lead 1","phone":"9999899998"}'

# Second call - should fail
curl -X POST http://localhost:5000/api/leads ... -d '{"name":"Lead 2","phone":"9999899998"}'
```

**Expected Response: (409 Conflict)**
```json
{
  "success": false,
  "message": "A lead with this phone number already exists",
  "existingLeadId": "..."
}
```

---

## 🔍 What Happens Behind the Scenes

### When New Lead is Created:

```
User Input
    ↓
Frontend Validation (isValidEmail, required fields)
    ↓
Send to n8n webhook (POST, non-blocking)
    ↓
n8n processes lead (triggers your workflow)
    ↓
Save to Backend API (POST /api/leads)
    ↓
Validation Middleware (validateLead)
    ↓
Controller: leadController.createLead()
    │
    ├─ Duplicate phone check
    ├─ Create Lead document
    ├─ Calculate AI score
    ├─ Save to MongoDB
    ├─ Log Activity
    │
    └─ Return 201 + Lead data
    ↓
Frontend: Close modal, refresh list
    ↓
User sees success message + new lead in table
```

### Error Handling:

```
IF n8n webhook fails:
  ✓ Backend still saves lead (no data loss!)
  ✓ User sees: "Webhook call failed, but lead will be saved locally"
  ✓ Lead appears in dashboard

IF backend API fails:
  ✗ User sees: "Cannot connect to server"
  ✓ Can retry submission

IF validation fails:
  ✗ User sees: Specific error message (e.g., "Invalid email format")
  ✓ Lead is NOT saved
  ✓ User can fix and retry
```

---

## 📊 Lead Scoring (Automatic)

When a lead is created or updated, AI scoring runs automatically:

| Factor | Points | Example |
|--------|--------|---------|
| Budget ≥ 10 Cr | 30 | High budget = High priority |
| Email provided | 10 | Complete contact = 10 pts |
| Location specified | 15 | Known preference = 15 pts |
| Status: Qualified | 20 | Advanced status = More points |
| **Max Score** | **100** | Perfect lead |

Example: Lead with 50L budget + email + location = **33/100 score**

---

## 📋 Database Operations

### Create Lead Activity Log:
```javascript
{
  type: 'note',
  description: 'Lead "Rajesh Kumar" was from webhook/API (Score: 33)',
  lead: ObjectId('...'),
  createdBy: ObjectId('...'),
  createdAt: ISODate('...')
}
```

### Duplicate Phone Check:
```javascript
Lead.findOne({ phone: '9876543210' })
// Returns existing lead if found → 409 Conflict response
```

---

## ⚙️ Configuration Needed

### ONLY if you change the webhook URL:

**File:** `frontend/app.js` (Line ~695)

```javascript
async function sendToN8nWebhook(leadData) {
  const webhookUrl = 'https://agnayi2026.app.n8n.cloud/webhook-test/new-lead';
  // ↑ Change this URL to your actual n8n webhook
```

### Production Checklist:

Before deploying to production, update:
1. **Webhook URL** - Replace test endpoint with production endpoint
2. **API_BASE** - `frontend/app.js` line 11 (should be your production backend URL)
3. **JWT_SECRET** - Set in backend environment variables
4. **Database Connection** - Ensure MongoDB connection string is correct
5. **CORS** - Add your frontend domain to backend CORS settings

---

## 💡 Quick Reference

| Action | File | Line | Change |
|--------|------|------|--------|
| Submit lead with webhook | `frontend/app.js` | 645+ | Updated `submitLeadForm()` |
| Send to n8n | `frontend/app.js` | 710+ | New `sendToN8nWebhook()` |
| Validate lead data | `backend/middleware/validateLead.js` | NEW | Complete validation |
| Check duplicate phone | `backend/controllers/leadController.js` | 60+ | In `createLead()` |
| Calculate score | `backend/models/Lead.js` | (auto) | Runs on save |

---

## 🚀 You're All Set!

Your CRM now:
✅ Sends leads to n8n webhook
✅ Saves leads to MongoDB
✅ Validates all data
✅ Calculates AI scores
✅ Logs all activities
✅ Handles errors gracefully
✅ Shows proper loading states

**Next Steps:**
1. Test with the frontend (submit a lead)
2. Check MongoDB for saved lead
3. Check n8n for webhook execution
4. Monitor console for any errors
5. Ask questions if anything fails!
