// Profile Page JavaScript - Voting System User Profile
document.addEventListener("DOMContentLoaded", function() {
    // Check authentication
    if (!VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../login/login.page.html';
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();

    // Load user profile
    loadUserProfile(session);
    loadUserVotes(session);
    loadUserActivity(session);
});

// Load user profile information
function loadUserProfile(session) {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const user = users.find(u => u.id === session.userId);

    if (user) {
        document.getElementById('userEmail').textContent = user.email;
        document.getElementById('userRole').textContent = user.role || 'user';
        document.getElementById('memberSince').textContent = VotingSystem.Utils.formatDate(user.createdAt);
        document.getElementById('accountStatus').textContent = user.isActive ? 'Active' : 'Inactive';
    }
}

// Load user's votes
function loadUserVotes(session) {
    const votes = JSON.parse(localStorage.getItem('votes')) || {};
    const candidates = JSON.parse(localStorage.getItem('candidates')) || [];

    const userVote = votes[session.userId];
    const votesDiv = document.getElementById('userVotes');

    if (userVote) {
        const candidate = candidates.find(c => c.id == userVote);
        if (candidate) {
            votesDiv.innerHTML = `
                <div class="vote-record">
                    <h4>You voted for:</h4>
                    <div class="candidate-voted">
                        <strong>${candidate.name}</strong>
                        <p>${candidate.category}</p>
                        <small>Voted on: ${VotingSystem.Utils.formatDate(new Date().toISOString())}</small>
                    </div>
                </div>
            `;
        } else {
            votesDiv.innerHTML = '<p class="text-muted">Vote record found but candidate information unavailable.</p>';
        }
    } else {
        votesDiv.innerHTML = '<p class="text-muted">You have not voted yet.</p>';
    }
}

// Load user activity
function loadUserActivity(session) {
    const auditLog = JSON.parse(localStorage.getItem('auditLog')) || [];
    const userActivity = auditLog.filter(entry => entry.userId === session.userId).slice(-10); // Last 10 activities

    const activityDiv = document.getElementById('userActivity');

    if (userActivity.length === 0) {
        activityDiv.innerHTML = '<p class="text-muted">No recent activity.</p>';
        return;
    }

    activityDiv.innerHTML = '';
    userActivity.reverse().forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <div class="activity-type">${activity.action}</div>
            <div class="activity-time">${VotingSystem.Utils.formatDate(activity.timestamp)}</div>
        `;
        activityDiv.appendChild(activityItem);
    });
}

// Handle password change
function handlePasswordChange(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        VotingSystem.Utils.showNotification('Please fill in all password fields', 'warning');
        return;
    }

    if (newPassword.length < 8) {
        VotingSystem.Utils.showNotification('New password must be at least 8 characters long', 'warning');
        return;
    }

    if (newPassword !== confirmPassword) {
        VotingSystem.Utils.showNotification('New passwords do not match', 'warning');
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userIndex = users.findIndex(u => u.id === session.userId);

    if (userIndex === -1) {
        VotingSystem.Utils.showNotification('User not found', 'error');
        return;
    }

    // Verify current password
    const hashedCurrentPassword = CryptoJS.SHA256(currentPassword).toString();
    if (hashedCurrentPassword !== users[userIndex].password) {
        VotingSystem.Utils.showNotification('Current password is incorrect', 'error');
        return;
    }

    // Update password
    users[userIndex].password = CryptoJS.SHA256(newPassword).toString();
    localStorage.setItem('users', JSON.stringify(users));

    // Clear form
    document.getElementById('passwordForm').reset();

    // Log audit event
    VotingSystem.Utils.logAuditEvent('PASSWORD_CHANGE', session.userId, session.email);

    VotingSystem.Utils.showNotification('Password changed successfully!', 'success');
}

// Handle logout
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('LOGOUT', session.userId, session.email);

        localStorage.removeItem('session');
        window.location.href = '../login/login.page.html';
    }
}

// Go back to main page
function goBack() {
    window.location.href = '../homepage/main.html';
}