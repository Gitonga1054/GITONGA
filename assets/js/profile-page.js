// Profile Page JavaScript - Voting System User Profile
document.addEventListener("DOMContentLoaded", function() {
    if (!VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../login/login.page.html';
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();
    document.getElementById('currentUser').textContent = `Welcome, ${session.email}`;

    if (session.role === 'admin') {
        document.getElementById('adminLink').style.display = 'block';
        document.getElementById('adminLinkMobile').style.display = 'block';
    }

    loadUserProfile();
    loadUserVotes();
    loadUserActivity();
});

// Load user profile information
function loadUserProfile() {
    VotingSystem.Api.getMe()
        .then(response => {
            const user = response.user;
            document.getElementById('userInitial').textContent = user.fullname.charAt(0).toUpperCase();
            document.getElementById('userName').textContent = user.fullname;
            document.getElementById('userEmail').textContent = user.email;
            document.getElementById('userRole').textContent = user.role || 'user';
            document.getElementById('registrationDate').textContent = VotingSystem.Utils.formatDate(user.createdAt);
            document.getElementById('accountStatus').textContent = user.isActive ? 'Active' : 'Inactive';
        })
        .catch(error => {
            console.error('Error loading profile:', error);
            VotingSystem.Utils.showNotification('Failed to load profile', 'error');
        });
}

// Load user's votes from backend
function loadUserVotes() {
    const voteHistoryDiv = document.getElementById('voteHistory');
    voteHistoryDiv.innerHTML = '<p>Loading votes...</p>';

    VotingSystem.Api.request('/api/votes?mine=true', { method: 'GET' })
        .then(response => {
            const votes = response.votes || [];

            if (votes.length === 0) {
                voteHistoryDiv.innerHTML = '<p class="text-muted">You have not voted yet.</p>';
                return;
            }

            voteHistoryDiv.innerHTML = '';
            votes.forEach(vote => {
                const voteItem = document.createElement('div');
                voteItem.className = 'vote-record';
                voteItem.innerHTML = `
                    <strong>Candidate ID:</strong> ${vote.candidateId}<br>
                    <strong>Voted On:</strong> ${VotingSystem.Utils.formatDate(vote.timestamp)}<br>
                `;
                voteHistoryDiv.appendChild(voteItem);
            });
        })
        .catch(error => {
            console.error('Failed to load votes:', error);
            voteHistoryDiv.innerHTML = '<p class="text-danger">Unable to load vote history.</p>';
        });
}

// Load user activity from backend
function loadUserActivity() {
    const activityLogDiv = document.getElementById('activityLog');
    activityLogDiv.innerHTML = '<p>Loading activity...</p>';

    VotingSystem.Api.request('/api/audit/me', { method: 'GET' })
        .then(response => {
            const auditLog = response.auditLog || [];

            if (auditLog.length === 0) {
                activityLogDiv.innerHTML = '<p class="text-muted">No recent activity.</p>';
                return;
            }

            activityLogDiv.innerHTML = '';
            auditLog.forEach(activity => {
                const activityItem = document.createElement('div');
                activityItem.className = 'activity-item';
                activityItem.innerHTML = `
                    <div class="activity-type"><strong>${activity.action}</strong></div>
                    <div class="activity-time">${VotingSystem.Utils.formatDate(activity.timestamp)}</div>
                    <div class="activity-details">${activity.details ? JSON.stringify(activity.details) : ''}</div>
                `;
                activityLogDiv.appendChild(activityItem);
            });
        })
        .catch(error => {
            console.error('Failed to load activity:', error);
            activityLogDiv.innerHTML = '<p class="text-danger">Unable to load activity log.</p>';
        });
}

// Handle password change via backend
function changePassword() {
    const currentPassword = prompt('Enter your current password:');
    if (!currentPassword) return;

    const newPassword = prompt('Enter your new password (minimum 8 characters):');
    if (!newPassword) return;

    if (newPassword.length < 8) {
        VotingSystem.Utils.showNotification('Password must be at least 8 characters long', 'warning');
        return;
    }

    const confirmPassword = prompt('Confirm your new password:');
    if (confirmPassword !== newPassword) {
        VotingSystem.Utils.showNotification('Passwords do not match', 'warning');
        return;
    }

    VotingSystem.Api.request('/api/auth/change-password', {
            method: 'PUT',
            body: { currentPassword, newPassword }
        })
        .then(() => {
            VotingSystem.Utils.showNotification('Password changed successfully!', 'success');
        })
        .catch(error => {
            console.error('Password change error:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to change password', 'error');
        });
}

// Handle profile picture upload
function uploadProfilePicture() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Limit file size to 5MB
        if (file.size > 5 * 1024 * 1024) {
            VotingSystem.Utils.showNotification('File size must be less than 5MB', 'warning');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(event) {
            const base64Data = event.target.result;

            // Update avatar immediately
            const avatarCircle = document.querySelector('.avatar-circle');
            if (avatarCircle) {
                const img = document.createElement('img');
                img.src = base64Data;
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.borderRadius = '50%';
                img.style.objectFit = 'cover';
                avatarCircle.innerHTML = '';
                avatarCircle.appendChild(img);
            }

            // Store in localStorage for now (until backend supports file uploads)
            localStorage.setItem('userProfilePicture', base64Data);
            VotingSystem.Utils.showNotification('Profile picture updated!', 'success');
        };
        reader.readAsDataURL(file);
    };
    input.click();
}

// Load stored profile picture
function loadProfilePicture() {
    const profilePicture = localStorage.getItem('userProfilePicture');
    if (profilePicture) {
        const avatarCircle = document.querySelector('.avatar-circle');
        if (avatarCircle) {
            const img = document.createElement('img');
            img.src = profilePicture;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.borderRadius = '50%';
            img.style.objectFit = 'cover';
            avatarCircle.innerHTML = '';
            avatarCircle.appendChild(img);
        }
    }
}

// Delete account via backend
function deleteAccount() {
    if (!confirm('Are you sure you want to delete your account? This cannot be undone.')) {
        return;
    }

    if (!confirm('This action is permanent. All your data including votes will be deleted. Continue?')) {
        return;
    }

    VotingSystem.Api.request('/api/auth/delete-account', { method: 'DELETE' })
        .then(() => {
            VotingSystem.Utils.showNotification('Account deleted successfully', 'success');
            localStorage.removeItem('session');
            setTimeout(() => {
                window.location.href = '../login/login.page.html';
            }, 2000);
        })
        .catch(error => {
            console.error('Account deletion error:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to delete account', 'error');
        });
}

// Toggle sidebar
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
}