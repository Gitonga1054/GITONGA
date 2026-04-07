/**
 * Voting System - Unified JavaScript
 * Common utilities and functions used across all pages
 */

// Global configuration
const CONFIG = {
    SESSION_TIMEOUT: 24 * 60 * 60, // 24 hours 
    MAX_LOGIN_ATTEMPTS: 5,
    LOCKOUT_DURATION: 15 * 60, // 15 minutes
    NOTIFICATION_TIMEOUT: 5000
};

// Utility functions
const Utils = {
    // Sanitize input to prevent XSS
    sanitizeInput: function(input) {
        if (typeof input !== 'string') return input;
        return input.replace(/[<>]/g, '').trim();
    },

    // Show notification
    showNotification: function(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type} fade-in`;
        notification.textContent = message;

        // Style the notification
        Object.assign(notification.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '1rem',
            borderRadius: '0.5rem',
            color: 'white',
            fontWeight: '500',
            zIndex: '10000',
            maxWidth: '300px',
            wordWrap: 'break-word'
        });

        // Set background color based on type
        const colors = {
            success: '#16a34a',
            error: '#dc2626',
            warning: '#d97706',
            info: '#16a34a'
        };
        notification.style.backgroundColor = colors[type] || colors.info;

        document.body.appendChild(notification);

        // Auto remove after timeout
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, CONFIG.NOTIFICATION_TIMEOUT);
    },

    // Generate random ID
    generateId: function() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Format date
    formatDate: function(date) {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Check if user is authenticated
    isAuthenticated: function() {
        const session = JSON.parse(localStorage.getItem('session') || 'null');
        if (!session) return false;

        // Check if session is expired
        if (new Date(session.expiresAt) < new Date()) {
            this.logout();
            return false;
        }

        return true;
    },

    // Get current user session
    getCurrentUser: function() {
        return JSON.parse(localStorage.getItem('session') || 'null');
    },

    // Logout user
    logout: function() {
        const session = this.getCurrentUser();
        if (session) {
            // Log logout event
            this.logAuditEvent('LOGOUT', session.userId, session.email);
        }

        localStorage.removeItem('session');
        window.location.href = '../login/login.page.html';
    },

    // Log audit event
    logAuditEvent: function(action, userId, email, details = {}) {
        const auditLog = JSON.parse(localStorage.getItem('auditLog') || '[]');
        auditLog.push({
            id: this.generateId(),
            action: action,
            userId: userId,
            email: email,
            timestamp: new Date().toISOString(),
            ip: 'localhost', // In production, get actual IP
            userAgent: navigator.userAgent,
            ...details
        });

        // Keep only last 1000 entries
        if (auditLog.length > 1000) {
            auditLog.splice(0, auditLog.length - 1000);
        }

        localStorage.setItem('auditLog', JSON.stringify(auditLog));
    },

    // Check password strength
    checkPasswordStrength: function(password) {
        let strength = 0;
        const checks = [
            password.length >= 8,
            /[a-z]/.test(password),
            /[A-Z]/.test(password),
            /[0-9]/.test(password),
            /[^A-Za-z0-9]/.test(password)
        ];

        strength = checks.filter(Boolean).length;
        return {
            score: strength,
            label: ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'][strength - 1] || 'Very Weak',
            color: ['#dc2626', '#d97706', '#d97706', '#16a34a', '#16a34a'][strength - 1] || '#dc2626'
        };
    },

    // Validate email format
    validateEmail: function(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Alias for backwards compatibility
    isValidEmail: function(email) {
        return this.validateEmail(email);
    },

    // Show loading state
    showLoading: function(element, text = 'Loading...') {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.innerHTML = `<div class="loading"></div> ${text}`;
            element.disabled = true;
        }
    },

    // Hide loading state
    hideLoading: function(element, originalText = '') {
        if (typeof element === 'string') {
            element = document.querySelector(element);
        }
        if (element) {
            element.innerHTML = originalText;
            element.disabled = false;
        }
    },

    // Export data as CSV
    exportToCSV: function(data, filename) {
        const csv = this.convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');

        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    },

    // Convert array of objects to CSV
    convertToCSV: function(data) {
        if (!data || !data.length) return '';

        const headers = Object.keys(data[0]);
        const csvRows = [];

        // Add headers
        csvRows.push(headers.join(','));

        // Add data rows
        data.forEach(row => {
            const values = headers.map(header => {
                const value = row[header] || '';
                // Escape quotes and wrap in quotes if contains comma or quote
                const stringValue = String(value);
                if (stringValue.includes(',') || stringValue.includes('"')) {
                    return `"${stringValue.replace(/"/g, '""')}"`;
                }
                return stringValue;
            });
            csvRows.push(values.join(','));
        });

        return csvRows.join('\n');
    },

    // Request notification permission
    requestNotificationPermission: function() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    },

    // Show browser notification
    showBrowserNotification: function(title, body, icon = '/favicon.ico') {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body, icon });
        }
    }
};

