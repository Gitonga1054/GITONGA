# Organization-Based Voting System - Implementation Summary

## Overview
The voting system has been completely redesigned to support organizations registering and advertising voting positions, with voters searching for organizations and voting on their specific positions.

## New Features Implemented

### 1. **User Type Registration Flow**
- **File**: `login/register.html` & `assets/js/register-page.js`
- Users now choose between **Voter** or **Organization** during registration
- **Organizations** provide:
  - Organization name
  - Description/Mission
  - Initial voting positions (name + description for each position)
- **Voters** register as before
- Form dynamically shows/hides fields based on userType selection

### 2. **Voter Organization Selection & Voting**
- **File**: `homepage/voting-selection.html`
- Voters can:
  - Search for organizations by name
  - View all available organizations
  - Click "View Positions" to see voting positions
  - Select a specific position to vote on
  - Proceed to voting interface

### 3. **Position-Based Voting Interface**
- **File**: `pages/voting.html`
- Displays:
  - Organization name
  - Position being voted on
  - Voter name (for verification)
- Voters enter:
  - Candidate name (person they're voting for)
  - Optional comments
  - Confirm their vote
- Submits vote via `/api/position-votes` endpoint

### 4. **Organization Dashboard**
- **File**: `homepage/org-dashboard.html`
- Organizations can:
  - View their organization information
  - See position count
  - See total votes received
  - **Manage Positions Tab**: View all positions with vote counts and actions
  - **Add Position Tab**: Create new voting positions
  - **Analytics Tab**: View voting statistics
- Position management includes:
  - View results
  - Edit position
  - Close position (stop voting)
  - Delete position

### 5. **Homepage Updates**
- **File**: `homepage/main.html` & `assets/js/main-page.js`
- Dynamic action cards based on user type:
  - **Voter View**: Browse organizations, view voting history
  - **Organization View**: Organization dashboard, manage positions

## Database Models (Backend - server.js)

### Updated User Schema
```javascript
userSchema: {
  fullname: String,
  email: String,
  password: String,
  role: String,
  userType: {voter|organization},  // NEW
  organizationId: ObjectId,         // NEW (for voter's org association)
  profilePicture: String,
  createdAt: Date
}
```

### New Organization Schema
```javascript
organizationSchema: {
  name: String,
  description: String,
  userId: ObjectId,          // Owner/admin of org
  createdAt: Date,
  updatedAt: Date
}
```

### New Position Schema
```javascript
positionSchema: {
  name: String,
  description: String,
  organizationId: ObjectId,  // Which org this position belongs to
  status: {open|closed|draft},
  createdAt: Date,
  updatedAt: Date
}
```

### New PositionVote Schema
```javascript
positionVoteSchema: {
  positionId: ObjectId,
  organizationId: ObjectId,
  voterId: ObjectId,
  candidateName: String,
  comments: String,
  timestamp: Date
}
```

## API Endpoints (Backend)

### Authentication
- `POST /api/auth/register` - Register with userType parameter
  ```json
  {
    "fullname": "string",
    "email": "string",
    "password": "string",
    "userType": "voter|organization",
    "role": "string"
  }
  ```

### Organizations
- `GET /api/organizations` - List all organizations (with optional search)
- `GET /api/organizations/:id` - Get specific organization
- `POST /api/organizations` - Create new organization (requires auth)

### Positions
- `POST /api/positions` - Create new position for org (requires auth)
- `GET /api/positions?organizationId=X` - Get positions for specific org
- `GET /api/positions/:id` - Get specific position details
- `PUT /api/positions/:id` - Update position (requires auth)
- `DELETE /api/positions/:id` - Delete position (requires auth)

### Position Votes
- `POST /api/position-votes` - Cast vote on position (requires auth)
  ```json
  {
    "positionId": "string",
    "organizationId": "string",
    "candidateName": "string",
    "comments": "string (optional)"
  }
  ```
- `GET /api/position-votes?positionId=X` - Get votes for position

## File Structure

```
GITONGA/
├── homepage/
│   ├── main.html                 # Updated with actions section
│   ├── voting-selection.html     # NEW - Voter org/position selection
│   ├── org-dashboard.html        # NEW - Organization management
│   └── admin.html
├── pages/
│   ├── voting.html               # NEW - Position-based voting
│   └── ...existing files
├── login/
│   ├── register.html             # Updated with voter/org choice
│   └── ...existing files
├── assets/js/
│   ├── register-page.js          # Updated with org support functions
│   ├── main-page.js              # Updated with loadActionsSection()
│   ├── main.js                   # API wrapper
│   └── ...other files
└── user/
    └── user.profile.html         # Existing profile page
```

## Key Functions

### register-page.js
- `updateFormFields()` - Toggle org/voter form fields
- `addPositionField()` - Add dynamic position inputs
- `removePositionField()` - Remove position inputs
- `getPositions()` - Collect position data from form
- `handleRegister()` - Submit registration with userType
- `handleOrganizationSetup()` - Post-registration organization setup

### main-page.js
- `loadActionsSection()` - Display voter/org specific action cards
- `toggleSidebar()` - Sidebar menu toggle

### voting-selection.html
- `searchOrganizations()` - Search and display organizations
- `loadPositions()` - Fetch positions for selected org
- `selectPosition()` - Select position for voting
- `proceedToVote()` - Navigate to voting page

### voting.html
- `submitVote()` - Cast vote on position
- `updateConfirmation()` - Update vote confirmation display

### org-dashboard.html
- `loadOrgData()` - Load organization information
- `loadPositions()` - Fetch all positions for org
- `submitAddPosition()` - Create new position
- `switchTab()` - Tab navigation
- `viewPositionDetails()`, `editPosition()`, `closePosition()`, `deletePosition()` - Position management

## User Flows

### Organization Registration Flow
1. User clicks register
2. Selects "Organization" radio button
3. Form shows description field + positions group
4. User enters org name, description, and at least 1 position
5. Submits registration
6. Organization account created
7. Positions created for organization
8. Redirects to login

### Organization Dashboard Flow
1. Organization user logs in
2. Dashboard shows org info and position stats
3. Can view all positions with vote counts
4. Can add new positions
5. Can close/delete positions
6. Can view analytics

### Voter Voting Flow
1. Voter user logs in
2. Homepage shows "Browse Organizations" action card
3. Clicks to voting-selection page
4. Searches for organization by name
5. Views available positions for organization
6. Selects a position
7. Fills candidate name and optional comments
8. Confirms and submits vote
9. Vote recorded in PositionVote collection
10. Returns to homepage

## Backend Requirements

Ensure your `server.js` has these endpoints implemented:

### Essential Endpoints Status
- ✅ User registration with userType
- ✅ Organization schema and model
- ✅ Position schema and model
- ✅ PositionVote schema and model
- ✅ GET /api/organizations (search)
- ✅ GET /api/positions?organizationId=X
- ✅ POST /api/positions (create)
- ✅ POST /api/position-votes (vote)
- ✅ GET /api/position-votes?positionId=X
- ✅ DELETE /api/positions/:id

### Middleware Requirements
- JWT authentication on protected routes
- Request body validation
- Error handling for duplicate organizations
- Vote uniqueness validation (one vote per voter per position)

## Testing Checklist

- [ ] User can register as voter
- [ ] User can register as organization with positions
- [ ] Voter can search organizations
- [ ] Voter can view organization positions
- [ ] Voter can vote on position
- [ ] Organization can view dashboard
- [ ] Organization can add new position
- [ ] Organization can view vote counts
- [ ] Positions appear in search results
- [ ] Vote counts update in real-time
- [ ] Organizations cannot vote on their own positions

## Next Steps

1. **Backend Validation**: Ensure all API endpoints are working correctly
2. **Vote Uniqueness**: Implement check to prevent same voter voting multiple times on same position
3. **Position Closing**: Implement endpoint to close positions (stop voting)
4. **Analytics**: Expand analytics dashboard with charts and detailed statistics
5. **Organization Management**: Add ability for organizations to edit their profile
6. **Voting History**: Show voters their complete voting history across positions
7. **Position Results**: Display real-time results for each position
8. **Notifications**: Add email notifications when positions are available

## Environment Variables (in .env)

Ensure these are set:
```
MONGODB_URI=mongodb+srv://kelvinmurimi815_db_user:NXJ1k7nZx3P4Xhmf@cluster0.whhegi8.mongodb.net/voting_system?retryWrites=true&w=majority
JWT_SECRET=e58807d3c26d3fe8598250f43cb5ea2804902f8e55ab4954d5849395ebe3917
PORT=3000
```

## Running the System

1. Start backend:
   ```bash
   node server.js
   ```

2. Open browser to http://localhost:3000 or file:// protocol
3. Register as voter or organization
4. Follow flows above

---

**Last Updated**: Current session
**Status**: Implementation Complete - Ready for testing
