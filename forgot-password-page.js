// Forgot Password Page JavaScript - Voting System Password Recovery
document.addEventListener("DOMContentLoaded", function() {
    // Check if already authenticated
    if (VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../homepage/main.html';
        return;
    }

    // Focus on email input
    document.getElementById('email').focus();
});

// Handle forgot password form submission
function handleForgotPassword(event) {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();

    if (!email) {
        VotingSystem.Utils.showNotification('Please enter your email address', 'warning');
        return;
    }

    if (!VotingSystem.Utils.isValidEmail(email)) {
        VotingSystem.Utils.showNotification('Please enter a valid email address', 'warning');
        return;
    }

    // Get users from localStorage
    const users = JSON.parse(localStorage.getItem('users')) || [];

    // Check if user exists
    const user = users.find(u => u.email === email);
    if (!user) {
        VotingSystem.Utils.showNotification('No account found with this email address', 'error');
        return;
    }

    // In a real application, this would send a reset email
    // For demo purposes, we'll simulate the reset process

    // Generate a reset token (simulated)
    const resetToken = VotingSystem.Utils.generateId();
    const resetExpiry = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token (in real app, this would be in a database)
    const resetRequests = JSON.parse(localStorage.getItem('passwordResetRequests')) || [];
    resetRequests.push({
        email: email,
        token: resetToken,
        expiry: resetExpiry.toISOString(),
        used: false
    });
    localStorage.setItem('passwordResetRequests', JSON.stringify(resetRequests));

    // Log audit event
    VotingSystem.Utils.logAuditEvent('PASSWORD_RESET_REQUEST', user.id, user.email);

    // Show success message with simulated reset link
    VotingSystem.Utils.showNotification(
        'Password reset link sent! (Simulated) - In a real app, check your email.',
        'success'
    );

    // For demo purposes, show the reset token
    setTimeout(() => {
        alert(`Demo: Your reset token is: ${resetToken}\n\nIn a real application, this would be sent via email.`);
    }, 2000);
}

// Handle reset password form submission
function handleResetPassword(event) {
    event.preventDefault();

    const token = document.getElementById('resetToken').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!token || !newPassword || !confirmPassword) {
        VotingSystem.Utils.showNotification('Please fill in all fields', 'warning');
        return;
    }

    if (newPassword.length < 8) {
        VotingSystem.Utils.showNotification('Password must be at least 8 characters long', 'warning');
        return;
    }

    if (newPassword !== confirmPassword) {
        VotingSystem.Utils.showNotification('Passwords do not match', 'warning');
        return;
    }

    // Find reset request
    const resetRequests = JSON.parse(localStorage.getItem('passwordResetRequests')) || [];
    const resetRequest = resetRequests.find(r => r.token === token && !r.used);

    if (!resetRequest) {
        VotingSystem.Utils.showNotification('Invalid or expired reset token', 'error');
        return;
    }

    // Check if token is expired
    if (new Date() > new Date(resetRequest.expiry)) {
        VotingSystem.Utils.showNotification('Reset token has expired', 'error');
        return;
    }

    // Find user and update password
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userIndex = users.findIndex(u => u.email === resetRequest.email);

    if (userIndex === -1) {
        VotingSystem.Utils.showNotification('User not found', 'error');
        return;
    }

    // Update password
    users[userIndex].password = CryptoJS.SHA256(newPassword).toString();
    localStorage.setItem('users', JSON.stringify(users));

    // Mark reset request as used
    resetRequest.used = true;
    localStorage.setItem('passwordResetRequests', JSON.stringify(resetRequests));

    // Log audit event
    VotingSystem.Utils.logAuditEvent('PASSWORD_RESET', users[userIndex].id, users[userIndex].email);

    VotingSystem.Utils.showNotification('Password reset successfully! Please login with your new password.', 'success');

    // Redirect to login
    setTimeout(() => {
        window.location.href = '../login/login.page.html';
    }, 2000);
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

// Show reset password form
function showResetForm() {
    document.getElementById('forgotForm').style.display = 'none';
    document.getElementById('resetForm').style.display = 'block';
    document.getElementById('resetToken').focus();
}

// Show forgot password form
function showForgotForm() {
    document.getElementById('resetForm').style.display = 'none';
    document.getElementById('forgotForm').style.display = 'block';
    document.getElementById('email').focus();
}

// Go back to login
function goToLogin() {
    window.location.href = '../login/login.page.html';
}