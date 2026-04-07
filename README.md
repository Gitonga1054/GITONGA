# Voting System - Organization-Based Application Workflow

A comprehensive Node.js and Express-based voting system that enables organizations to manage voting positions and qualified candidates through an application-based approval workflow.

## Features

### For Voters
- **Browse Organizations**: Search for participating organizations and their voting positions
- **Apply as Candidate**: Submit applications for positions within organizations
- **Vote for Approved Candidates**: Cast votes exclusively for candidates approved by organizations
- **Voting History**: Track personal voting activity and participation

### For Organizations
- **Position Management**: Create and manage multiple voting positions
- **Application Review**: Review, approve, or reject candidate applications
- **Qualified Candidates**: Display only organization-approved candidates for voting
- **Analytics & Reporting**: View voting statistics and participation metrics

### Core Features
- **User Authentication**: JWT-based authentication with password hashing (bcrypt)
- **Role-Based Access**: Support for voter, organization, and admin roles
- **MongoDB Integration**: Persistent data storage with MongoDB Atlas
- **Session Management**: 24-hour session duration with automatic expiration
- **Audit Logging**: Complete audit trail of system actions
- **CORS Support**: Cross-origin resource sharing for API interactions

## Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB Atlas (Mongoose ODM)
- **Authentication**: JWT (JSON Web Tokens), bcryptjs
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Environment**: Node.js v14+ with npm/yarn

## Project Structure

```
GITONGA/
├── server.js                      # Main server and API endpoints
├── assets/
│   ├── css/
│   │   └── main.css              # Global styles
│   └── js/
│       ├── main.js              # Unified API wrapper and utilities
│       ├── main-page.js         # Homepage functionality
│       ├── login-page.js        # Login page logic
│       ├── register-page.js     # Registration page logic
│       ├── profile-page.js      # User profile management
│       ├── admin-page.js        # Admin panel
│       └── forgot-password-page.js # Password reset
├── homepage/
│   ├── main.html                # Homepage/dashboard
│   ├── admin.html               # Admin panel
│   ├── org-dashboard.html       # Organization management dashboard
│   └── voting-selection.html    # Organization and position selection
├── login/
│   ├── login.page.html          # Login page
│   ├── register.html            # Registration page
│   └── login.page.css           # Login styles
├── pages/
│   ├── voting.html              # Voting interface
│   └── apply.html               # Candidate application form
├── user/
│   └── user.profile.html        # User profile page
├── .env                         # Environment variables (local)
├── .env.example                 # Environment variables template
├── .gitignore                   # Git ignore patterns
├── package.json                 # Node.js dependencies
└── README.md                    # This file
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MongoDB Atlas account (for database)
- Git

### Step 1: Clone the Repository
```bash
git clone https://github.com/yourusername/voting-system.git
cd voting-system
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Environment Configuration
Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

Edit `.env` and add your configuration:
```
PORT=3000
JWT_SECRET=your-secret-key-here
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/voting-system?retryWrites=true&w=majority
```

### Step 4: Start the Server
```bash
npm start
```

The server will start on `http://localhost:3000`

## Usage

### For New Users
1. Navigate to the **Registration** page
2. Choose user type:
   - **Voter**: Participate in voting and apply for positions
   - **Organization**: Create and manage voting positions
3. Complete registration and log in

### For Voters
1. Go to **Browse Organizations** from the homepage
2. Search for organizations
3. View available positions
4. **Apply as Candidate** (optional) - Submit your application statement
5. **Vote** for approved candidate applications
6. View voting history in your profile

