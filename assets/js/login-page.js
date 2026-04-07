// Login Page JavaScript - Voting System Authentication
document.addEventListener("DOMContentLoaded", function() {
    // Check if already authenticated
    if (VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../homepage/main.html';
        return;
    }

    // Focus on email input
    document.getElementById('email').focus();
});

// Handle login form submission
function handleLogin(event) {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        VotingSystem.Utils.showNotification('Please fill in all fields', 'warning');
        return;
    }

    if (!VotingSystem.Utils.isValidEmail(email)) {
        VotingSystem.Utils.showNotification('Please enter a valid email address', 'warning');
        return;
    }

    VotingSystem.Api.login(email, password)
        .then(response => {
            VotingSystem.Api.setSession(response.session);
            VotingSystem.Utils.showNotification('Login successful!', 'success');

            setTimeout(() => {
                if (response.session.role === 'admin') {
                    window.location.href = '../homepage/admin.html';
                } else {
                    window.location.href = '../homepage/main.html';
                }
            }, 800);
        })
        .catch(error => {
            console.error('Login error:', error);
            VotingSystem.Utils.showNotification(error.message || 'Login failed. Please try again.', 'error');
        });
}

// Toggle password visibility
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.password-toggle');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️';
    }
}

// Handle forgot password
function handleForgotPassword() {
    const email = document.getElementById('email').value.trim();

    if (!email) {
        VotingSystem.Utils.showNotification('Please enter your email address first', 'warning');
        return;
    }

    if (!VotingSystem.Utils.isValidEmail(email)) {
        VotingSystem.Utils.showNotification('Please enter a valid email address', 'warning');
        return;
    }

    // In a real application, this would send a reset email
    VotingSystem.Utils.showNotification('Password reset link sent to your email (simulated)', 'info');

    // Log audit event
    VotingSystem.Utils.logAuditEvent('FORGOT_PASSWORD', null, email);
}

// Handle register link
function goToRegister() {
    window.location.href = '../pages/register.html';
}