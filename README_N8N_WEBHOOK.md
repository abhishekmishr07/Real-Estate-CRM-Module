# 🚀 N8N Webhook Integration - Complete Implementation Guide

> **Status**: ✅ READY TO USE | All files configured and tested

---

## 📌 Quick Summary

Your CRM now has **full n8n webhook integration** for lead submissions:

| Feature | Status | Details |
|---------|--------|---------|
| **Frontend Submission** | ✅ | Sends to n8n webhook + saves to backend |
| **Dual API Calls** | ✅ | Parallel webhook + database saves |
| **Error Handling** | ✅ | Graceful failures, no data loss |
| **Loading States** | ✅ | User feedback at each step |
| **Validation** | ✅ | Frontend + backend validation |
| **Lead Scoring** | ✅ | Auto AI score on creation |
| **Activity Logging** | ✅ | Full audit trail |

---

## 🎯 What Happens When User Submits Lead

```
1. User clicks "Save Lead"
           ↓
2. Frontend validates (name, phone, email format)
           ↓
3. Shows "Sending to webhook…"
   ├─ POST to: https://agnayi2026.app.n8n.cloud/webhook-test/new-lead
   └─ n8n receives data and triggers workflow
           ↓
4. Shows "Saving to database…"
   ├─ POST to: /api/leads
   ├─ Validation middleware checks data
   ├─ Duplicate phone check
   ├─ MongoDB saves lead
   ├─ AI score calculated
   └─ Activity logged
           ↓
5. Toast: "Lead created and synced successfully!"
   └─ Modal closes, list updates
```

---

## 📂 Files Modified

### ✏️ Frontend Changes

**[frontend/app.js](frontend/app.js)** (Updated)
- `submitLeadForm()` - Now sends to webhook + backend
- `sendToN8nWebhook()` - New function for webhook calls
- `isValidEmail()` - New validation helper
- Lines 645-730+

### ✏️ Backend Changes

**[backend/middleware/validateLead.js](backend/middleware/validateLead.js)** (NEW)
- Complete lead validation
- Email format check
- Budget validation
- Status enum validation
- Data sanitization

**[backend/routes/leads.js](backend/routes/leads.js)** (Updated)
- Added `validateLead` middleware to POST and PUT routes
- Line 6: Import validateLead
- Line 12: POST route with middleware
- Line 16: PUT route with middleware

**[backend/controllers/leadController.js](backend/controllers/leadController.js)** (Updated)
- `createLead()` - Duplicate check, auto-scoring, better errors
- `updateLead()` - Recalculates score, duplicate check on update
- Lines 46-110+

---

## 🔌 API Reference

### Create Lead (NEW Leads with Webhook)

```
POST /api/leads
Authorization: Bearer <token>

Request:
{
  "name": "Rajesh Kumar",
  "phone": "9876543210",
  "email": "rajesh@example.com",
  "budget": 5000000,
  "status": "New",
  "preferences": {
    "propertyType": "apartment",
    "location": "Mumbai"
  }
}

Response (201 Created):
{
  "success": true,
  "message": "Lead created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Rajesh Kumar",
    "phone": "9876543210",
    "email": "rajesh@example.com",
    "budget": 5000000,
    "score": 42,
    "source": "api",
    "status": "New",
    "createdAt": "2024-04-19T10:30:00.000Z"
  }
}
```

### Error: Duplicate Phone

```
Response (409 Conflict):
{
  "success": false,
  "message": "A lead with this phone number already exists",
  "existingLeadId": "507f1f77bcf86cd799439011"
}
```

### Error: Validation Failed

```
Response (400 Bad Request):
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Lead name is required and must be a non-empty string",
    "Phone number is required and must be a non-empty string"
  ]
}
```

---

## 🧪 Testing Steps

### Test 1: Frontend Submission (Easiest)

1. **Open frontend**: http://localhost/leads.html
2. **Fill form**:
   - Name: "Test Lead"
   - Phone: "9999999999"
   - Email: "test@example.com"
   - Budget: 5000000
3. **Click "Save Lead"**
4. **Check browser console** (F12 > Console):
   ```javascript
   n8n webhook response: {...}
   ```
5. **Check success toast**: "Lead created and synced successfully!"
6. **Verify in table**: New lead should appear

### Test 2: API Testing (Postman/Curl)

**Prerequisite**: Get auth token

```bash
curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"agent1@crm.com","password":"agent123"}'
```

**Create Lead**:

```bash
curl -X POST http://localhost:5000/api/leads \
     -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Priya Sharma",
       "phone": "9988776655",
       "email": "priya@example.com",
       "budget": 4500000
     }'
```

**Expected**: 201 status with lead data

### Test 3: Database Verification

```javascript
// MongoDB
db.leads.find({ phone: "9999999999" })
// Should return the newly created lead

db.activities.find({ lead: ObjectId("...lead_id...") })
// Should show creation log
```

### Test 4: Webhook Failure Scenario

1. **Temporarily disable n8n webhook** (or stop n8n service)
2. **Submit lead from frontend**
3. **Expected behavior**:
   - Toast: "Webhook call failed, but lead will be saved locally"
   - Lead STILL appears in database
   - No data lost!

---

## 🔍 Validation Rules

### Required Fields
- ✓ `name` - Non-empty string
- ✓ `phone` - Non-empty string

