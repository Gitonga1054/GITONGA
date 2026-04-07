// Register Page JavaScript - Voting System User Registration
document.addEventListener("DOMContentLoaded", function() {
    // Check if already authenticated
    if (VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../homepage/main.html';
        return;
    }

    document.getElementById('email').focus();

    // Initialize positions for organizations
    const positionsList = document.getElementById('positionsList');
    if (positionsList) {
        addPositionField();
    }
});

// Update form fields based on user type
function updateFormFields() {
    const userType = document.querySelector('input[name="userType"]:checked').value;
    const descriptionGroup = document.getElementById('descriptionGroup');
    const positionsGroup = document.getElementById('positionsGroup');

    if (userType === 'organization') {
        descriptionGroup.style.display = 'block';
        positionsGroup.style.display = 'block';
    } else {
        descriptionGroup.style.display = 'none';
        positionsGroup.style.display = 'none';
    }
}

// Add position input field
function addPositionField() {
    const positionsList = document.getElementById('positionsList');
    const positionIndex = positionsList.children.length;

    const positionDiv = document.createElement('div');
    positionDiv.className = 'position-field';
    positionDiv.style.marginBottom = '10px';
    positionDiv.innerHTML = `
        <div style="display: flex; gap: 10px;">
            <input type="text" placeholder="Position name (e.g., President, Secretary)" class="form-input position-name" style="flex: 1;">
            <input type="text" placeholder="Description" class="form-input position-desc" style="flex: 1;">
            <button type="button" class="btn btn-danger" onclick="removePositionField(this)" style="padding: 0.5rem 1rem;">Remove</button>
        </div>
    `;
    positionsList.appendChild(positionDiv);
}

// Remove position input field
function removePositionField(btn) {
    btn.parentElement.parentElement.remove();
}

// Get positions from form
function getPositions() {
    const positionsList = document.getElementById('positionsList');
    const positions = [];

    positionsList.querySelectorAll('.position-field').forEach(field => {
        const name = field.querySelector('.position-name').value.trim();
        const desc = field.querySelector('.position-desc').value.trim();

        if (name) {
            positions.push({ name, description: desc });
        }
    });

    return positions;
}

// Handle registration form submission
function handleRegister(event) {
    event.preventDefault();

    const fullname = document.getElementById('fullname').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const role = document.getElementById('userrole').value;
    const termsAccepted = document.getElementById('terms').checked;
    const userType = document.querySelector('input[name="userType"]:checked').value;
    const description = document.getElementById('description').value.trim();

    // Validation
    if (!fullname || !email || !password || !confirmPassword) {
        VotingSystem.Utils.showNotification('Please fill in all fields', 'warning');
        return;
    }

    if (!VotingSystem.Utils.isValidEmail(email)) {
        VotingSystem.Utils.showNotification('Please enter a valid email address', 'warning');
        return;
    }

    if (password.length < 8) {
        VotingSystem.Utils.showNotification('Password must be at least 8 characters long', 'warning');
        return;
    }

    if (password !== confirmPassword) {
        VotingSystem.Utils.showNotification('Passwords do not match', 'warning');
        return;
    }

    if (!termsAccepted) {
        VotingSystem.Utils.showNotification('Please accept the terms and conditions', 'warning');
        return;
    }

    if (userType === 'organization') {
        if (!description) {
            VotingSystem.Utils.showNotification('Please provide an organization description', 'warning');
            return;
        }

        const positions = getPositions();
        if (positions.length === 0) {
            VotingSystem.Utils.showNotification('Please add at least one position', 'warning');
            return;
        }
    }

    // Register user
    VotingSystem.Api.request('/api/auth/register', {
        method: 'POST',
        body: { fullname, email, password, role, userType }
    }).then(response => {
        VotingSystem.Utils.showNotification('Registration successful!', 'success');

        // If organization, create organization and positions
        if (userType === 'organization') {
            handleOrganizationSetup(email, password, fullname, description).then(() => {
                setTimeout(() => {
                    window.location.href = '../login/login.page.html';
                }, 2000);
            });
        } else {
            setTimeout(() => {
                window.location.href = '../login/login.page.html';
            }, 2000);
        }
    }).catch(error => {
        console.error('Registration error:', error);
        VotingSystem.Utils.showNotification(error.message || 'Registration failed. Please try again.', 'error');
    });
}

// Handle organization setup in dashboard
async function handleOrganizationSetup(email, password, organizationName, description) {
    try {
        // Log in as organization
        const loginResponse = await VotingSystem.Api.request('/api/auth/login', {
            method: 'POST',
            body: { email, password }
        });

        if (loginResponse.session) {
            // You can redirect to org dashboard to add positions interactively
            // For now, we'll just set the session
            VotingSystem.Api.setSession(loginResponse.session);
        }
    } catch (error) {
        console.error('Organization setup error:', error);
    }
}

// Toggle password visibility
function togglePassword(inputId) {
    const passwordInput = document.getElementById(inputId);
    const toggleBtn = passwordInput.nextElementSibling;

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️';
    }
}

// Handle login link
function goToLogin() {
    window.location.href = '../login/login.page.html';
}

// Show terms and conditions
function showTerms() {
    alert('Terms and Conditions:\n\n1. You must be 18+ to vote\n2. One account per person\n3. Keep your login credentials secure\n4. Respect other users\n5. Organizations must provide accurate information\n6. Admin decisions are final\n\nBy registering, you agree to these terms.');
}