// Session management
const SessionManager = {
    // Check session on page load
    init: function() {
        // Check session every minute
        setInterval(() => {
            if (!Utils.isAuthenticated()) {
                Utils.showNotification('Session expired. Please login again.', 'warning');
                setTimeout(() => Utils.logout(), 2000);
            }
        }, 60000);

        // Update last activity
        document.addEventListener('click', () => this.updateLastActivity());
        document.addEventListener('keypress', () => this.updateLastActivity());
    },

    // Update last activity timestamp
    updateLastActivity: function() {
        const session = Utils.getCurrentUser();
        if (session) {
            session.lastActivity = new Date().toISOString();
            localStorage.setItem('session', JSON.stringify(session));
        }
    }
};

// Form validation
const FormValidator = {
    // Validate form fields
    validateField: function(field, rules = {}) {
        const value = field.value.trim();
        const errors = [];

        // Required validation
        if (rules.required && !value) {
            errors.push('This field is required');
        }

        // Email validation
        if (rules.email && value && !Utils.validateEmail(value)) {
            errors.push('Please enter a valid email address');
        }

        // Min length validation
        if (rules.minLength && value.length < rules.minLength) {
            errors.push(`Minimum ${rules.minLength} characters required`);
        }

        // Max length validation
        if (rules.maxLength && value.length > rules.maxLength) {
            errors.push(`Maximum ${rules.maxLength} characters allowed`);
        }

        // Pattern validation
        if (rules.pattern && value && !rules.pattern.test(value)) {
            errors.push(rules.patternMessage || 'Invalid format');
        }

        // Custom validation
        if (rules.custom && typeof rules.custom === 'function') {
            const customError = rules.custom(value);
            if (customError) errors.push(customError);
        }

        return errors;
    },

    // Validate entire form
    validateForm: function(form, rules) {
        const errors = {};
        let isValid = true;

        Object.keys(rules).forEach(fieldName => {
            const field = form.querySelector(`[name="${fieldName}"]`) || form.querySelector(`#${fieldName}`);
            if (field) {
                const fieldErrors = this.validateField(field, rules[fieldName]);
                if (fieldErrors.length > 0) {
                    errors[fieldName] = fieldErrors;
                    isValid = false;
                    this.showFieldError(field, fieldErrors[0]);
                } else {
                    this.clearFieldError(field);
                }
            }
        });

        return { isValid, errors };
    },

    // Show field error
    showFieldError: function(field, message) {
        this.clearFieldError(field);

        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.fontSize = '0.75rem';
        errorDiv.style.marginTop = '0.25rem';

        field.style.borderColor = '#dc2626';
        field.parentNode.insertBefore(errorDiv, field.nextSibling);
    },

    // Clear field error
    clearFieldError: function(field) {
        field.style.borderColor = '';

        const errorDiv = field.parentNode.querySelector('.error-message');
        if (errorDiv) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }
};

