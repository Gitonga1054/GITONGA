// Admin Page JavaScript - Voting System Administration
document.addEventListener("DOMContentLoaded", function() {
    // Check authentication and admin role
    if (!VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../login/login.page.html';
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();
    if (session.role !== 'admin') {
        VotingSystem.Utils.showNotification('Access denied. Admin privileges required.', 'error');
        window.location.href = '../homepage/main.html';
        return;
    }

    // Initialize admin panel
    loadDashboardStats();
    loadUsers();
    loadCandidates();
    loadPendingSuggestions();
    loadAuditLog();
    loadSystemSettings();
});

// Get the original admin (first admin created)
function getOriginalAdmin() {
    return VotingSystem.Database.getAllByIndex('users', 'role', 'admin').then(admins => {
        if (admins.length === 0) return null;
        // Sort by creation date (first come, first serve)
        admins.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        return admins[0];
    });
}

// Check if current user is the original admin
function isOriginalAdmin(session) {
    return getOriginalAdmin().then(originalAdmin => {
        return originalAdmin && originalAdmin.id === session.userId;
    });
}

// Transfer admin privileges to the next eligible user (first come, first serve)
function transferAdminPrivileges() {
    return VotingSystem.Database.getAllUsers().then(allUsers => {
        const activeUsers = allUsers.filter(user => user.isActive && user.role !== 'admin');

        if (activeUsers.length === 0) {
            // No active users left, system will have no admin
            return null;
        }

        // Sort by creation date (first come, first serve)
        activeUsers.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

        // Make the first user an admin
        const newAdmin = activeUsers[0];
        newAdmin.role = 'admin';

        return VotingSystem.Database.updateUser(newAdmin).then(() => {
            // Log the privilege transfer
            VotingSystem.Utils.logAuditEvent('ADMIN_PRIVILEGE_TRANSFER', newAdmin.id, newAdmin.email, {
                reason: 'Original admin deleted'
            });

            return newAdmin;
        });
    });
}

// Load dashboard statistics
function loadDashboardStats() {
    Promise.all([
        VotingSystem.Database.getAllUsers(),
        VotingSystem.Database.getAllVotes(),
        VotingSystem.Database.getAllCandidates(),
        VotingSystem.Database.getAllComments()
    ]).then(([users, votes, candidates, comments]) => {
        const approvedCandidates = candidates.filter(candidate => candidate.status === 'approved');
        const pendingCandidates = candidates.filter(candidate => candidate.status === 'pending');

        const totalUsers = users.length;
        const totalVotes = votes.length;
        const totalApprovedCandidates = approvedCandidates.length;
        const totalPendingSuggestions = pendingCandidates.length;
        const totalComments = comments.length;
        const participationRate = totalUsers > 0 ? Math.round((totalVotes / totalUsers) * 100) : 0;

        document.getElementById('totalUsers').textContent = totalUsers;
        document.getElementById('totalVotes').textContent = totalVotes;
        document.getElementById('totalCandidates').textContent = totalApprovedCandidates;
        document.getElementById('participationRate').textContent = `${participationRate}%`;
        document.getElementById('totalComments').textContent = totalComments;

        // Update pending suggestions count if element exists
        const pendingCountElement = document.getElementById('pendingSuggestionsCount');
        if (pendingCountElement) {
            pendingCountElement.textContent = totalPendingSuggestions;
        }
    }).catch(error => {
        console.error('Error loading dashboard stats:', error);
        VotingSystem.Utils.showNotification('Failed to load dashboard statistics', 'error');
    });
}

// Load users list
function loadUsers() {
    Promise.all([
            VotingSystem.Database.getAllUsers(),
            isOriginalAdmin(VotingSystem.Utils.getCurrentUser())
        ]).then(([users, isOriginal]) => {
                const usersTable = document.getElementById('usersTable');
                const session = VotingSystem.Utils.getCurrentUser();

                users.forEach(user => {
                            const row = document.createElement('tr');
                            const canChangeRole = isOriginal && user.id !== session.userId; // Original admin can change others' roles but not their own

                            row.innerHTML = `
                <td>${user.email}</td>
                <td>${user.role || 'user'}</td>
                <td>${VotingSystem.Utils.formatDate(user.createdAt)}</td>
                <td>${user.isActive ? 'Active' : 'Inactive'}</td>
                <td>
                    ${canChangeRole ? `<button class="btn btn-small" onclick="changeUserRole('${user.id}')">Change Role</button>` : ''}
                    <button class="btn btn-small btn-danger" onclick="deleteUser('${user.id}')">Delete</button>
                </td>
            `;
            usersTable.appendChild(row);
        });
    }).catch(error => {
        console.error('Error loading users:', error);
        VotingSystem.Utils.showNotification('Failed to load users', 'error');
    });
}

// Load candidates list
function loadCandidates() {
    Promise.all([
        VotingSystem.Database.getAllCandidates(),
        VotingSystem.Database.getAllVotes()
    ]).then(([candidates, votes]) => {
        const candidatesTable = document.getElementById('candidatesTable');

        candidatesTable.innerHTML = '';

        candidates.forEach(candidate => {
            const candidateVotes = votes.filter(vote => vote.candidateId === candidate.id);
            const votesCount = candidateVotes.length;
            const statusBadge = candidate.status === 'pending' ? '<span class="status-badge status-pending">Pending</span>' :
                               candidate.status === 'approved' ? '<span class="status-badge status-approved">Approved</span>' :
                               '<span class="status-badge status-rejected">Rejected</span>';

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${candidate.name} ${statusBadge}</td>
                <td>${candidate.category}</td>
                <td>${votesCount}</td>
                <td>
                    <button class="btn btn-small" onclick="editCandidate(${candidate.id})">Edit</button>
                    <button class="btn btn-small btn-danger" onclick="deleteCandidate(${candidate.id})">Delete</button>
                </td>
            `;
            candidatesTable.appendChild(row);
        });
    }).catch(error => {
        console.error('Error loading candidates:', error);
        VotingSystem.Utils.showNotification('Failed to load candidates', 'error');
    });
}

// Load pending candidate suggestions
function loadPendingSuggestions() {
    VotingSystem.Database.getAllByIndex('candidates', 'status', 'pending').then(pendingCandidates => {
        const pendingDiv = document.getElementById('pendingSuggestions');

        pendingDiv.innerHTML = '';

        if (pendingCandidates.length === 0) {
            pendingDiv.innerHTML = '<p class="text-muted">No pending suggestions.</p>';
            return;
        }

        pendingCandidates.forEach(candidate => {
            const suggestionCard = document.createElement('div');
            suggestionCard.className = 'suggestion-card';

            suggestionCard.innerHTML = `
                <div class="suggestion-header">
                    <h4>${candidate.name}</h4>
                    <span class="category-badge">${candidate.category}</span>
                </div>
                <div class="suggestion-info">
                    <p><strong>Suggested by:</strong> ${candidate.suggestedByEmail}</p>
                    <p><strong>Suggested on:</strong> ${VotingSystem.Utils.formatDate(candidate.suggestedAt)}</p>
                </div>
                <div class="suggestion-description">
                    <p>${candidate.description}</p>
                </div>
                <div class="suggestion-actions">
                    <button class="btn btn-success btn-small" onclick="approveSuggestion(${candidate.id})">Approve</button>
                    <button class="btn btn-danger btn-small" onclick="rejectSuggestion(${candidate.id})">Reject</button>
                </div>
            `;

            pendingDiv.appendChild(suggestionCard);
        });
    }).catch(error => {
        console.error('Error loading pending suggestions:', error);
        VotingSystem.Utils.showNotification('Failed to load pending suggestions', 'error');
    });
}

// Approve candidate suggestion
function approveSuggestion(candidateId) {
    VotingSystem.Database.getCandidate(candidateId).then(candidate => {
        if (!candidate) {
            VotingSystem.Utils.showNotification('Candidate not found', 'error');
            return;
        }

        candidate.status = 'approved';
        return VotingSystem.Database.updateCandidate(candidate);
    }).then(() => {
        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('CANDIDATE_APPROVED', session.userId, session.email, {
            candidateId: candidateId
        });

        VotingSystem.Utils.showNotification('Candidate approved and added to voting!', 'success');
        loadPendingSuggestions();
        loadCandidates();
        loadDashboardStats();
    }).catch(error => {
        console.error('Error approving suggestion:', error);
        VotingSystem.Utils.showNotification('Failed to approve candidate', 'error');
    });
}

// Reject candidate suggestion
function rejectSuggestion(candidateId) {
    VotingSystem.Database.getCandidate(candidateId).then(candidate => {
        if (!candidate) {
            VotingSystem.Utils.showNotification('Candidate not found', 'error');
            return;
        }

        candidate.status = 'rejected';
        return VotingSystem.Database.updateCandidate(candidate);
    }).then(() => {
        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('CANDIDATE_REJECTED', session.userId, session.email, {
            candidateId: candidateId
        });

        VotingSystem.Utils.showNotification('Candidate suggestion rejected.', 'info');
        loadPendingSuggestions();
        loadCandidates();
    }).catch(error => {
        console.error('Error rejecting suggestion:', error);
        VotingSystem.Utils.showNotification('Failed to reject candidate', 'error');
    });
}

// Load audit log
function loadAuditLog() {
    VotingSystem.Database.getAllAuditLogs().then(auditLog => {
        const auditTable = document.getElementById('auditTable');

        auditTable.innerHTML = '';

        // Show last 50 entries
        auditLog.slice(-50).reverse().forEach(entry => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${VotingSystem.Utils.formatDate(entry.timestamp)}</td>
                <td>${entry.userEmail || 'N/A'}</td>
                <td>${entry.action}</td>
                <td>${entry.details || ''}</td>
            `;
            auditTable.appendChild(row);
        });
    }).catch(error => {
        console.error('Error loading audit log:', error);
        VotingSystem.Utils.showNotification('Failed to load audit log', 'error');
    });
}

// Load system settings
function loadSystemSettings() {
    VotingSystem.Database.getSystemSettings().then(settings => {
        document.getElementById('votingOpen').checked = settings.votingOpen;
        document.getElementById('allowRegistration').checked = settings.allowRegistration;
        document.getElementById('maxVotesPerUser').value = settings.maxVotesPerUser;
    }).catch(error => {
        console.error('Error loading system settings:', error);
        VotingSystem.Utils.showNotification('Failed to load system settings', 'error');
    });
}

// Save system settings
function saveSystemSettings() {
    const settings = {
        votingOpen: document.getElementById('votingOpen').checked,
        allowRegistration: document.getElementById('allowRegistration').checked,
        maxVotesPerUser: parseInt(document.getElementById('maxVotesPerUser').value) || 1
    };

    VotingSystem.Database.updateSystemSettings(settings).then(() => {
        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('SETTINGS_UPDATE', session.userId, session.email, settings);

        VotingSystem.Utils.showNotification('Settings saved successfully!', 'success');
    }).catch(error => {
        console.error('Error saving system settings:', error);
        VotingSystem.Utils.showNotification('Failed to save settings', 'error');
    });
}

// Add new candidate
function addCandidate() {
    const name = document.getElementById('candidateName').value.trim();
    const description = document.getElementById('candidateDescription').value.trim();
    const category = document.getElementById('candidateCategory').value.trim();

    if (!name || !description || !category) {
        VotingSystem.Utils.showNotification('Please fill in all candidate fields', 'warning');
        return;
    }

    const candidates = JSON.parse(localStorage.getItem('candidates')) || [];
    const newCandidate = {
        id: VotingSystem.Utils.generateId(),
        name: name,
        description: description,
        category: category,
        status: 'approved', // Admin-added candidates are automatically approved
        votes: 0
    };

    candidates.push(newCandidate);
    localStorage.setItem('candidates', JSON.stringify(candidates));

    // Clear form
    document.getElementById('candidateForm').reset();

    const session = VotingSystem.Utils.getCurrentUser();
    VotingSystem.Utils.logAuditEvent('CANDIDATE_ADD', session.userId, session.email, { candidateId: newCandidate.id });

    VotingSystem.Utils.showNotification('Candidate added successfully!', 'success');
    loadCandidates();
    loadDashboardStats();
}

// Edit candidate
function editCandidate(candidateId) {
    const candidates = JSON.parse(localStorage.getItem('candidates')) || [];
    const candidate = candidates.find(c => c.id == candidateId);

    if (candidate) {
        document.getElementById('candidateName').value = candidate.name;
        document.getElementById('candidateDescription').value = candidate.description;
        document.getElementById('candidateCategory').value = candidate.category;

        // Change button to update
        const addButton = document.querySelector('#candidateForm button');
        addButton.textContent = 'Update Candidate';
        addButton.onclick = () => updateCandidate(candidateId);
    }
}

// Update candidate
function updateCandidate(candidateId) {
    const name = document.getElementById('candidateName').value.trim();
    const description = document.getElementById('candidateDescription').value.trim();
    const category = document.getElementById('candidateCategory').value.trim();

    if (!name || !description || !category) {
        VotingSystem.Utils.showNotification('Please fill in all candidate fields', 'warning');
        return;
    }

    const candidates = JSON.parse(localStorage.getItem('candidates')) || [];
    const candidateIndex = candidates.findIndex(c => c.id == candidateId);

    if (candidateIndex !== -1) {
        candidates[candidateIndex].name = name;
        candidates[candidateIndex].description = description;
        candidates[candidateIndex].category = category;

        localStorage.setItem('candidates', JSON.stringify(candidates));

        // Reset form
        document.getElementById('candidateForm').reset();
        const addButton = document.querySelector('#candidateForm button');
        addButton.textContent = 'Add Candidate';
        addButton.onclick = addCandidate;

        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('CANDIDATE_UPDATE', session.userId, session.email, { candidateId });

        VotingSystem.Utils.showNotification('Candidate updated successfully!', 'success');
        loadCandidates();
    }
}

// Delete candidate
function deleteCandidate(candidateId) {
    if (!confirm('Are you sure you want to delete this candidate?')) {
        return;
    }

    const candidates = JSON.parse(localStorage.getItem('candidates')) || [];
    const filteredCandidates = candidates.filter(c => c.id != candidateId);

    localStorage.setItem('candidates', JSON.stringify(filteredCandidates));

    const session = VotingSystem.Utils.getCurrentUser();
    VotingSystem.Utils.logAuditEvent('CANDIDATE_DELETE', session.userId, session.email, { candidateId });

    VotingSystem.Utils.showNotification('Candidate deleted successfully!', 'success');
    loadCandidates();
    loadDashboardStats();
}

// Toggle user status
function toggleUserStatus(userId) {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userIndex = users.findIndex(u => u.id === userId);

    if (userIndex !== -1) {
        users[userIndex].isActive = !users[userIndex].isActive;
        localStorage.setItem('users', JSON.stringify(users));

        const session = VotingSystem.Utils.getCurrentUser();
        VotingSystem.Utils.logAuditEvent('USER_STATUS_CHANGE', session.userId, session.email, {
            targetUserId: userId,
            newStatus: users[userIndex].isActive
        });

        VotingSystem.Utils.showNotification('User status updated!', 'success');
        loadUsers();
    }
}

// Delete user
function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();

    // Get user to delete
    VotingSystem.Database.getUser(userId).then(userToDelete => {
        if (!userToDelete) {
            VotingSystem.Utils.showNotification('User not found', 'error');
            return;
        }

        // Check if trying to delete the original admin
        const isDeletingOriginalAdmin = userToDelete.role === 'admin';
        const isDeletingCurrentAdmin = userId === session.userId;

        // If deleting an admin, transfer privileges
        let privilegeTransferPromise = Promise.resolve(null);
        if (userToDelete.role === 'admin') {
            privilegeTransferPromise = transferAdminPrivileges();
        }

        return privilegeTransferPromise.then(newAdmin => {
            // Delete the user
            return VotingSystem.Database.deleteUser(userId).then(() => {
                // Remove user's votes and comments
                return Promise.all([
                    VotingSystem.Database.getAllByIndex('votes', 'userId', userId),
                    VotingSystem.Database.getAllByIndex('comments', 'userId', userId)
                ]).then(([userVotes, userComments]) => {
                    const deletePromises = [];

                    // Delete votes
                    userVotes.forEach(vote => {
                        deletePromises.push(VotingSystem.Database.deleteVote(vote.id));
                    });

                    // Delete comments
                    userComments.forEach(comment => {
                        deletePromises.push(VotingSystem.Database.deleteComment(comment.id));
                    });

                    return Promise.all(deletePromises);
                });
            }).then(() => {
                // Log audit event
                VotingSystem.Utils.logAuditEvent('USER_DELETE', session.userId, session.email, {
                    targetUserId: userId,
                    targetUserEmail: userToDelete.email,
                    targetUserRole: userToDelete.role,
                    privilegeTransferred: newAdmin ? true : false,
                    newAdminId: newAdmin ? newAdmin.id : null,
                    newAdminEmail: newAdmin ? newAdmin.email : null
                });

                // Show appropriate message
                if (isDeletingCurrentAdmin) {
                    VotingSystem.Utils.showNotification('Your account has been deleted. Logging out...', 'warning');
                    // Logout the current user
                    setTimeout(() => {
                        localStorage.removeItem('session');
                        window.location.href = '../login/login.page.html';
                    }, 2000);
                } else {
                    let message = 'User deleted successfully!';
                    if (newAdmin) {
                        message += ` Admin privileges transferred to ${newAdmin.email}.`;
                    }
                    VotingSystem.Utils.showNotification(message, 'success');
                    loadUsers();
                    loadDashboardStats();
                }
            });
        });
    }).catch(error => {
        console.error('Error deleting user:', error);
        VotingSystem.Utils.showNotification('Failed to delete user', 'error');
    });
}

