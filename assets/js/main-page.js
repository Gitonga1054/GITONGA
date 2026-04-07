// Main Page JavaScript - Voting System Homepage
let allCandidates = [];

// Initialize page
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

    loadActionsSection();
    loadStats();
    loadComments();
});

// Load voter/organization actions
function loadActionsSection() {
    const user = VotingSystem.Utils.getCurrentUser();
    const actionsSection = document.getElementById('actionsSection');

    if (!user || !user.userType) {
        // Fallback for legacy users
        actionsSection.innerHTML = `
            <div class="card" style="padding: 1.5rem;">
                <h3>📋 Vote on Organizations</h3>
                <p>Select an organization and vote on their positions.</p>
                <a href="voting-selection.html" class="btn" style="display: inline-block; margin-top: 1rem; text-decoration: none;">Start Voting →</a>
            </div>
        `;
        return;
    }

    if (user.userType === 'voter') {
        actionsSection.innerHTML = `
            <div class="card" style="padding: 1.5rem; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                <h3>🗳️ Voter Dashboard</h3>
                <p>You are registered as a voter. Search for organizations and vote on their positions.</p>
                <a href="voting-selection.html" class="btn" style="display: inline-block; margin-top: 1rem; text-decoration: none; background: white; color: #333;">Browse Organizations →</a>
            </div>
            <div class="card" style="padding: 1.5rem; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white;">
                <h3>📊 Your Voting History</h3>
                <p>View all the positions you've voted on.</p>
                <a href="user.profile.html" class="btn" style="display: inline-block; margin-top: 1rem; text-decoration: none; background: white; color: #333;">View History →</a>
            </div>
        `;
    } else if (user.userType === 'organization') {
        actionsSection.innerHTML = `
            <div class="card" style="padding: 1.5rem; background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white;">
                <h3>🏢 Organization Dashboard</h3>
                <p>Manage your organization, add voting positions, and view voter engagement.</p>
                <a href="org-dashboard.html" class="btn" style="display: inline-block; margin-top: 1rem; text-decoration: none; background: white; color: #333;">Go to Dashboard →</a>
            </div>
            <div class="card" style="padding: 1.5rem; background: linear-gradient(135deg, #ffa400 0%, #ff6b00 100%); color: white;">
                <h3>➕ Add Positions</h3>
                <p>Create new voting positions for your organization.</p>
                <a href="org-dashboard.html?tab=positions" class="btn" style="display: inline-block; margin-top: 1rem; text-decoration: none; background: white; color: #333;">Manage Positions →</a>
            </div>
        `;
    }
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');

    sidebar.classList.toggle('open');
    mainContent.classList.toggle('sidebar-open');
}

function loadCandidates() {
    VotingSystem.Api.getCandidates('approved')
        .then(response => {
            allCandidates = response.candidates || [];
            displayCandidates(allCandidates);
        })
        .catch(error => {
            console.error('Error loading candidates:', error);
            VotingSystem.Utils.showNotification('Failed to load candidates', 'error');
        });
}

function displayCandidates(candidates) {
    const candidatesDiv = document.getElementById('candidates');
    candidatesDiv.innerHTML = '';

    if (!candidates.length) {
        candidatesDiv.innerHTML = '<p class="text-muted">No approved candidates are available yet.</p>';
        return;
    }

    candidates.forEach(candidate => {
        const candidateCard = document.createElement('div');
        candidateCard.className = 'candidate-card fade-in';

        candidateCard.innerHTML = `
            <div class="candidate-image" style="background-color: #e2e8f0; display: flex; align-items: center; justify-content: center; color: #64748b; font-size: 3rem;">
                ${candidate.name.charAt(0)}
            </div>
            <div class="candidate-info">
                <h4>${candidate.name}</h4>
                <p class="text-muted mb-2">${candidate.category}</p>
                <p>${candidate.description}</p>
            </div>
            <div class="candidate-actions">
                <button class="btn" onclick="vote('${candidate.id}')">Vote for ${candidate.name}</button>
                <button class="btn btn-secondary" onclick="showCandidateDetails('${candidate.id}')">View Details</button>
            </div>
        `;

        candidatesDiv.appendChild(candidateCard);
    });
}

function filterCandidates() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const categoryFilter = document.getElementById('filterCategory').value;

    const filteredCandidates = allCandidates.filter(candidate => {
        const matchesSearch = candidate.name.toLowerCase().includes(searchTerm) ||
            candidate.description.toLowerCase().includes(searchTerm);
        const matchesCategory = !categoryFilter || candidate.category === categoryFilter;

        return matchesSearch && matchesCategory;
    });

    displayCandidates(filteredCandidates);
}

function vote(candidateId) {
    VotingSystem.Api.createVote(candidateId)
        .then(() => {
            VotingSystem.Utils.showBrowserNotification('Vote Recorded', 'Your vote has been successfully recorded!');
            VotingSystem.Utils.showNotification('Vote recorded successfully!', 'success');
            loadStats();
        })
        .catch(error => {
            console.error('Error recording vote:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to record vote', 'error');
        });
}