// Database management using IndexedDB
const Database = {
    db: null,
    dbName: 'VotingSystemDB',
    dbVersion: 1,

    // Initialize database
    init: function() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                console.error('Database error:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                console.log('Database initialized successfully');
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create object stores if they don't exist
                if (!db.objectStoreNames.contains('users')) {
                    const usersStore = db.createObjectStore('users', { keyPath: 'id' });
                    usersStore.createIndex('email', 'email', { unique: true });
                    usersStore.createIndex('role', 'role', { unique: false });
                }

                if (!db.objectStoreNames.contains('candidates')) {
                    const candidatesStore = db.createObjectStore('candidates', { keyPath: 'id' });
                    candidatesStore.createIndex('status', 'status', { unique: false });
                    candidatesStore.createIndex('category', 'category', { unique: false });
                }

                if (!db.objectStoreNames.contains('votes')) {
                    const votesStore = db.createObjectStore('votes', { keyPath: 'id' });
                    votesStore.createIndex('userId', 'userId', { unique: false });
                    votesStore.createIndex('candidateId', 'candidateId', { unique: false });
                }

                if (!db.objectStoreNames.contains('comments')) {
                    const commentsStore = db.createObjectStore('comments', { keyPath: 'id' });
                    commentsStore.createIndex('userId', 'userId', { unique: false });
                    commentsStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                if (!db.objectStoreNames.contains('auditLog')) {
                    const auditStore = db.createObjectStore('auditLog', { keyPath: 'id' });
                    auditStore.createIndex('action', 'action', { unique: false });
                    auditStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                if (!db.objectStoreNames.contains('sessions')) {
                    const sessionsStore = db.createObjectStore('sessions', { keyPath: 'id' });
                    sessionsStore.createIndex('userId', 'userId', { unique: false });
                    sessionsStore.createIndex('expiresAt', 'expiresAt', { unique: false });
                }

                if (!db.objectStoreNames.contains('systemSettings')) {
                    const settingsStore = db.createObjectStore('systemSettings', { keyPath: 'id' });
                }
            };
        });
    },

    // Generic CRUD operations
    add: function(storeName, data) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(data);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    get: function(storeName, id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    getAll: function(storeName) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    },

    update: function(storeName, data) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.put(data);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    delete: function(storeName, id) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    // Query by index
    getByIndex: function(storeName, indexName, value) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.get(value);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },

    getAllByIndex: function(storeName, indexName, value) {
        return new Promise((resolve, reject) => {
            if (!this.db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);

            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    },

    // User-specific operations
    addUser: function(user) {
        return this.add('users', user);
    },

    getUser: function(id) {
        return this.get('users', id);
    },

    getUserByEmail: function(email) {
        return this.getByIndex('users', 'email', email);
    },

    getAllUsers: function() {
        return this.getAll('users');
    },

    updateUser: function(user) {
        return this.update('users', user);
    },

    deleteUser: function(id) {
        return this.delete('users', id);
    },

    // Candidate operations
    addCandidate: function(candidate) {
        return this.add('candidates', candidate);
    },

    getCandidate: function(id) {
        return this.get('candidates', id);
    },

    getAllCandidates: function() {
        return this.getAll('candidates');
    },

    getCandidatesByStatus: function(status) {
        return this.getAllByIndex('candidates', 'status', status);
    },

    updateCandidate: function(candidate) {
        return this.update('candidates', candidate);
    },

    deleteCandidate: function(id) {
        return this.delete('candidates', id);
    },

    // Vote operations
    addVote: function(vote) {
        return this.add('votes', vote);
    },

    getVote: function(id) {
        return this.get('votes', id);
    },

    getAllVotes: function() {
        return this.getAll('votes');
    },

    getVotesByUser: function(userId) {
        return this.getAllByIndex('votes', 'userId', userId);
    },

    getVotesByCandidate: function(candidateId) {
        return this.getAllByIndex('votes', 'candidateId', candidateId);
    },

    deleteVote: function(id) {
        return this.delete('votes', id);
    },

    // Comment operations
    addComment: function(comment) {
        return this.add('comments', comment);
    },

    getComment: function(id) {
        return this.get('comments', id);
    },

    getAllComments: function() {
        return this.getAll('comments');
    },

    getCommentsByUser: function(userId) {
        return this.getAllByIndex('comments', 'userId', userId);
    },

    deleteComment: function(id) {
        return this.delete('comments', id);
    },

    // Audit log operations
    addAuditLog: function(log) {
        return this.add('auditLog', log);
    },

    getAllAuditLogs: function() {
        return this.getAll('auditLog');
    },

    // Session operations
    addSession: function(session) {
        return this.add('sessions', session);
    },

    getSession: function(id) {
        return this.get('sessions', id);
    },

    getAllSessions: function() {
        return this.getAll('sessions');
    },

    updateSession: function(session) {
        return this.update('sessions', session);
    },

    deleteSession: function(id) {
        return this.delete('sessions', id);
    },

    // System settings operations
    getSystemSettings: function() {
        return this.get('systemSettings', 'main').then(settings => {
            return settings || {
                id: 'main',
                votingOpen: true,
                allowRegistration: true,
                maxVotesPerUser: 1
            };
        });
    },

    updateSystemSettings: function(settings) {
        settings.id = 'main';
        return this.update('systemSettings', settings);
    },

    // Migration from localStorage (run once)
    migrateFromLocalStorage: async function() {
        try {
            // Migrate users
            const localUsers = JSON.parse(localStorage.getItem('users') || '[]');
            for (const user of localUsers) {
                try {
                    await this.addUser(user);
                } catch (e) {
                    // User might already exist, skip
                }
            }

            // Migrate candidates
            const localCandidates = JSON.parse(localStorage.getItem('candidates') || '[]');
            for (const candidate of localCandidates) {
                try {
                    await this.addCandidate(candidate);
                } catch (e) {
                    // Candidate might already exist, skip
                }
            }

            // Migrate votes
            const localVotes = JSON.parse(localStorage.getItem('votes') || '{}');
            for (const [userId, candidateId] of Object.entries(localVotes)) {
                const vote = {
                    id: Utils.generateId(),
                    userId: userId,
                    candidateId: candidateId,
                    timestamp: new Date().toISOString()
                };
                try {
                    await this.addVote(vote);
                } catch (e) {
                    // Vote might already exist, skip
                }
            }

            // Migrate comments
            const localComments = JSON.parse(localStorage.getItem('comments') || '[]');
            for (const comment of localComments) {
                try {
                    await this.addComment(comment);
                } catch (e) {
                    // Comment might already exist, skip
                }
            }

            // Migrate audit logs
            const localAuditLogs = JSON.parse(localStorage.getItem('auditLog') || '[]');
            for (const log of localAuditLogs) {
                try {
                    await this.addAuditLog(log);
                } catch (e) {
                    // Log might already exist, skip
                }
            }

            // Migrate system settings
            const localSettings = JSON.parse(localStorage.getItem('systemSettings') || 'null');
            if (localSettings) {
                try {
                    await this.updateSystemSettings(localSettings);
                } catch (e) {
                    // Settings might already exist, skip
                }
            }

            console.log('Migration from localStorage completed');
        } catch (error) {
            console.error('Migration failed:', error);
        }
    }
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize database
    Database.init().then(() => {
        // Migrate data from localStorage if needed
        return Database.migrateFromLocalStorage();
    }).then(() => {
        // Initialize session management
        SessionManager.init();

        // Request notification permission
        Utils.requestNotificationPermission();

        // Add loading animation styles if not present
        if (!document.querySelector('#loading-styles')) {
            const style = document.createElement('style');
            style.id = 'loading-styles';
            style.textContent = `
                @keyframes slideOut {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
                .notification {
                    margin-bottom: 0.5rem;
                }
            `;
            document.head.appendChild(style);
        }
    }).catch(error => {
        console.error('Database initialization failed:', error);
        // Fallback to localStorage if IndexedDB fails
        console.warn('Falling back to localStorage');
    });
});

