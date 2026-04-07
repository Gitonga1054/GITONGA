// Register Page JavaScript - Voting System User Registration
document.addEventListener("DOMContentLoaded", function() {
    // Check if already authenticated
    if (VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../homepage/main.html';
        return;
    }

    // Check if admin role should be available
    checkAdminAvailability();

    // Focus on email input
    document.getElementById('email').focus();
});

// Check if admin role should be available (only if no admin exists yet)
function checkAdminAvailability() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const adminExists = users.some(user => user.role === 'admin');

    const roleSelect = document.getElementById('userrole');
    const roleGroup = roleSelect.closest('.form-group');

    if (adminExists) {
        // Hide admin option if admin already exists
        roleSelect.value = 'user';
        roleSelect.style.display = 'none';
        if (roleGroup) {
            roleGroup.style.display = 'none';
        }
    } else {
        // Show admin option if no admin exists yet
        roleSelect.style.display = 'block';
        if (roleGroup) {
            roleGroup.style.display = 'block';
        }
    }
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

    // Check if user already exists
    VotingSystem.Database.getUserByEmail(email).then(existingUser => {
        if (existingUser) {
            VotingSystem.Utils.showNotification('User with this email already exists', 'error');
            return;
        }

        // Check admin role availability
        return VotingSystem.Database.getAllByIndex('users', 'role', 'admin');
    }).then(admins => {
        if (role === 'admin' && admins.length > 0) {
            VotingSystem.Utils.showNotification('Admin role is not available. Only one admin can exist at a time.', 'error');
            return;
        }

        // Create new user
        const newUser = {
            id: VotingSystem.Utils.generateId(),
            fullname: fullname,
            email: email,
            password: CryptoJS.SHA256(password).toString(),
            role: role,
            createdAt: new Date().toISOString(),
            isActive: true
        };

        // Add user to database
        return VotingSystem.Database.addUser(newUser);
    }).then(() => {
        // Log audit event
        VotingSystem.Utils.logAuditEvent('REGISTER', null, email);

        VotingSystem.Utils.showNotification('Registration successful! Please login.', 'success');

        // Redirect to login
        setTimeout(() => {
            window.location.href = '../login/login.page.html';
        }, 2000);
    }).catch(error => {
        console.error('Registration error:', error);
        VotingSystem.Utils.showNotification('Registration failed. Please try again.', 'error');
    });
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
    alert('Terms and Conditions:\n\n1. You must be 18+ to vote\n2. One account per person\n3. Keep your login credentials secure\n4. Respect other users\n5. Admin decisions are final\n\nBy registering, you agree to these terms.');
}