// Change user role (only original admin can do this)
function changeUserRole(userId) {
    const session = VotingSystem.Utils.getCurrentUser();

    // Only original admin can change roles
    isOriginalAdmin(session).then(isOriginal => {
        if (!isOriginal) {
            VotingSystem.Utils.showNotification('Only the original admin can change user roles.', 'error');
            return;
        }

        // Get user to change
        return VotingSystem.Database.getUser(userId);
    }).then(user => {
        if (!user) {
            VotingSystem.Utils.showNotification('User not found', 'error');
            return;
        }

        // Don't allow changing own role
        if (userId === session.userId) {
            VotingSystem.Utils.showNotification('You cannot change your own role.', 'warning');
            return;
        }

        // Toggle between user and admin
        const newRole = user.role === 'admin' ? 'user' : 'admin';

        // If promoting to admin, check if admin role is available
        if (newRole === 'admin') {
            return VotingSystem.Database.getAllByIndex('users', 'role', 'admin').then(admins => {
                if (admins.length > 0) {
                    VotingSystem.Utils.showNotification('Only one admin can exist at a time. Delete the current admin first.', 'warning');
                    return;
                }

                // Update user role
                user.role = newRole;
                return VotingSystem.Database.updateUser(user);
            });
        } else {
            // Update user role
            user.role = newRole;
            return VotingSystem.Database.updateUser(user);
        }
    }).then(result => {
        if (result) {
            // Log audit event
            VotingSystem.Utils.logAuditEvent('USER_ROLE_CHANGE', session.userId, session.email, {
                targetUserId: userId,
                oldRole: result.role === 'admin' ? 'user' : 'admin',
                newRole: result.role
            });

            VotingSystem.Utils.showNotification(`User role changed to ${result.role}!`, 'success');
            loadUsers();
        }
    }).catch(error => {
        console.error('Error changing user role:', error);
        VotingSystem.Utils.showNotification('Failed to change user role', 'error');
    });
}

