/**
 * ═══════════════════════════════════════════════════════════════════════════
 * N8N WEBHOOK INTEGRATION – COMPLETE TESTING GUIDE
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * This guide covers:
 * 1. What happens when a lead is submitted
 * 2. Frontend code flow
 * 3. Backend verification
 * 4. Testing with Postman / cURL
 * 5. Debugging tips
 * ═══════════════════════════════════════════════════════════════════════════
 */

/* ══════════════════════════════════════════════════════════════════════════
   1. FLOW DIAGRAM: How Your Leads Move
   ══════════════════════════════════════════════════════════════════════════

   USER SUBMITS FORM
           ↓
   ┌─────────────────────────────────────────┐
   │ Frontend Validation                     │
   │ - Name required                         │
   │ - Phone required                        │
   │ - Email format (if provided)            │
   └─────────────────────────────────────────┘
           ↓
   ┌─────────────────────────────────────────┐
   │ Dual API Calls (Parallel)               │
   │ 1. POST to n8n webhook                  │
   │ 2. POST to /api/leads (backend)         │
   └─────────────────────────────────────────┘
           ↓                          ↓
   n8n Processes Lead    MongoDB Stores Lead
           ↓                          ↓
   Trigg​gers Automation   Activity Logged
           ↓                          ↓
   (Your n8n flow)        Lead Scoring (AI)
           ↓                          ↓
   Stored in n8n       Available in Dashboard

 */

/* ══════════════════════════════════════════════════════════════════════════
   2. FRONTEND CODE FLOW
   ══════════════════════════════════════════════════════════════════════════
*/

// FILE: /frontend/app.js
// FUNCTION: submitLeadForm (Lines 645+)

const FRONTEND_FLOW = `
1. User fills lead form and clicks "Save Lead"
2. submitLeadForm() is triggered
3. Validation runs:
   - ✓ Name is not empty
   - ✓ Phone is not empty
   - ✓ Email format is valid (if provided)
4. Loading state shows: "Saving…" → "Sending to webhook…" → "Saving to database…"
5. For NEW leads:
   - Call sendToN8nWebhook(payload)
   - If webhook succeeds: "Webhook call sent" (info notification)
   - If webhook fails: "Webhook call failed, but lead will be saved locally" (warning)
   - ALWAYS proceed to save in backend regardless of webhook status
   - Call api('/leads', POST, payload)
   - If successful: "Lead created and synced successfully!" (success)
6. Modal closes and leads list refreshes
7. Button returns to normal state

For UPDATING leads:
   - Webhook is skipped (updates don't need external sync)
   - Only backend API is called
`;

/* ══════════════════════════════════════════════════════════════════════════
   3. BACKEND VERIFICATION
   ══════════════════════════════════════════════════════════════════════════
*/

const BACKEND_VERIFICATION = `
Pipeline:
┌─────────────────────────────────────────────────────────────┐
│ POST /api/leads                                             │
│ (Authentication Middleware: protect)                        │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│ Validation Middleware: validateLead                         │
│ Checks:                                                     │
│  • name: required, type string, not empty                   │
│  • phone: required, type string, not empty                  │
│  • email: valid format (if provided)                        │
│  • budget: non-negative number (if provided)                │
│  • status: must be in enum ['New', 'Contacted', ...]        │
│  • source: must be in enum ['manual', 'website', ...]       │
│  • preferences.*: validates type, location, sizes           │
│                                                             │
│ If validation fails: 400 Bad Request with error details     │
│ If validation passes: Data sanitized and normalized         │
└─────────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────────┐
│ Controller: leadController.createLead()                     │
│ 1. Duplicate phone check (409 Conflict if exists)            │
│ 2. Create Lead document                                     │
│ 3. Calculate AI Score (auto)                                │
│ 4. Set source to 'api' if not provided (webhook default)    │
│ 5. Save to MongoDB                                          │
│ 6. Log Activity (type: 'note')                              │
│ 7. Return 201 Created + lead data                           │
└─────────────────────────────────────────────────────────────┘

Error Responses:
• 400: Validation failed (detailed error list)
• 409: Duplicate phone number already exists
• 401: Not authenticated (missing/invalid token)
• 500: Server error
`;

/* ══════════════════════════════════════════════════════════════════════════
   4. TESTING WITH POSTMAN
   ══════════════════════════════════════════════════════════════════════════
*/

