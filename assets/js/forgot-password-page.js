// Forgot Password Page JavaScript - Voting System Password Recovery
document.addEventListener("DOMContentLoaded", function() {
    // Check if already authenticated
    if (VotingSystem.Utils.isAuthenticated()) {
        window.location.href = '../homepage/main.html';
        return;
    }

    const emailInput = document.getElementById('resetEmail');
    if (emailInput) {
        emailInput.focus();
    }

    const emailForm = document.getElementById('emailForm');
    const codeForm = document.getElementById('codeForm');
    if (emailForm) {
        emailForm.addEventListener('submit', handleForgotPassword);
    }
    if (codeForm) {
        codeForm.addEventListener('submit', handleResetPassword);
    }
});

// Handle forgot password form submission
function handleForgotPassword(event) {
    event.preventDefault();

    const email = document.getElementById('resetEmail').value.trim();

    if (!email) {
        VotingSystem.Utils.showNotification('Please enter your email address', 'warning');
        return;
    }

    if (!VotingSystem.Utils.isValidEmail(email)) {
        VotingSystem.Utils.showNotification('Please enter a valid email address', 'warning');
        return;
    }

    VotingSystem.Api.forgotPassword(email)
        .then(response => {
            VotingSystem.Utils.showNotification('Password reset link sent! Check your email.', 'success');
            if (response.resetToken) {
                alert(`Demo reset token: ${response.resetToken}`);
            }
            document.getElementById('emailStep').style.display = 'none';
            document.getElementById('codeStep').style.display = 'block';
        })
        .catch(error => {
            console.error('Forgot password error:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to send password reset token.', 'error');
        });
}

// Handle reset password form submission
function handleResetPassword(event) {
    event.preventDefault();

    const token = document.getElementById('resetCode').value.trim();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmNewPassword').value;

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

    VotingSystem.Api.resetPassword(token, newPassword)
        .then(() => {
            VotingSystem.Utils.showNotification('Password reset successfully! Please login with your new password.', 'success');
            setTimeout(() => {
                window.location.href = '../login/login.page.html';
            }, 2000);
        })
        .catch(error => {
            console.error('Reset password error:', error);
            VotingSystem.Utils.showNotification(error.message || 'Failed to reset password.', 'error');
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