// API wrapper for backend access
const Api = {
        baseUrl: window.location.protocol === 'file:' ? 'http://localhost:3000' : '',

        getToken: function() {
            const session = JSON.parse(localStorage.getItem('session') || 'null');
            return session ? session.token : null;
        },

        getSession: function() {
            return JSON.parse(localStorage.getItem('session') || 'null');
        },

        setSession: function(session) {
            localStorage.setItem('session', JSON.stringify(session));
        },

        clearSession: function() {
            localStorage.removeItem('session');
        },

        request: async function(endpoint, options = {}) {
            const headers = options.headers || {};
            headers['Content-Type'] = 'application/json';
            const token = this.getToken();
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                ...options,
                headers,
                body: options.body ? JSON.stringify(options.body) : undefined
            });

            if (response.status === 401) {
                this.clearSession();
            }

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || 'API request failed');
            }
            return data;
        },

        login: function(email, password) {
            return this.request('/api/auth/login', {
                method: 'POST',
                body: { email, password }
            });
        },

        register: function(fullname, email, password, role) {
            return this.request('/api/auth/register', {
                method: 'POST',
                body: { fullname, email, password, role }
            });
        },

        forgotPassword: function(email) {
            return this.request('/api/auth/forgot-password', {
                method: 'POST',
                body: { email }
            });
        },

        resetPassword: function(token, password) {
            return this.request('/api/auth/reset-password', {
                method: 'POST',
                body: { token, password }
            });
        },

        getMe: function() {
            return this.request('/api/auth/me', { method: 'GET' });
        },

        getUsers: function() {
            return this.request('/api/users', { method: 'GET' });
        },

        updateUserRole: function(id, role) {
            return this.request(`/api/users/${id}/role`, {
                method: 'PUT',
                body: { role }
            });
        },

        deleteUser: function(id) {
            return this.request(`/api/users/${id}`, { method: 'DELETE' });
        },

        getCandidates: function(status) {
                return this.request(`/api/candidates${status ? `?status=${encodeURIComponent(status)}` : ''}`, { method: 'GET' });
    },

    createCandidate: function(candidate) {
        return this.request('/api/candidates', {
            method: 'POST',
            body: candidate
        });
    },

    updateCandidate: function(id, update) {
        return this.request(`/api/candidates/${id}`, {
            method: 'PUT',
            body: update
        });
    },

    deleteCandidate: function(id) {
        return this.request(`/api/candidates/${id}`, { method: 'DELETE' });
    },

    getApplications: function(params = {}) {
        const query = Object.keys(params)
            .filter(key => params[key] !== undefined && params[key] !== null)
            .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
            .join('&');
        return this.request(`/api/applications${query ? `?${query}` : ''}`, { method: 'GET' });
    },

    createApplication: function(positionId, statement) {
        return this.request('/api/applications', {
            method: 'POST',
            body: { positionId, statement }
        });
    },

    reviewApplication: function(id, status) {
        return this.request(`/api/applications/${id}/status`, {
            method: 'PUT',
            body: { status }
        });
    },

    getPositionVotes: function(positionId) {
        return this.request(`/api/position-votes?positionId=${encodeURIComponent(positionId)}`, { method: 'GET' });
    },

    createPositionVote: function(positionId, applicationId) {
        return this.request('/api/position-votes', {
            method: 'POST',
            body: { positionId, applicationId }
        });
    },

    getVotes: function(mine = false) {
        return this.request(`/api/votes${mine ? '?mine=true' : ''}`, { method: 'GET' });
    },

    createVote: function(candidateId) {
        return this.request('/api/votes', {
            method: 'POST',
            body: { candidateId }
        });
    },

    getAuditLog: function() {
        return this.request('/api/audit', { method: 'GET' });
    },

    getMyAuditLog: function() {
        return this.request('/api/audit/me', { method: 'GET' });
    },

    changePassword: function(currentPassword, newPassword) {
        return this.request('/api/auth/change-password', {
            method: 'PUT',
            body: { currentPassword, newPassword }
        });
    },

    deleteAccount: function() {
        return this.request('/api/auth/delete-account', { method: 'DELETE' });
    },

    getStats: function() {
        return this.request('/api/stats', { method: 'GET' });
    },

    getComments: function() {
        return this.request('/api/comments', { method: 'GET' });
    },

    postComment: function(comment) {
        return this.request('/api/comments', {
            method: 'POST',
            body: { comment }
        });
    },

    deleteComment: function(id) {
        return this.request(`/api/comments/${id}`, { method: 'DELETE' });
    },

    getSettings: function() {
        return this.request('/api/settings', { method: 'GET' });
    },

    updateSettings: function(settings) {
        return this.request('/api/settings', {
            method: 'PUT',
            body: settings
        });
    }
};

// Export for use in other scripts
window.VotingSystem = {
    Utils,
    SessionManager,
    FormValidator,
    Database,
    Api,
    CONFIG
};