const POSTMAN_TEST = `
STEP 1: Get Authentication Token
─────────────────────────────────
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "agent1@crm.com",
  "password": "agent123"
}

RESPONSE (save token):
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "...", "name": "Agent 1", "role": "agent" }
}

───────────────────────────────────────────────────────────────

STEP 2: Create Lead via Backend API
────────────────────────────────────
POST http://localhost:5000/api/leads
Authorization: Bearer <TOKEN_FROM_STEP_1>
Content-Type: application/json

{
  "name": "Rajesh Kumar",
  "phone": "9876543210",
  "email": "rajesh@example.com",
  "budget": 5000000,
  "status": "New",
  "source": "api",
  "preferences": {
    "propertyType": "apartment",
    "location": "Mumbai"
  },
  "notes": "High priority lead from n8n webhook"
}

EXPECTED RESPONSE (201 Created):
{
  "success": true,
  "message": "Lead created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Rajesh Kumar",
    "phone": "9876543210",
    "email": "rajesh@example.com",
    "budget": 5000000,
    "status": "New",
    "source": "api",
    "score": 42,
    "createdAt": "2024-04-19T10:30:00.000Z",
    "updatedAt": "2024-04-19T10:30:00.000Z"
  }
}

───────────────────────────────────────────────────────────────

STEP 3: Test Validation Errors
───────────────────────────────
POST http://localhost:5000/api/leads
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "email": "invalid-email"  // Missing name and phone
}

EXPECTED RESPONSE (400 Bad Request):
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Lead name is required and must be a non-empty string",
    "Phone number is required and must be a non-empty string",
    "Invalid email format"
  ]
}

───────────────────────────────────────────────────────────────

STEP 4: Test Duplicate Phone Error
───────────────────────────────────
POST http://localhost:5000/api/leads
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "name": "Another Person",
  "phone": "9876543210",  // Same as previous lead
  "email": "another@example.com"
}

EXPECTED RESPONSE (409 Conflict):
{
  "success": false,
  "message": "A lead with this phone number already exists",
  "existingLeadId": "507f1f77bcf86cd799439011"
}

───────────────────────────────────────────────────────────────

STEP 5: Test Frontend n8n Webhook
──────────────────────────────────
Navigate to: http://localhost:80/leads.html
1. Click "Add Lead" button
2. Fill form:
   - Name: "Test Lead"
   - Phone: "9999999999"
   - Email: "test@test.com"
   - Budget: 7500000
   - Status: "New"
   - Source: "api" (will be set by webhook)
   - Property Preference: "villa"
   - Preferred Location: "Bangalore"
3. Click "Save Lead"
4. Watch browser console (F12 > Console tab)
5. Look for logs:
   - "n8n webhook response: { ... }"
   - Or "n8n webhook call failed: ..."

BROWSER CONSOLE CHECKS:
─ Check Network tab (F12 > Network)
  • POST https://agnayi2026.app.n8n.cloud/webhook-test/new-lead
    Status should be 200 or 204
  • POST http://localhost:5000/api/leads
    Status should be 201

─ Check Toast Notifications (bottom right)
  • "Webhook call sent" or "Webhook call failed, but..."
  • "Lead created and synced successfully!"
`;

/* ══════════════════════════════════════════════════════════════════════════
   5. TESTING WITH CURL
   ══════════════════════════════════════════════════════════════════════════
*/

const CURL_EXAMPLES = `
# Get Token
curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"agent1@crm.com","password":"agent123"}'

# Create Lead (replace TOKEN with actual token)
curl -X POST http://localhost:5000/api/leads \
     -H "Authorization: Bearer TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Priya Sharma",
       "phone": "9988776655",
       "email": "priya@email.com",
       "budget": 4500000,
       "status": "New",
       "source": "api",
       "preferences": {
         "propertyType": "villa",
         "location": "Pune"
       }
     }'

# Test n8n Webhook Directly (optional)
curl -X POST https://agnayi2026.app.n8n.cloud/webhook-test/new-lead \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Webhook Test",
       "phone": "1111111111",
       "email": "webhook@test.com",
       "budget": 2000000,
       "timestamp": "2024-04-19T10:30:00Z"
     }'
`;

/* ══════════════════════════════════════════════════════════════════════════
   6. DETAILED ERROR HANDLING GUIDE
   ══════════════════════════════════════════════════════════════════════════
*/

