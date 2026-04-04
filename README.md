# Voting System

A simple web-based voting system with user authentication, voting functionality, and admin privileges.

## Features

- **User Authentication**: Login with email and password, select role (Voter or Admin)
- **Voting Interface**: View candidates and cast votes (one vote per user)
- **Admin Panel**: Manage candidates, view results, reset votes
- **User Profile**: View voting history
- **Discussion Forum**: Post and view comments
- **Privilege System**: Different access levels for voters and admins

## File Structure

```
GITONGA/
├── homepage/
│   ├── main.html          # Main voting page
│   ├── admin.html         # Admin panel
│   └── button.js          # Additional JS (currently minimal)
├── login/
│   ├── login.page.html    # Login page
│   ├── login.page.css     # Login styles
│   ├── main.js            # Login JS (minimal)
│   └── forgotpassword.html # Forgot password page
└── user/
    └── user.profile.html  # User profile page
```

## How to Use

1. Start the server: `python -m http.server 8000`
2. Open browser to `http://localhost:8000/login/login.page.html`
3. Login as a voter or admin
4. Voters can view candidates, vote, and participate in discussions
5. Admins can manage candidates and view voting results

## Data Storage

The system uses localStorage for data persistence:
- `candidates`: List of candidates
- `votes`: User votes
- `voteCounts`: Vote tallies
- `comments`: Discussion comments
- `userRole`: Current user's role
- `userId`: Current user's ID

## Future Enhancements

- Backend database integration
- Real user authentication
- Email notifications
- Advanced analytics
- Multi-election support
- User registration

## Security Notes

This is a frontend-only implementation for demonstration. In production, implement proper server-side authentication, data validation, and secure storage.