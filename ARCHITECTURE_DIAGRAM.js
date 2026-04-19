/**
 * ═══════════════════════════════════════════════════════════════════════════
 * N8N WEBHOOK INTEGRATION - ARCHITECTURE DIAGRAM
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**

COMPLETE DATA FLOW - Visual Architecture:

┌─────────────────────────────────────────────────────────────────────────┐
│                         USER BROWSER                                    │
│                                                                         │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Lead Form (leads.html)                                        │    │
│  │  • Name input                                                  │    │
│  │  • Phone input                                                 │    │
│  │  • Email input                                                 │    │
│  │  • Budget input                                                │    │
│  │  • Properties, Preferences, etc.                              │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                              │                                          │
│                    User clicks "Save Lead"                              │
│                              ▼                                          │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │  Frontend Validation (app.js)                                  │    │
│  │  • isValidEmail(email)                                         │    │
│  │  • Check name not empty                                        │    │
│  │  • Check phone not empty                                       │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                              │                                          │
│             ┌────────────────┴────────────────┐                        │
│             ▼                                 ▼                        │
│    ┌──────────────────┐           ┌──────────────────┐                │
│    │ Split into TWO   │           │ Update Lead?     │                │
│    │ Parallel Calls   │           │                  │                │
│    └──────────────────┘           └────────┬─────────┘                │
│             │                              │                          │
│       ┌─────┴─────┐                   YES │                          │
│       │           │                       │                          │
│       ▼           ▼                       ▼                          │
│    ┌──┐        ┌──┐              Skip webhook, send to              │
│    │1 │        │2 │              backend PUT /api/leads/:id         │
│    └──┘        └──┘                                                  │
│   N8N            API             NO (New Lead)                        │
│ Webhook         Backend           │ Both calls:                       │
│ Call 1:         Call 2:           │ 1. Webhook                       │
│ POST to          POST to          │ 2. Backend                       │
│ webhook          /api/leads       └─────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘
       │                  │
       │                  │
       │ (Async, no wait) │ (Parallel)
       ▼                  ▼
┌────────────┐      ┌──────────────────────────────────────────────┐
│  N8N SIDE  │      │        BACKEND SERVER (Node.js Express)      │
│            │      │                                              │
│ Webhook    │      │ POST /api/leads                              │
│ receives   │      │ │                                            │
│ lead data  │      │ ├─ Authentication Middleware                 │
│ │          │      │ │  (verify token)                           │
│ │ Triggers │      │ │                                            │
│ │ event:   │      │ ├─ Validation Middleware                     │
│ │ "new"    │      │ │  (validateLead.js)                        │
│ │          │      │ │  - name required                          │
│ ▼          │      │ │  - phone required                         │
│ N8N        │      │ │  - email format                           │
│ Workflow   │      │ │  - budget number                          │
│ runs       │      │ │                                            │
│ (your      │      │ ├─ Controller: createLead()                  │
│  custom    │      │ │  - Duplicate phone check                  │
│  process)  │      │ │  - Create Lead doc                        │
│            │      │ │  - Calculate AI score                     │
│ Result:    │      │ │  - Save to MongoDB                        │
│ • Email    │      │ │  - Create Activity log                    │
│ • SMS      │      │ │  - Return 201 + lead                      │
│ • Store    │      │ ▼                                            │
│ • Notify   │      └──────────────────────────────────────────────┘
│            │              │
└────────────┘              ▼
                    ┌──────────────────────┐
                    │   MongoDB Database   │
                    │                      │
                    │ Collections:         │
                    │ • leads              │
                    │ • activities         │
                    │ • properties         │
                    │ • clients            │
                    │ • deals              │
                    │ • users              │
                    │                      │
                    │ New Entry:           │
                    │ {                    │
                    │  _id: ObjectId(...), │
                    │  name: "...",        │
                    │  phone: "...",       │
                    │  email: "...",       │
                    │  score: 33,          │
                    │  source: "api",      │
                    │  createdAt: ISODate()│
                    │ }                    │
                    └──────────────────────┘
                              │
                              ▼
                    Update Dashboard Table
                    (Frontend list view)


═════════════════════════════════════════════════════════════════════════════

REQUEST & RESPONSE TIMELINE:

T+0ms   ┌─────────────────────────────────────────┐
        │ User clicks "Save Lead"                 │
        └─────────────────────────────────────────┘
             │
T+10ms      │ Frontend Validation Runs
             │ (email, name, phone checks)
             │
T+20ms      ├─ Path A: Send to N8N Webhook
             │  POST https://agnayi2026.app.n8n.cloud/webhook-test/new-lead
             │  {"name":"...", "phone":"...", "timestamp":"..."}
             │
T+25ms      ├─ Path B: Send to Backend API
             │  POST http://localhost:5000/api/leads
             │  [WITH Auth Header]
             │
T+50ms      │
             ├─ N8N Receives & Processes
             │  n8n runs workflow
             │  (duration varies)
             │
T+150ms     │
             └─ Backend Responds
                  Status: 201 Created
                  {"success": true, "data": {...lead...}}
                              │
T+160ms                       └─ Frontend:
                                 ✓ Close modal
                                 ✓ Toast: "Success!"
                                 ✓ Refresh table
                                 ✓ Save complete!

═════════════════════════════════════════════════════════════════════════════

ERROR HANDLING FLOW:

CASE 1: N8N Webhook Fails
────────────────────────────

send → N8N (WebHook Down)
      ↓
      ✗ Network Error / Timeout
      │
      ├─ Frontend catches error
      │
      ├─ Toast: "Webhook call failed, but lead will be saved locally"
      │
      └─ CONTINUE with Backend POST anyway!
             │
             ├─ Backend processes normally
             │
             ├─ Lead saved to MongoDB
             │
             ├─ Toast: "Lead created and synced successfully!"
             │
             └─ ✓ NO DATA LOSS


CASE 2: Backend API Fails
─────────────────────────

POST /api/leads
      ↓
✗ Connection Refused / Timeout
      │
      ├─ Frontend catches error
      │
      ├─ Toast: "Cannot connect to server. Make sure backend is running..."
      │
      └─ Button state restored
             │
             └─ User can RETRY


CASE 3: Validation Fails
────────────────────────

POST /api/leads
      ↓
Validation Middleware
      │
      ├─ name required? ✗ NO
      ├─ phone required? ✗ NO
      │
      └─ Response: 400 Bad Request
             {"errors": ["name required", "phone required"]}
             │
             ├─ Frontend reads error
             │
             ├─ Toast: "Lead name is required"
             │
             └─ User fills form & retries


CASE 4: Duplicate Phone
──────────────────────

POST /api/leads {"phone": "9876543210"}
      ↓
Duplicate Check in MongoDB
      │
      ├─ findOne({ phone: "9876543210" })
      │
      ├─ Found existing lead!
      │
      └─ Response: 409 Conflict
             {
               "message": "A lead with this phone number already exists",
               "existingLeadId": "..."
             }
             │
             ├─ Frontend reads error
             │
             ├─ Toast: "A lead with this phone already exists"
             │
             └─ User can view existing or use different phone

═════════════════════════════════════════════════════════════════════════════

DATA TRANSFORMATION:

Form Input                 Validation            DB Storage
┌────────────────┐         ┌────────────────┐    ┌──────────────────┐
│ name: "Rajesh" │ ──┬──→  │ Trim whitespace│ ─→ │ name: "Rajesh"   │
│ phone: "98765" │   │     │ Validate length│    │ phone: "98765"   │
│ email: "foo@"  │   │     │ Validate format│    │ email: "foo@..." │
│ budget: "50L"  │   │     │ Parse number   │    │ budget: 5000000  │
│ ...            │   │     │ Lowercase      │    │ ...              │
└────────────────┘   │     └────────────────┘    │ score: 33        │
                     │                            │ source: "api"    │
                     └─────────────────────────── │ createdAt: ...   │
                                                 └──────────────────┘

═════════════════════════════════════════════════════════════════════════════

MIDDLEWARE CHAIN (Backend):

┌──────────────────────────────────────────────────────┐
│ Incoming Request: POST /api/leads                    │
│ Body: {name: "...", phone: "..."}                    │
├──────────────────────────────────────────────────────┤
│ 1. AUTHENTICATION Middleware                         │
│    • Extract Bearer token                            │
│    • Verify JWT signature                            │
│    • Load user from DB                               │
│    → req.user = {id, name, role}                     │
├──────────────────────────────────────────────────────┤
│ 2. VALIDATION Middleware (validateLead)              │
│    • Check required fields                           │
│    • Validate data types                             │
│    • Sanitize input                                  │
│    → req.body = {sanitized data}                     │
├──────────────────────────────────────────────────────┤
│ 3. CONTROLLER Function (createLead)                  │
│    • Duplicate check                                 │
│    • Create Lead document                            │
│    • Calculate score                                 │
│    • Save to MongoDB                                 │
│    • Log activity                                    │
│    → res.status(201).json({...})                     │
├──────────────────────────────────────────────────────┤
│ Response sent to frontend ✓                          │
└──────────────────────────────────────────────────────┘

═════════════════════════════════════════════════════════════════════════════

SCORE CALCULATION LOGIC:

const lead = new Lead({
  name: "Rajesh",
  email: "rajesh@example.com",
  budget: 5000000,
  preferences: { location: "Mumbai" },
  status: "New"
});

lead.calculateScore();
//
// Score Breakdown:
// • Budget: 50 Lakhs = 8 points
// • Email: Provided = 10 points
// • Location: "Mumbai" specified = 15 points
// • Status: "New" = 0 points
// ──────────────────────────────
// TOTAL: 33 points
//

console.log(lead.score);  // 33

═════════════════════════════════════════════════════════════════════════════

ACTIVITY LOGGING:

Every lead creation creates an Activity record:

Activity.create({
  type: "note",
  description: 'Lead "Rajesh" was from webhook/API (Score: 33)',
  lead: ObjectId("507f1f77bcf86cd799439011"),
  createdBy: ObjectId("...current_user..."),
  createdAt: ISODate("2024-04-19T10:30:00Z")
});

This creates an audit trail for compliance & debugging!

═════════════════════════════════════════════════════════════════════════════

 */

module.exports = {
  architecture: "Complete N8N webhook integration with fallback to MongoDB"
};