const ERROR_HANDLING = `
SCENARIO 1: Network Connection Down
───────────────────────────────────
When: User tries to submit but backend is not running

Frontend Behavior:
✗ Toast: "Cannot connect to server. Make sure backend is running on port 5000."
✓ Button returns to normal state
→ User can retry

───────────────────────────────────────────────────────────────

SCENARIO 2: n8n Webhook Fails
───────────────────────────────
When: n8n server is down or webhook URL is invalid

Frontend Behavior:
✓ Toast: "Webhook call failed, but lead will be saved locally"
✓ Lead STILL gets saved to MongoDB via backend API
✓ Toast: "Lead created and synced successfully!"
→ No data loss! Backend acts as fallback

───────────────────────────────────────────────────────────────

SCENARIO 3: Duplicate Phone Number
────────────────────────────────────
When: User tries to add lead with existing phone

Frontend Behavior:
✗ Toast: "A lead with this phone number already exists"
✓ Button returns to normal state
Card: 409 Conflict response with existingLeadId
→ User can see existing lead if needed

───────────────────────────────────────────────────────────────

SCENARIO 4: Invalid Email Format
──────────────────────────────────
When: User enters invalid email (e.g., "not an email")

Frontend Validation:
✗ Toast: "Invalid email format"
Backend Validation (if frontend bypassed):
✗ 400 Response: "errors": ["Invalid email format"]
→ Better UX with frontend validation

───────────────────────────────────────────────────────────────

SCENARIO 5: Missing Required Fields
──────────────────────────────────────
When: User submits form with empty name or phone

Frontend Validation:
✗ Toast: "Lead name is required" or "Phone number is required"
Backend Validation (if frontend bypassed):
✗ 400 Response with all validation errors listed
→ Comprehensive error reporting

───────────────────────────────────────────────────────────────

SCENARIO 6: Token Expired
──────────────────────────
When: User's session has expired

Backend Response:
✗ 401 Unauthorized
Frontend Behavior:
✓ Automatic redirect to login.html
✓ Auth context is cleared
→ User must re-login

───────────────────────────────────────────────────────────────

SCENARIO 7: Budget Not a Number
───────────────────────────────
When: User enters non-numeric value in budget field

Frontend: Form input type="number" prevents this
Backend Validation (if bypassed):
✗ 400 Response: "Budget must be a non-negative number"
→ Dual-layer validation (frontend + backend)
`;

/* ══════════════════════════════════════════════════════════════════════════
   7. LEAD SCORING CALCULATION (Automatic)
   ══════════════════════════════════════════════════════════════════════════
*/

const LEAD_SCORING = `
Score is calculated automatically after lead creation/update.
Maximum Score: 100

Scoring Breakdown:
├─ Budget (0-30 points)
│  ├─ ≥ 10 Crores (100M+): 30 points
│  ├─ 5-10 Crores (50-100M): 22 points
│  ├─ 20-50 Lakhs (2-5M): 15 points
│  ├─ 5-20 Lakhs (0.5-2M): 8 points
│  └─ < 5 Lakhs: 0 points
│
├─ Contact Completeness (0-10 points)
│  └─ Email provided: 10 points
│
├─ Location Preference (0-15 points)
│  └─ Location specified: 15 points
│
└─ Status Progress (0-20 points)
   ├─ "New": 0 points
   ├─ "Contacted": 8 points
   ├─ "Qualified": 20 points
   ├─ "Closed": 20 points
   └─ "Lost": 0 points

EXAMPLE:
Lead: "Rajesh Kumar"
├─ Budget: 50 Lakhs → 8 points
├─ Email: rajesh@example.com → 10 points
├─ Location: Mumbai → 15 points
└─ Status: New → 0 points
TOTAL SCORE: 33 points

The score recalculates every time a lead is updated!
`;

/* ══════════════════════════════════════════════════════════════════════════
   8. ACTIVITY LOGGING
   ══════════════════════════════════════════════════════════════════════════
*/

