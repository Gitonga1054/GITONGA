// Main Page JavaScript - Voting System Homepage
let allCandidates = [];

// Initialize page
document.addEventListener("DOMContentLoaded", function() {
    // Check authentication
    if (!VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../login/login.page.html';
        return;
    }

    const session = VotingSystem.Utils.getCurrentUser();

    // Update user info
    document.getElementById('currentUser').textContent = `Welcome, ${session.email}`;

    // Show admin links if admin
    if (session.role === 'admin') {
        document.getElementById('adminLink').style.display = 'block';
        document.getElementById('adminLinkMobile').style.display = 'block';
    }

    // Load data
    loadCandidates();
    loadStats();
    loadComments();
});

// Toggle sidebar
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');

    sidebar.classList.toggle('open');
    mainContent.classList.toggle('sidebar-open');
}

// Load candidates (only approved ones)
function loadCandidates() {
    VotingSystem.Database.getCandidatesByStatus('approved').then(approvedCandidates => {
        // If no approved candidates, show default ones
        if (approvedCandidates.length === 0) {
            allCandidates = [{
                id: VotingSystem.Utils.generateId(),
                name: 'Candidate A',
                description: 'Focused on education reform and technological advancement in schools.',
                category: 'education',
                status: 'approved',
                votes: 0
            }, {
                id: VotingSystem.Utils.generateId(),
                name: 'Candidate B',
                description: 'Healthcare innovation and accessible medical services for all citizens.',
                category: 'healthcare',
                status: 'approved',
                votes: 0
            }, {
                id: VotingSystem.Utils.generateId(),
                name: 'Candidate C',
                description: 'Economic growth through sustainable business development and job creation.',
                category: 'economy',
                status: 'approved',
                votes: 0
            }, {
                id: VotingSystem.Utils.generateId(),
                name: 'Candidate D',
                description: 'Environmental protection and climate change mitigation strategies.',
                category: 'environment',
                status: 'approved',
                votes: 0
            }];


            // Add default candidates to database
            const promises = allCandidates.map(candidate => VotingSystem.Database.addCandidate(candidate));
            return Promise.all(promises).then(() => allCandidates);
        } else {
            allCandidates = approvedCandidates;
            return approvedCandidates;
        }
    }).then(candidates => {
        displayCandidates(candidates);
    }).catch(error => {
        console.error('Error loading candidates:', error);
        VotingSystem.Utils.showNotification('Failed to load candidates', 'error');
    });
    // Display candidates
    function displayCandidates(candidates) {
        const candidatesDiv = document.getElementById('candidates');
        candidatesDiv.innerHTML = '';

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
                <button class="btn" onclick="vote(${candidate.id})">Vote for ${candidate.name}</button>
                <button class="btn btn-secondary" onclick="showCandidateDetails(${candidate.id})">View Details</button>
            </div>
        `;

            candidatesDiv.appendChild(candidateCard);
        });
    }

    // Filter candidates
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

    // Vote for candidate
    function vote(candidateId) {
        const session = VotingSystem.Utils.getCurrentUser();

        // Check if user has already voted
        VotingSystem.Database.getAllByIndex('votes', 'userId', session.userId).then(existingVotes => {
            if (existingVotes.length > 0) {
                VotingSystem.Utils.showNotification('You have already voted!', 'warning');
                return;
            }

            // Create vote record
            const voteRecord = {
                id: VotingSystem.Utils.generateId(),
                userId: session.userId,
                candidateId: candidateId,
                timestamp: new Date().toISOString()
            };

            // Add vote to database
            return VotingSystem.Database.addVote(voteRecord);
        }).then(() => {
            // Log audit event
            VotingSystem.Utils.logAuditEvent('VOTE', session.userId, session.email, {
                candidateId
            });

            // Show notification
            VotingSystem.Utils.showBrowserNotification('Vote Recorded', 'Your vote has been successfully recorded!');
            VotingSystem.Utils.showNotification('Vote recorded successfully!', 'success');

            loadStats();
        }).catch(error => {
            console.error('Error recording vote:', error);
            VotingSystem.Utils.showNotification('Failed to record vote', 'error');
        });
    }

    // Show candidate details
    function showCandidateDetails(candidateId) {
        const candidate = allCandidates.find(c => c.id == candidateId);
        if (candidate) {
            alert(`${candidate.name}\n\nCategory: ${candidate.category}\n\n${candidate.description}`);
        }
    }

    // Suggest a candidate
    function suggestCandidate(event) {
        event.preventDefault();

        const name = document.getElementById('suggestedName').value.trim();
        const category = document.getElementById('suggestedCategory').value;
        const description = document.getElementById('suggestedDescription').value.trim();

        if (!name || !category || !description) {
            VotingSystem.Utils.showNotification('Please fill in all fields', 'warning');
            return;
        }

        const session = VotingSystem.Utils.getCurrentUser();

        const newSuggestion = {
            id: VotingSystem.Utils.generateId(),
            name: name,
            description: description,
            category: category,
            status: 'pending', // Pending admin approval
            suggestedBy: session.userId,
            suggestedByEmail: session.email,
            suggestedAt: new Date().toISOString(),
            votes: 0
        };

        // Add suggestion to database
        VotingSystem.Database.addCandidate(newSuggestion).then(() => {
            // Log audit event
            VotingSystem.Utils.logAuditEvent('CANDIDATE_SUGGESTION', session.userId, session.email, {
                candidateId: newSuggestion.id,
                candidateName: name
            });

            // Clear form
            document.getElementById('suggestedName').value = '';
            document.getElementById('suggestedCategory').value = '';
            document.getElementById('suggestedDescription').value = '';

            VotingSystem.Utils.showNotification('Candidate suggestion submitted for admin review!', 'success');
        }).catch(error => {
            console.error('Error submitting candidate suggestion:', error);
            VotingSystem.Utils.showNotification('Failed to submit suggestion', 'error');
        });
    }

    // Load statistics
    function loadStats() {
        Promise.all([
            VotingSystem.Database.getAllVotes(),
            VotingSystem.Database.getCandidatesByStatus('approved'),
            VotingSystem.Database.getAllUsers()
        ]).then(([votes, approvedCandidates, users]) => {
            const totalVotes = votes.length;
            const totalCandidates = approvedCandidates.length;
            const totalUsers = users.length;
            const participationRate = totalUsers > 0 ? Math.round((totalVotes / totalUsers) * 100) : 0;

            const statsDiv = document.getElementById('stats');
            statsDiv.innerHTML = `
            <div class="stat-card">
                <div class="stat-number">${totalVotes}</div>
                <div>Total Votes Cast</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${totalCandidates}</div>
                <div>Total Candidates</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${totalUsers}</div>
                <div>Registered Users</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${participationRate}%</div>
                <div>Participation Rate</div>
            </div>
        `;
        }).catch(error => {
            console.error('Error loading stats:', error);
            VotingSystem.Utils.showNotification('Failed to load statistics', 'error');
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
}