function showCandidateDetails(candidateId) {
    const candidate = allCandidates.find(c => c.id === candidateId);
    if (candidate) {
        alert(`${candidate.name}\n\nCategory: ${candidate.category}\n\n${candidate.description}`);
    }
}

function suggestCandidate(event) {
    event.preventDefault();

    const name = document.getElementById('suggestedName').value.trim();
    const category = document.getElementById('suggestedCategory').value;
    const description = document.getElementById('suggestedDescription').value.trim();

    if (!name || !category || !description) {
        VotingSystem.Utils.showNotification('Please fill in all fields', 'warning');
        return;
    }

    VotingSystem.Api.createCandidate({ name, description, category, status: 'pending' })
        .then(() => {
            document.getElementById('suggestedName').value = '';
            document.getElementById('suggestedCategory').value = '';
            document.getElementById('suggestedDescription').value = '';
            VotingSystem.Utils.showNotification('Candidate suggestion submitted for admin review!', 'success');
        })
        .catch(error => {
            console.error('Error submitting candidate suggestion:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to submit suggestion', 'error');
        });
}

function loadStats() {
    VotingSystem.Api.getStats()
        .then(response => {
            const statsDiv = document.getElementById('stats');
            statsDiv.innerHTML = `
                <div class="stat-card">
                    <div class="stat-number">${response.totalPositionVotes}</div>
                    <div>Total Votes Cast</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${response.totalOpenPositions}</div>
                    <div>Open Positions</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${response.totalOrganizations}</div>
                    <div>Organizations</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${response.participationRate}%</div>
                    <div>Participation Rate</div>
                </div>
            `;
        })
        .catch(error => {
            console.error('Error loading stats:', error);
            VotingSystem.Utils.showNotification('Failed to load statistics', 'error');
        });
}

function loadComments() {
    VotingSystem.Api.getComments()
        .then(response => {
            const commentsDiv = document.getElementById('comments');
            const comments = response.comments || [];
            commentsDiv.innerHTML = '';

            if (!comments.length) {
                commentsDiv.innerHTML = '<p class="text-muted">No comments yet. Be the first to share your thoughts.</p>';
                return;
            }

            comments.forEach(comment => {
                const commentCard = document.createElement('div');
                commentCard.className = 'comment-card';
                commentCard.innerHTML = `
                    <div class="comment-header">
                        <strong>${comment.userId}</strong>
                        <span>${new Date(comment.timestamp).toLocaleString()}</span>
                    </div>
                    <p>${comment.comment}</p>
                `;
                commentsDiv.appendChild(commentCard);
            });
        })
        .catch(error => {
            console.error('Error loading comments:', error);
            VotingSystem.Utils.showNotification('Failed to load comments', 'error');
        });
}

function postComment(event) {
    event.preventDefault();

    const commentText = document.getElementById('commentText').value.trim();
    if (!commentText) {
        VotingSystem.Utils.showNotification('Please enter a comment', 'warning');
        return;
    }

    VotingSystem.Api.postComment(commentText)
        .then(() => {
            document.getElementById('commentText').value = '';
            VotingSystem.Utils.showNotification('Comment posted successfully!', 'success');
            loadComments();
        })
        .catch(error => {
            console.error('Error posting comment:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to post comment', 'error');
        });
}

// Load comments
function loadComments() {
    VotingSystem.Database.getAllComments().then(comments => {
        const commentsDiv = document.getElementById('comments');

        if (comments.length === 0) {
            commentsDiv.innerHTML = '<p class="text-muted">No comments yet. Be the first to share your thoughts!</p>';
            return;
        }

        commentsDiv.innerHTML = '';
        comments.forEach(comment => {
            const commentDiv = document.createElement('div');
            commentDiv.className = 'comment';
            commentDiv.innerHTML = `
                <div class="comment-author">${comment.user}</div>
                <div class="comment-date">${VotingSystem.Utils.formatDate(comment.timestamp)}</div>
                <div>${comment.text}</div>
            `;
            commentsDiv.appendChild(commentDiv);
        });
    }).catch(error => {
        console.error('Error loading comments:', error);
        VotingSystem.Utils.showNotification('Failed to load comments', 'error');
    });
}

// Post comment
function postComment(event) {
    event.preventDefault();

    const commentText = document.getElementById('commentText').value.trim();
    if (!commentText) {
        VotingSystem.Utils.showNotification('Please enter a comment', 'warning');
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();

    const newComment = {
        id: VotingSystem.Utils.generateId(),
        user: session.email,
        text: commentText,
        timestamp: new Date().toISOString()
    };

    // Add comment to database
    VotingSystem.Database.addComment(newComment).then(() => {
        document.getElementById('commentText').value = '';

        // Log audit event
        VotingSystem.Utils.logAuditEvent('COMMENT', session.userId, session.email);

        VotingSystem.Utils.showNotification('Comment posted successfully!', 'success');
        loadComments();
    }).catch(error => {
        console.error('Error posting comment:', error);
        VotingSystem.Utils.showNotification('Failed to post comment', 'error');
    });
}