const ACTIVITY_LOGGING = `
Every lead creation/update is logged in the Activity collection.

CREATION LOG:
{
  "_id": ObjectId("..."),
  "type": "note",
  "description": "Lead \\"Rajesh Kumar\\" was from webhook/API (Score: 33)",
  "lead": ObjectId("..."),
  "createdBy": ObjectId("..."),  // Current user
  "createdAt": ISODate("2024-04-19T10:30:00.000Z")
}

STATUS CHANGE LOG:
{
  "_id": ObjectId("..."),
  "type": "status_change",
  "description": "Status changed from \\"New\\" → \\"Contacted\\"",
  "lead": ObjectId("..."),
  "createdBy": ObjectId("..."),
  "createdAt": ISODate("2024-04-19T10:35:00.000Z")
}

USAGE:
View all activities for a lead:
GET http://localhost:5000/api/activities?lead=<LEAD_ID>

This creates an audit trail of all lead changes!
`;

/* ══════════════════════════════════════════════════════════════════════════
   9. QUICK REFERENCE: FILES MODIFIED
   ══════════════════════════════════════════════════════════════════════════
*/

const FILES_MODIFIED = `
✓ FRONTEND:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
frontend/app.js
  • Updated: submitLeadForm() function
    - Added n8n webhook call for new leads
    - Improved loading state UI
    - Better error handling with async/await
  • New: sendToN8nWebhook() function
    - Sends lead data to n8n webhook
    - Handles webhook failures gracefully
  • New: isValidEmail() helper function

frontend/leads.html (No changes needed)
  - Form already has all required fields
  - Cancel and Save buttons work as-is

✓ BACKEND:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
backend/middleware/validateLead.js (CREATED)
  • New validation middleware
  • Validates all lead fields
  • Sanitizes and normalizes data
  • Returns detailed errors

backend/routes/leads.js (UPDATED)
  • Added: validateLead middleware to POST and PUT routes

backend/controllers/leadController.js (UPDATED)
  • Updated: createLead() function
    - Duplicate phone check
    - Auto lead scoring
    - Better error handling
    - Detailed activity logging
  • Updated: updateLead() function
    - Duplicate phone check on update
    - Recalculates score
    - Proper error responses

MongoDB Models (No changes needed):
  - Lead.js - Already has all required fields
  - Activity.js - Already configured

═══════════════════════════════════════════════════════════════════════════
`;

/* ══════════════════════════════════════════════════════════════════════════
   10. DEPLOYMENT CHECKLIST
   ══════════════════════════════════════════════════════════════════════════
*/

const DEPLOYMENT_CHECKLIST = `
Before Going to Production:

FRONTEND CHECKS:
☐ [ ] n8n webhook URL is correct (currently set to test endpoint)
      Edit in: frontend/app.js, line ~695, websocketUrl variable
☐ [ ] API_BASE URL matches your production backend URL
      Edit in: frontend/app.js, line 11
☐ [ ] SSL certificate is valid (https required for production)
☐ [ ] Toast notifications display correctly
☐ [ ] Loading states are visible for users

BACKEND CHECKS:
☐ [ ] MongoDB connection string is correct
☐ [ ] JWT_SECRET is set in environment variables
☐ [ ] CORS is properly configured for your frontend domain
☐ [ ] Rate limiting is in place (optional)
☐ [ ] Error logs are being captured

N8N WEBHOOK SETUP:
☐ [ ] Webhook URL is accessible from your frontend
☐ [ ] n8n workflow is active and listening
☐ [ ] n8n workflow can parse the incoming JSON
☐ [ ] n8n workflow returns 200/204 status code
☐ [ ] Test webhook with your data format first

DATABASE CHECKS:
☐ [ ] Backup MongoDB before going live
☐ [ ] Create indexes on 'phone' field for speed:
      db.leads.createIndex({ "phone": 1 }, { unique: true })
☐ [ ] Test duplicate detection with actual data

SECURITY CHECKS:
☐ [ ] Authentication middleware is enabled
☐ [ ] Role-based access control is working
☐ [ ] Sensitive data is not logged to console
☐ [ ] HTTPS is enforced (no HTTP in production)
☐ [ ] API endpoints require valid tokens

MONITORING SETUP:
☐ [ ] Server error logs are captured
☐ [ ] n8n webhook calls are logged/monitored
☐ [ ] Database performance is acceptable
☐ [ ] User feedback system is in place

═══════════════════════════════════════════════════════════════════════════
`;

module.exports = {
  FRONTEND_FLOW,
  BACKEND_VERIFICATION,
  POSTMAN_TEST,
  CURL_EXAMPLES,
  ERROR_HANDLING,
  LEAD_SCORING,
  ACTIVITY_LOGGING,
  FILES_MODIFIED,
  DEPLOYMENT_CHECKLIST
};
