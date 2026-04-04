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

    // Get user from database
    VotingSystem.Database.getUserByEmail(email).then(user => {
        if (!user) {
            VotingSystem.Utils.showNotification('User not found. Please check your email or register.', 'error');
            return;
        }

        // Verify password
        const hashedPassword = CryptoJS.SHA256(password).toString();
        if (hashedPassword !== user.password) {
            VotingSystem.Utils.showNotification('Invalid password', 'error');
            return;
        }

        // Create session
        const session = {
            id: VotingSystem.Utils.generateId(),
            userId: user.id,
            email: user.email,
            role: user.role || 'user',
            loginTime: new Date().toISOString(),
            // !expiresAt: new Date(Date.now() + CONFIG.SESSION_TIMEOUT).toISOString(),
            isActive: true
        };

        // Store session in database
        return VotingSystem.Database.addSession(session).then(() => {
            // Store session in localStorage for quick access
            localStorage.setItem('session', JSON.stringify(session));

            // Log audit event
            VotingSystem.Utils.logAuditEvent('LOGIN', user.id, user.email);

            VotingSystem.Utils.showNotification('Login successful!', 'success');

            // Redirect based on role
            setTimeout(() => {
                if (user.role === 'admin') {
                    window.location.href = '../homepage/admin.html';
                } else {
                    window.location.href = '../homepage/main.html';
                }
            }, 1000);
        });
    }).catch(error => {
        console.error('Login error:', error);
        VotingSystem.Utils.showNotification('Login failed. Please try again.', 'error');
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