### For Organizations
1. Access the **Organization Dashboard** from homepage
2. **Create Positions** - Define voting positions with descriptions
3. **Review Applications** - View and approve/reject candidate applications
4. **Manage Candidates** - See approved candidates for each position
5. **View Analytics** - Track votes and participation rates

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/forgot-password` - Send password reset link
- `POST /api/auth/reset-password` - Complete password reset
- `GET /api/auth/me` - Get current user info
- `PUT /api/auth/change-password` - Change user password

### Organizations
- `GET /api/organizations` - List all active organizations
- `GET /api/organizations/:id` - Get organization details
- `POST /api/organizations` - Create new organization

### Positions
- `POST /api/positions` - Create voting position (org only)
- `GET /api/positions` - List positions by organization
- `GET /api/positions/:id` - Get position details

### Applications
- `GET /api/applications` - List applications (filterable)
- `POST /api/applications` - Submit candidate application
- `PUT /api/applications/:id/status` - Review application (approve/reject)

### Position Votes
- `GET /api/position-votes` - Get votes for a position
- `POST /api/position-votes` - Cast vote for approved candidate

### Stats
- `GET /api/stats` - Get system statistics (voters, organizations, votes, participation)

## Database Schema

### Users
- `_id`: Unique identifier
- `fullname`: User's full name
- `email`: User email (unique, lowercase)
- `passwordHash`: Bcrypt hashed password
- `role`: 'user' or 'admin'
- `userType`: 'voter' or 'organization'
- `organizationId`: Reference to organization (if applicable)
- `createdAt`: Registration timestamp
- `isActive`: Account status

### Organizations
- `_id`: Organization ID
- `organizationName`: Official organization name
- `email`: Organization email
- `description`: Organization details
- `createdAt`: Creation timestamp
- `createdBy`: Admin user ID
- `isActive`: Active status

### Positions
- `_id`: Position ID
- `organizationId`: Organization reference
- `positionName`: Title of position
- `description`: Position responsibilities
- `status`: 'open' or 'closed'
- `createdAt`: Creation timestamp

### Applications
- `_id`: Application ID
- `positionId`: Applied position reference
- `organizationId`: Organization reference
- `applicantId`: Voter ID
- `applicantName`: Applicant name
- `applicantEmail`: Applicant email
- `statement`: Application statement
- `status`: 'pending', 'approved', or 'rejected'
- `appliedAt`: Submission timestamp
- `reviewedAt`: Review timestamp

### Position Votes
- `_id`: Vote ID
- `positionId`: Position voted on
- `applicationId`: Approved application voted for
- `voterId`: Voter ID
- `candidateId`: Candidate ID (approved applicant)
- `candidateName`: Candidate name
- `timestamp`: Vote timestamp

## Security Features

- **Password Hashing**: Bcryptjs for secure password storage
- **JWT Authentication**: Token-based session management
- **CORS Protection**: Cross-origin resource control
- **Environment Variables**: Sensitive data in .env
- **Input Validation**: Server-side validation on all endpoints
- **Audit Logging**: Complete action tracking and logging
- **Role-Based Access Control**: Endpoint-level permission checks

## Session Management

- **Session Duration**: 24 hours
- **Auto-Expiration**: Sessions expire after 24 hours
- **Logout**: Clears session from localStorage
- **Token Refresh**: Tokens validated on each API call

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Future Enhancements

- [ ] Email notifications for application status changes
- [ ] Real-time vote count updates
- [ ] Advanced analytics and reporting dashboard
- [ ] Multi-language support
- [ ] Mobile app version
- [ ] OAuth integration (Google, GitHub)
- [ ] Voting result exports (CSV, PDF)
- [ ] Scheduled voting periods

## Troubleshooting

### MongoDB Connection Issues
- Verify MongoDB URI in `.env`
- Check IP whitelist in MongoDB Atlas
- Ensure network connectivity

### Authentication Errors
- Clear browser localStorage
- Verify JWT_SECRET is set in .env
- Check token expiration (24 hours)

### CORS Errors
- Verify frontend origin in server CORS config
- Check API endpoint paths
- Ensure headers are properly set

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or contributions, please open an issue on the GitHub repository.

---

**Project Version**: 1.0.0  
**Last Updated**: April 2026  
**Maintainer**: Your Name