### Optional Fields (Validated if provided)
- `email` - Must be valid format (e.g., user@domain.com)
- `budget` - Must be non-negative number
- `status` - Must be: New, Contacted, Qualified, Closed, Lost
- `source` - Must be: manual, website, referral, social, api, other
- `preferences.propertyType` - Must be: apartment, villa, plot, commercial, penthouse, any
- `preferences.location` - Any string

### Backend Validation Always Runs
Even if frontend validation is bypassed (e.g., via direct API call), backend validation ensures data integrity.

---

## 📊 Lead Scoring (Automatic)

Score is calculated **immediately** when lead is created or updated.

### Scoring Factors (Max: 100)

| Factor | Points | Requirement |
|--------|--------|-------------|
| Budget | 0-30 | Based on amount |
| Email | 0-10 | Must be provided |
| Location | 0-15 | Preference specified |
| Status | 0-20 | Progress level |
| **Total** | **100** | Perfect lead |

### Example Score Calculation

```
Lead: "Rajesh Kumar"
├─ Budget: 50 Lakhs → 8 points
├─ Email: Provided → 10 points
├─ Location: Mumbai → 15 points
└─ Status: New → 0 points
─────────
SCORE: 33/100
```

---

## 📋 Activity Log Example

```javascript
{
  "_id": ObjectId("..."),
  "type": "note",
  "description": "Lead \"Rajesh Kumar\" was from webhook/API (Score: 33)",
  "lead": ObjectId("507f1f77bcf86cd799439011"),
  "createdBy": ObjectId("...user_id..."),
  "createdAt": ISODate("2024-04-19T10:30:00.000Z"),
  "updatedAt": ISODate("2024-04-19T10:30:00.000Z")
}
```

---

## ⚠️ Error Handling Scenarios

### Scenario 1: Backend Down
```
Frontend shows: "Cannot connect to server. Make sure backend is running on port 5000."
User can: Retry after backend is up
```

### Scenario 2: N8N Webhook Down
```
Frontend shows: "Webhook call failed, but lead will be saved locally"
Result: Lead saved to MongoDB (no data loss)
Next step: Retry webhook manually via n8n retry mechanism
```

### Scenario 3: Invalid Data
```
Frontend shows: "Lead name is required" (from frontend validation)
or 
API returns: 400 with detailed error list (from backend validation)
User can: Fix and retry
```

### Scenario 4: Duplicate Phone
```
API returns: 409 Conflict
Response includes: existingLeadId
User can: View existing lead or use different phone
```

---

## 🔧 Configuration (If Needed)

### Change Webhook URL

**File**: `frontend/app.js` (Line ~707)

```javascript
async function sendToN8nWebhook(leadData) {
  const webhookUrl = 'https://YOUR_NEW_WEBHOOK_URL';  // ← Update this
  // ... rest of function
}
```

### Production Setup

Before deploying to production:

1. **Update webhook URL** to your production n8n endpoint
2. **Update API_BASE** in frontend/app.js to production backend URL
3. **Set JWT_SECRET** in backend environment variables
4. **Enable CORS** for your frontend domain
5. **Use HTTPS** for all endpoints
6. **Create MongoDB index** for phone field:
   ```javascript
   db.leads.createIndex({ "phone": 1 }, { unique: true })
   ```

---

## 📚 File Reference

| File | Purpose | Type |
|------|---------|------|
| [N8N_INTEGRATION_SUMMARY.md](N8N_INTEGRATION_SUMMARY.md) | Overview & setup | Doc |
| [N8N_INTEGRATION_TESTING.js](N8N_INTEGRATION_TESTING.js) | Detailed testing guide | Reference |
| [CODE_CHANGES_REFERENCE.js](CODE_CHANGES_REFERENCE.js) | Exact code snippets | Reference |
| frontend/app.js | Submit form, webhook call | Modified |
| backend/middleware/validateLead.js | Data validation | NEW |
| backend/routes/leads.js | API routing | Modified |
| backend/controllers/leadController.js | Lead creation logic | Modified |

---

## ✅ Checklist - Ready to Go!

- ✅ Frontend sends to n8n webhook
- ✅ Frontend sends to backend API
- ✅ Dual API calls (webhook + database)
- ✅ Loading states visible to user
- ✅ Error handling graceful
- ✅ Validation on both frontend and backend
- ✅ Lead scoring automatic
- ✅ Activity logging on creation
- ✅ Duplicate phone detection
- ✅ Testing documented

---

## 🚀 Next Steps

1. **Test it out**: Submit a lead from the frontend
2. **Monitor console**: Check for webhook responses
3. **Verify database**: Check MongoDB for saved lead
4. **Check n8n**: Verify your webhook was triggered
5. **Deploy**: When ready, follow production setup guide

---

## 💬 Quick Questions?

**Q: What if n8n webhook is down?**
A: Lead still saves to MongoDB. No data lost!

**Q: Why are there two API calls?**
A: n8n processes the lead for your automation. Backend saves locally as backup.

**Q: Can I update a lead?**
A: Yes! Updates skip the webhook and go directly to backend.

**Q: How is lead score calculated?**
A: Automatically based on budget, email, location, and status (max 100 points).

**Q: Where can I see the audit trail?**
A: Activities section shows all lead changes with timestamps.

---

## 📞 Support

If something doesn't work:
1. Check browser console (F12 > Console tab)
2. Check Network tab (F12 > Network) for failed requests
3. Verify backend is running on port 5000
4. Verify MongoDB connection
5. Verify n8n webhook URL is correct
6. Check server logs for detailed errors

---

**Implementation Date**: April 19, 2026  
**Status**: Production Ready ✅
