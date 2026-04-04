# Voting System

A secure, feature-rich web-based voting system with user authentication, voting functionality, and comprehensive admin controls.

## Features

### Security Enhancements
- **User Registration**: Secure registration with password strength validation
- **Password Hashing**: SHA-256 password hashing using CryptoJS
- **Session Management**: Secure session tokens with expiration
- **Rate Limiting**: Login attempt limiting with lockout protection
- **Input Sanitization**: XSS prevention through input validation
- **Audit Logging**: Complete audit trail of all system activities
- **CAPTCHA**: Basic CAPTCHA for registration
- **Two-Factor Authentication**: Optional 2FA support

### User Features
- **Authentication**: Login with email/password and role-based access
- **Voting Interface**: Searchable and filterable candidate list
- **Discussion Forum**: Real-time comment system
- **User Profile**: Detailed profile with voting history
- **Browser Notifications**: Vote confirmation notifications
- **Session Timeout**: Automatic logout on inactivity

### Admin Features
- **Candidate Management**: Add, edit, delete candidates with categories
- **Results Viewing**: Real-time voting results and statistics
- **Data Export**: CSV export of results and audit logs
- **Backup/Restore**: Full system backup and restore functionality
- **System Management**: Reset votes, clear data, manage users

### Additional Features
- **Search & Filter**: Find candidates by name or category
- **Voting Statistics**: Live statistics dashboard
- **Responsive Design**: Mobile-friendly interface
- **Data Persistence**: localStorage-based data storage
- **Real-time Updates**: Dynamic content updates

## File Structure

```
GITONGA/
├── homepage/
│   ├── main.html          # Main voting page with search/filter
│   ├── admin.html         # Enhanced admin panel
│   └── button.js          # Additional JS utilities
├── login/
│   ├── login.page.html    # Secure login with rate limiting
│   ├── register.html      # User registration page
│   ├── login.page.css     # Login styles
│   ├── main.js            # Login utilities
│   └── forgotpassword.html # Password recovery
├── user/
│   └── user.profile.html  # Enhanced user profile
└── README.md              # This documentation
```

## Security Measures

### Authentication
- Password strength requirements (8+ chars, mixed case, numbers, symbols)
- SHA-256 password hashing
- Session tokens with 24-hour expiration
- Automatic logout on session timeout

### Access Control
- Role-based access (Voter/Admin)
- Session validation on all pages
- Admin-only access to management functions

### Data Protection
- Input sanitization and validation
- XSS prevention
- Rate limiting on login attempts
- Audit logging of all actions

### Privacy
- No plaintext password storage
- Secure session management
- Optional data encryption in localStorage

## How to Use

1. **Registration**: Visit `login/register.html` to create an account
2. **Login**: Use `login/login.page.html` with your credentials
3. **Voting**: Browse candidates, search/filter, and cast your vote
4. **Discussion**: Participate in the community forum
5. **Admin Access**: Login as admin to manage the system

## Data Storage

The system uses localStorage with the following keys:
- `users`: User accounts with hashed passwords
- `session`: Current user session data
- `candidates`: Candidate information
- `votes`: User votes (anonymized)
- `voteCounts`: Aggregated vote tallies
- `comments`: Discussion forum posts
- `auditLog`: Security and activity logs

## API Dependencies

- **CryptoJS**: For password hashing and encryption
- **Browser Notifications API**: For vote confirmations

## Future Enhancements

- Backend database integration
- Email verification system
- Advanced 2FA (SMS/Authenticator apps)
- Real-time voting updates (WebSockets)
- Advanced analytics and reporting
- Multi-election support
- Blockchain-based vote verification
- API endpoints for mobile apps

## Security Recommendations

For production deployment:
1. Implement HTTPS
2. Use a proper backend database
3. Add server-side validation
4. Implement proper session management
5. Add rate limiting at server level
6. Regular security audits
7. Data encryption at rest

## Browser Compatibility

- Modern browsers with ES6 support
- localStorage support required
- Notification API support (optional)

---

**Note**: This is a frontend demonstration system. For real elections, implement proper backend security, legal compliance, and third-party auditing.