// Export data
function exportData() {
    const data = {
        users: JSON.parse(localStorage.getItem('users')) || [],
        candidates: JSON.parse(localStorage.getItem('candidates')) || [],
        votes: JSON.parse(localStorage.getItem('votes')) || {},
        voteCounts: JSON.parse(localStorage.getItem('voteCounts')) || {},
        comments: JSON.parse(localStorage.getItem('comments')) || [],
        auditLog: JSON.parse(localStorage.getItem('auditLog')) || [],
        exportDate: new Date().toISOString()
    };

    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `voting-system-data-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    const session = VotingSystem.Utils.getCurrentUser();
    VotingSystem.Utils.logAuditEvent('DATA_EXPORT', session.userId, session.email);

    VotingSystem.Utils.showNotification('Data exported successfully!', 'success');
}

// Clear all data
function clearAllData() {
    if (!confirm('Are you sure you want to clear ALL data? This action cannot be undone and will reset the entire system.')) {
        return;
    }

    localStorage.clear();

    const session = VotingSystem.Utils.getCurrentUser();
    VotingSystem.Utils.logAuditEvent('DATA_CLEAR', session.userId, session.email);

    VotingSystem.Utils.showNotification('All data cleared! System reset.', 'warning');

    // Reload page
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

// Go back to main page
function goBack() {
    window.location.href = '../homepage/main.html';
}