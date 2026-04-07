require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const SESSION_DURATION_SECONDS = 24 * 60 * 60;
const MONGODB_URI = process.env.MONGODB_URI;

if (!JWT_SECRET) {
    console.error('Missing JWT_SECRET in environment. Set JWT_SECRET in .env before starting the server.');
    process.exit(1);
}

if (!MONGODB_URI) {
    console.error('Missing MONGODB_URI in environment. Set MONGODB_URI in .env before starting the server.');
    process.exit(1);
}

mongoose.connect(MONGODB_URI).then(() => {
    console.log('Connected to MongoDB Atlas');
}).catch((err) => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
});

const userSchema = new mongoose.Schema({
    _id: String,
    fullname: String,
    email: { type: String, unique: true, lowercase: true },
    passwordHash: String,
    role: String,
    userType: { type: String, enum: ['voter', 'organization'], default: 'voter' },
    organizationId: String,
    createdAt: Date,
    isActive: { type: Boolean, default: true }
});

const candidateSchema = new mongoose.Schema({
    _id: String,
    name: String,
    description: String,
    category: String,
    status: String,
    suggestedBy: String,
    suggestedByEmail: String,
    suggestedAt: Date,
    createdAt: Date
});

const voteSchema = new mongoose.Schema({
    _id: String,
    userId: String,
    candidateId: String,
    timestamp: Date
});

const commentSchema = new mongoose.Schema({
    _id: String,
    userId: String,
    comment: String,
    timestamp: Date
});

const auditLogSchema = new mongoose.Schema({
    _id: String,
    action: String,
    userId: String,
    email: String,
    timestamp: Date,
    ip: String,
    userAgent: String,
    details: mongoose.Schema.Types.Mixed
});

const systemSettingsSchema = new mongoose.Schema({
    _id: String,
    votingOpen: Boolean,
    allowRegistration: Boolean,
    maxVotesPerUser: Number
});

const passwordResetSchema = new mongoose.Schema({
    token: { type: String, unique: true },
    email: String,
    expiry: Date,
    used: { type: Boolean, default: false }
});

const organizationSchema = new mongoose.Schema({
    _id: String,
    organizationName: String,
    email: { type: String, unique: true, lowercase: true },
    description: String,
    createdAt: Date,
    createdBy: String,
    isActive: { type: Boolean, default: true }
});

const positionSchema = new mongoose.Schema({
    _id: String,
    organizationId: String,
    positionName: String,
    description: String,
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    createdAt: Date
});

const positionVoteSchema = new mongoose.Schema({
    _id: String,
    positionId: String,
    applicationId: String,
    voterId: String,
    candidateId: String,
    candidateName: String,
    timestamp: Date
});

const applicationSchema = new mongoose.Schema({
    _id: String,
    positionId: String,
    organizationId: String,
    applicantId: String,
    applicantName: String,
    applicantEmail: String,
    statement: String,
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    appliedAt: Date,
    reviewedAt: Date
});

const User = mongoose.model('User', userSchema, 'users');
const Candidate = mongoose.model('Candidate', candidateSchema, 'candidates');
const Vote = mongoose.model('Vote', voteSchema, 'votes');
const Comment = mongoose.model('Comment', commentSchema, 'comments');
const AuditLog = mongoose.model('AuditLog', auditLogSchema, 'auditLog');
const SystemSettings = mongoose.model('SystemSettings', systemSettingsSchema, 'systemSettings');
const PasswordReset = mongoose.model('PasswordReset', passwordResetSchema, 'passwordResets');
const Organization = mongoose.model('Organization', organizationSchema, 'organizations');
const Position = mongoose.model('Position', positionSchema, 'positions');
const PositionVote = mongoose.model('PositionVote', positionVoteSchema, 'positionVotes');
const Application = mongoose.model('Application', applicationSchema, 'applications');

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
}

function mapUserRow(user) {
    if (!user) return null;
    return {
        id: user._id,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        isActive: user.isActive
    };
}

function mapCandidateRow(candidate) {
    if (!candidate) return null;
    return {
        id: candidate._id,
        name: candidate.name,
        description: candidate.description,
        category: candidate.category,
        status: candidate.status,
        suggestedBy: candidate.suggestedBy,
        suggestedByEmail: candidate.suggestedByEmail,
        suggestedAt: candidate.suggestedAt,
        createdAt: candidate.createdAt
    };
}

function mapVoteRow(vote) {
    if (!vote) return null;
    return {
        id: vote._id,
        userId: vote.userId,
        candidateId: vote.candidateId,
        timestamp: vote.timestamp
    };
}

function mapAuditRow(log) {
    if (!log) return null;
    return {
        id: log._id,
        action: log.action,
        userId: log.userId,
        email: log.email,
        timestamp: log.timestamp,
        ip: log.ip,
        userAgent: log.userAgent,
        details: log.details || {}
    };
}

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    jwt.verify(token, JWT_SECRET, (err, payload) => {
        if (err) {
            return res.status(401).json({ error: 'Invalid or expired token' });
        }
        req.user = payload;
        next();
    });
}

function adminMiddleware(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin privileges required' });
    }
    next();
}

async function logAudit(action, userId, email, req, details = {}) {
    try {
        await AuditLog.create({
            _id: generateId(),
            action,
            userId,
            email,
            timestamp: new Date(),
            ip: req.ip,
            userAgent: req.headers['user-agent'] || '',
            details
        });
    } catch (err) {
        console.error('Failed to log audit event:', err);
    }
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

async function ensureSystemSettings() {
    const existing = await SystemSettings.findById('main');
    if (!existing) {
        await SystemSettings.create({
            _id: 'main',
            votingOpen: true,
            allowRegistration: true,
            maxVotesPerUser: 1
        });
    }
}

async function seedDefaultCandidates() {
    // No default candidates are seeded for the organization-based application workflow.
    return;
}

app.post('/api/auth/register', async(req, res) => {
    try {
        const { fullname, email, password, role, userType } = req.body;
        if (!fullname || !email || !password || !role) {
            return res.status(400).json({ error: 'fullname, email, password, and role are required' });
        }

        const settings = await SystemSettings.findById('main');
        if (!settings || !settings.allowRegistration) {
            return res.status(403).json({ error: 'Registration is currently disabled' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({ error: 'Email already registered' });
        }

        if (role === 'admin') {
            const existingAdmin = await User.findOne({ role: 'admin' });
            if (existingAdmin) {
                return res.status(403).json({ error: 'Admin account already exists' });
            }
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const userTypeVal = userType === 'organization' ? 'organization' : 'voter';

        await User.create({
            _id: generateId(),
            fullname: fullname.trim(),
            email: normalizedEmail,
            passwordHash,
            role: role === 'admin' ? 'admin' : 'user',
            userType: userTypeVal,
            createdAt: new Date(),
            isActive: true
        });

        await logAudit('REGISTER', normalizedEmail, normalizedEmail, req, { userType: userTypeVal });
        res.status(201).json({ message: 'Registration successful', userType: userTypeVal });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', async(req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'email and password are required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const userRow = await User.findOne({ email: normalizedEmail });
        if (!userRow) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const validPassword = await bcrypt.compare(password, userRow.passwordHash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        if (!userRow.isActive) {
            return res.status(403).json({ error: 'Account is deactivated' });
        }

        const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000);
        const token = jwt.sign({ userId: userRow._id, email: userRow.email, role: userRow.role }, JWT_SECRET, { expiresIn: SESSION_DURATION_SECONDS });

        await logAudit('LOGIN', userRow._id, userRow.email, req);
        res.json({
            session: {
                id: generateId(),
                userId: userRow._id,
                email: userRow.email,
                role: userRow.role,
                loginTime: new Date(),
                expiresAt,
                token
            },
            user: mapUserRow(userRow)
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

app.get('/api/auth/me', authMiddleware, async(req, res) => {
    try {
        const userRow = await User.findById(req.user.userId);
        if (!userRow) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user: mapUserRow(userRow) });
    } catch (error) {
        console.error('Auth me error:', error);
        res.status(500).json({ error: 'Failed to retrieve user profile' });
    }
});

app.post('/api/auth/forgot-password', async(req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const userRow = await User.findOne({ email: normalizedEmail });
        if (!userRow) {
            return res.status(404).json({ error: 'No account found with that email' });
        }

        const token = generateId() + generateId();
        const expiry = new Date(Date.now() + 60 * 60 * 1000);
        await PasswordReset.findOneAndUpdate({ email: normalizedEmail }, { token, expiry, used: false }, { upsert: true });

        await logAudit('PASSWORD_RESET_REQUEST', userRow._id, userRow.email, req);
        res.json({ message: 'Password reset initiated', resetToken: token });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({ error: 'Failed to initiate password reset' });
    }
});

app.post('/api/auth/reset-password', async(req, res) => {
    try {
        const { token, password } = req.body;
        if (!token || !password) {
            return res.status(400).json({ error: 'Token and new password are required' });
        }

        const resetRow = await PasswordReset.findOne({ token });
        if (!resetRow || resetRow.used || resetRow.expiry < new Date()) {
            return res.status(400).json({ error: 'Invalid or expired reset token' });
        }

        const userRow = await User.findOne({ email: resetRow.email });
        if (!userRow) {
            return res.status(404).json({ error: 'User not found' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        await User.findByIdAndUpdate(userRow._id, { passwordHash });
        await PasswordReset.findOneAndUpdate({ token }, { used: true });

        await logAudit('PASSWORD_RESET', userRow._id, userRow.email, req);
        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

app.put('/api/auth/change-password', authMiddleware, async(req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ error: 'Current password and new password are required' });
        }

        const userRow = await User.findById(req.user.userId);
        if (!userRow) {
            return res.status(404).json({ error: 'User not found' });
        }

        const valid = await bcrypt.compare(currentPassword, userRow.passwordHash);
        if (!valid) {
            return res.status(401).json({ error: 'Current password is incorrect' });
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);
        await User.findByIdAndUpdate(req.user.userId, { passwordHash });

        await logAudit('PASSWORD_CHANGE', req.user.userId, req.user.email, req);
        res.json({ message: 'Password changed successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ error: 'Failed to change password' });
    }
});

app.delete('/api/auth/delete-account', authMiddleware, async(req, res) => {
    try {
        const userId = req.user.userId;
        const userRow = await User.findById(userId);
        if (!userRow) {
            return res.status(404).json({ error: 'User not found' });
        }

        await Vote.deleteMany({ userId });
        await Comment.deleteMany({ userId });
        await User.findByIdAndDelete(userId);

        await logAudit('ACCOUNT_DELETED', userId, userRow.email, req);
        res.json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({ error: 'Failed to delete account' });
    }
});

// Organization endpoints
app.get('/api/organizations', async(req, res) => {
    try {
        const search = req.query.search || '';
        const filter = search ? { organizationName: { $regex: search, $options: 'i' }, isActive: true } : { isActive: true };
        const orgs = await Organization.find(filter).sort({ createdAt: -1 });
        res.json({ organizations: orgs });
    } catch (error) {
        console.error('Get organizations error:', error);
        res.status(500).json({ error: 'Failed to load organizations' });
    }
});

app.get('/api/organizations/:id', async(req, res) => {
    try {
        const org = await Organization.findById(req.params.id);
        if (!org) return res.status(404).json({ error: 'Organization not found' });
        res.json({ organization: org });
    } catch (error) {
        console.error('Get organization error:', error);
        res.status(500).json({ error: 'Failed to load organization' });
    }
});

app.post('/api/organizations', authMiddleware, async(req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.userType !== 'organization') {
            return res.status(403).json({ error: 'Only organizations can create positions' });
        }

        const { organizationName, description } = req.body;
        if (!organizationName || !description) {
            return res.status(400).json({ error: 'organizationName and description are required' });
        }

        const existing = await Organization.findOne({ email: req.user.email });
        if (existing) {
            return res.status(409).json({ error: 'Organization already registered' });
        }

        const org = await Organization.create({
            _id: req.user.userId,
            organizationName: organizationName.trim(),
            email: req.user.email,
            description: description.trim(),
            createdBy: req.user.userId,
            createdAt: new Date(),
            isActive: true
        });

        await logAudit('ORG_CREATED', req.user.userId, req.user.email, req, { organizationName });
        res.status(201).json({ organization: org });
    } catch (error) {
        console.error('Create organization error:', error);
        res.status(500).json({ error: 'Failed to create organization' });
    }
});

// Position endpoints
app.post('/api/positions', authMiddleware, async(req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.userType !== 'organization') {
            return res.status(403).json({ error: 'Only organizations can create positions' });
        }

        const { positionName, description } = req.body;
        if (!positionName) {
            return res.status(400).json({ error: 'positionName is required' });
        }

        const position = await Position.create({
            _id: generateId(),
            organizationId: req.user.userId,
            positionName: positionName.trim(),
            description: description || '',
            status: 'open',
            createdAt: new Date()
        });

        await logAudit('POSITION_CREATED', req.user.userId, req.user.email, req, { positionName, organizationId: req.user.userId });
        res.status(201).json({ position });
    } catch (error) {
        console.error('Create position error:', error);
        res.status(500).json({ error: 'Failed to create position' });
    }
});

app.get('/api/positions', authMiddleware, async(req, res) => {
    try {
        const organizationId = req.query.organizationId;
        if (!organizationId) {
            return res.status(400).json({ error: 'organizationId is required' });
        }

        const positions = await Position.find({ organizationId, status: 'open' }).sort({ createdAt: -1 });
        res.json({ positions });
    } catch (error) {
        console.error('Get positions error:', error);
        res.status(500).json({ error: 'Failed to load positions' });
    }
});

app.get('/api/positions/:id', async(req, res) => {
    try {
        const position = await Position.findById(req.params.id);
        if (!position) return res.status(404).json({ error: 'Position not found' });
        res.json({ position });
    } catch (error) {
        console.error('Get position error:', error);
        res.status(500).json({ error: 'Failed to load position' });
    }
});

app.get('/api/applications', authMiddleware, async(req, res) => {
    try {
        const { positionId, organizationId, applicantId, status } = req.query;
        const filter = {};

        if (positionId) filter.positionId = positionId;
        if (organizationId) filter.organizationId = organizationId;
        if (applicantId) filter.applicantId = applicantId;
        if (status) filter.status = status;

        const applications = await Application.find(filter).sort({ appliedAt: -1 });
        res.json({ applications });
    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({ error: 'Failed to load applications' });
    }
});

app.post('/api/applications', authMiddleware, async(req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.userType !== 'voter') {
            return res.status(403).json({ error: 'Only voters may apply to positions' });
        }

        const { positionId, statement } = req.body;
        if (!positionId) {
            return res.status(400).json({ error: 'positionId is required' });
        }

        const position = await Position.findById(positionId);
        if (!position || position.status !== 'open') {
            return res.status(404).json({ error: 'Position not found or not open for applications' });
        }

        const organization = await Organization.findById(position.organizationId);
        if (!organization) {
            return res.status(404).json({ error: 'Organization not found for this position' });
        }

        const existingApplication = await Application.findOne({ positionId, applicantId: user._id });
        if (existingApplication) {
            return res.status(400).json({ error: 'You have already applied to this position' });
        }

        const application = await Application.create({
            _id: generateId(),
            positionId,
            organizationId: organization._id,
            applicantId: user._id,
            applicantName: user.fullname,
            applicantEmail: user.email,
            statement: statement ? statement.trim() : '',
            status: 'pending',
            appliedAt: new Date()
        });

        await logAudit('APPLICATION_SUBMITTED', req.user.userId, req.user.email, req, { positionId, organizationId: organization._id });
        res.status(201).json({ application });
    } catch (error) {
        console.error('Create application error:', error);
        res.status(500).json({ error: 'Failed to submit application' });
    }
});

app.put('/api/applications/:id/status', authMiddleware, async(req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.userType !== 'organization') {
            return res.status(403).json({ error: 'Only organizations may review applications' });
        }

        const { status } = req.body;
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Status must be approved or rejected' });
        }

        const application = await Application.findById(req.params.id);
        if (!application) {
            return res.status(404).json({ error: 'Application not found' });
        }

        const position = await Position.findById(application.positionId);
        if (!position || position.organizationId !== req.user.userId) {
            return res.status(403).json({ error: 'Not authorized to review this application' });
        }

        application.status = status;
        application.reviewedAt = new Date();
        await application.save();

        await logAudit('APPLICATION_REVIEWED', req.user.userId, req.user.email, req, { applicationId: application._id, status });
        res.json({ application });
    } catch (error) {
        console.error('Review application error:', error);
        res.status(500).json({ error: 'Failed to review application' });
    }
});

app.get('/api/position-votes', authMiddleware, async(req, res) => {
    try {
        const { positionId } = req.query;
        if (!positionId) {
            return res.status(400).json({ error: 'positionId query parameter is required' });
        }

        const votes = await PositionVote.find({ positionId }).sort({ timestamp: -1 });
        res.json({ votes });
    } catch (error) {
        console.error('Get position votes error:', error);
        res.status(500).json({ error: 'Failed to load position votes' });
    }
});

app.post('/api/position-votes', authMiddleware, async(req, res) => {
    try {
        const { positionId, applicationId } = req.body;
        if (!positionId || !applicationId) {
            return res.status(400).json({ error: 'positionId and applicationId are required' });
        }

        const position = await Position.findById(positionId);
        if (!position || position.status !== 'open') {
            return res.status(404).json({ error: 'Position not found or voting is closed' });
        }

        const application = await Application.findById(applicationId);
        if (!application || application.positionId !== positionId || application.status !== 'approved') {
            return res.status(400).json({ error: 'Candidate application is not approved for this position' });
        }

        if (application.applicantId === req.user.userId) {
            return res.status(400).json({ error: 'You cannot vote for yourself' });
        }

        const existingVote = await PositionVote.findOne({ positionId, voterId: req.user.userId });
        if (existingVote) {
            return res.status(400).json({ error: 'You have already voted for this position' });
        }

        const vote = await PositionVote.create({
            _id: generateId(),
            positionId,
            applicationId,
            voterId: req.user.userId,
            candidateId: application.applicantId,
            candidateName: application.applicantName,
            timestamp: new Date()
        });

        await logAudit('POSITION_VOTE', req.user.userId, req.user.email, req, { positionId, applicationId });
        res.status(201).json({ vote });
    } catch (error) {
        console.error('Position vote error:', error);
        res.status(500).json({ error: 'Failed to record vote' });
    }
});

app.get('/api/audit/me', authMiddleware, async(req, res) => {
    try {
        const rows = await AuditLog.find({ userId: req.user.userId }).sort({ timestamp: -1 }).limit(10);
        res.json({ auditLog: rows.map(mapAuditRow) });
    } catch (error) {
        console.error('Get own audit error:', error);
        res.status(500).json({ error: 'Failed to load activity log' });
    }
});

app.get('/api/users', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const rows = await User.find().sort({ createdAt: 1 });
        res.json({ users: rows.map(mapUserRow) });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to load users' });
    }
});

app.put('/api/users/:id/role', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const userId = req.params.id;
        const { role } = req.body;
        if (!role) {
            return res.status(400).json({ error: 'Role is required' });
        }

        const userRow = await User.findById(userId);
        if (!userRow) {
            return res.status(404).json({ error: 'User not found' });
        }

        userRow.role = role;
        await userRow.save();

        await logAudit('USER_ROLE_CHANGED', req.user.userId, req.user.email, req, { targetUserId: userId, newRole: role });
        res.json({ message: 'User role updated' });
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

app.delete('/api/users/:id', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const userId = req.params.id;
        const existing = await User.findById(userId);
        if (!existing) {
            return res.status(404).json({ error: 'User not found' });
        }

        await Vote.deleteMany({ userId });
        await Comment.deleteMany({ userId });
        await User.findByIdAndDelete(userId);

        await logAudit('USER_DELETED', req.user.userId, req.user.email, req, { deletedUserId: userId });
        res.json({ message: 'User deleted' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

app.get('/api/candidates', authMiddleware, async(req, res) => {
    try {
        const status = req.query.status;
        const filter = status ? { status } : {};
        const rows = await Candidate.find(filter).sort({ createdAt: -1 });
        res.json({ candidates: rows.map(mapCandidateRow) });
    } catch (error) {
        console.error('Get candidates error:', error);
        res.status(500).json({ error: 'Failed to load candidates' });
    }
});

app.post('/api/candidates', authMiddleware, async(req, res) => {
    try {
        const { name, description, category, status } = req.body;
        if (!name || !description || !category) {
            return res.status(400).json({ error: 'name, description, and category are required' });
        }

        const candidate = await Candidate.create({
            _id: generateId(),
            name: name.trim(),
            description: description.trim(),
            category: category.trim(),
            status: req.user.role === 'admin' && status === 'approved' ? 'approved' : 'pending',
            suggestedBy: req.user.userId,
            suggestedByEmail: req.user.email,
            suggestedAt: new Date(),
            createdAt: new Date()
        });

        await logAudit('CANDIDATE_CREATED', req.user.userId, req.user.email, req, { candidateId: candidate._id, status: candidate.status });
        res.status(201).json({ candidate: mapCandidateRow(candidate) });
    } catch (error) {
        console.error('Create candidate error:', error);
        res.status(500).json({ error: 'Failed to create candidate' });
    }
});

app.put('/api/candidates/:id', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const candidateId = req.params.id;
        const { name, description, category, status } = req.body;
        const existing = await Candidate.findById(candidateId);
        if (!existing) {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        existing.name = name || existing.name;
        existing.description = description || existing.description;
        existing.category = category || existing.category;
        existing.status = status || existing.status;
        await existing.save();

        await logAudit('CANDIDATE_UPDATED', req.user.userId, req.user.email, req, { candidateId });
        res.json({ message: 'Candidate updated' });
    } catch (error) {
        console.error('Update candidate error:', error);
        res.status(500).json({ error: 'Failed to update candidate' });
    }
});

app.delete('/api/candidates/:id', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const candidateId = req.params.id;
        const existing = await Candidate.findById(candidateId);
        if (!existing) {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        await Vote.deleteMany({ candidateId });
        await Candidate.findByIdAndDelete(candidateId);

        await logAudit('CANDIDATE_DELETED', req.user.userId, req.user.email, req, { candidateId });
        res.json({ message: 'Candidate deleted' });
    } catch (error) {
        console.error('Delete candidate error:', error);
        res.status(500).json({ error: 'Failed to delete candidate' });
    }
});

app.get('/api/votes', authMiddleware, async(req, res) => {
    try {
        const mine = req.query.mine === 'true';
        let rows;
        if (mine) {
            rows = await Vote.find({ userId: req.user.userId }).sort({ timestamp: -1 });
        } else if (req.user.role === 'admin') {
            rows = await Vote.find().sort({ timestamp: -1 });
        } else {
            return res.status(403).json({ error: 'Forbidden' });
        }
        res.json({ votes: rows.map(mapVoteRow) });
    } catch (error) {
        console.error('Get votes error:', error);
        res.status(500).json({ error: 'Failed to load votes' });
    }
});

app.post('/api/votes', authMiddleware, async(req, res) => {
    try {
        const { candidateId } = req.body;
        if (!candidateId) {
            return res.status(400).json({ error: 'candidateId is required' });
        }

        const settings = await SystemSettings.findById('main');
        const maxVotes = settings ? settings.maxVotesPerUser || 1 : 1;
        const existingVotes = await Vote.countDocuments({ userId: req.user.userId });
        if (existingVotes >= maxVotes) {
            return res.status(400).json({ error: 'Vote limit reached' });
        }

        const candidate = await Candidate.findById(candidateId);
        if (!candidate || candidate.status !== 'approved') {
            return res.status(404).json({ error: 'Candidate not available for voting' });
        }

        const existingVote = await Vote.findOne({ userId: req.user.userId, candidateId });
        if (existingVote) {
            return res.status(400).json({ error: 'You have already voted for this candidate' });
        }

        const vote = await Vote.create({
            _id: generateId(),
            userId: req.user.userId,
            candidateId,
            timestamp: new Date()
        });

        await logAudit('VOTE', req.user.userId, req.user.email, req, { candidateId });
        res.status(201).json({ vote: mapVoteRow(vote) });
    } catch (error) {
        console.error('Create vote error:', error);
        res.status(500).json({ error: 'Failed to record vote' });
    }
});

app.get('/api/comments', authMiddleware, async(req, res) => {
    try {
        const rows = await Comment.find().sort({ timestamp: -1 });
        res.json({ comments: rows });
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ error: 'Failed to load comments' });
    }
});

app.get('/api/stats', authMiddleware, async(req, res) => {
    try {
        const totalVoters = await User.countDocuments({ userType: 'voter' });
        const totalOrganizations = await Organization.countDocuments({ isActive: true });
        const totalOpenPositions = await Position.countDocuments({ status: 'open' });
        const totalPositionVotes = await PositionVote.countDocuments();
        const distinctVoters = await PositionVote.distinct('voterId');
        const totalComments = await Comment.countDocuments();
        const participationRate = totalVoters > 0 ? Math.round((distinctVoters.length / totalVoters) * 100) : 0;

        res.json({
            totalVoters,
            totalOrganizations,
            totalOpenPositions,
            totalPositionVotes,
            totalComments,
            participationRate
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Failed to load stats' });
    }
});

app.post('/api/comments', authMiddleware, async(req, res) => {
    try {
        const { comment } = req.body;
        if (!comment) {
            return res.status(400).json({ error: 'Comment text is required' });
        }

        const commentRow = await Comment.create({
            _id: generateId(),
            userId: req.user.userId,
            comment: comment.trim(),
            timestamp: new Date()
        });

        await logAudit('COMMENT_POSTED', req.user.userId, req.user.email, req, { commentId: commentRow._id });
        res.status(201).json({ comment: commentRow });
    } catch (error) {
        console.error('Post comment error:', error);
        res.status(500).json({ error: 'Failed to post comment' });
    }
});

app.delete('/api/comments/:id', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const commentId = req.params.id;
        const existing = await Comment.findById(commentId);
        if (!existing) {
            return res.status(404).json({ error: 'Comment not found' });
        }

        await Comment.findByIdAndDelete(commentId);
        await logAudit('COMMENT_DELETED', req.user.userId, req.user.email, req, { commentId });
        res.json({ message: 'Comment deleted' });
    } catch (error) {
        console.error('Delete comment error:', error);
        res.status(500).json({ error: 'Failed to delete comment' });
    }
});

app.get('/api/audit', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const rows = await AuditLog.find().sort({ timestamp: -1 }).limit(1000);
        res.json({ auditLog: rows.map(mapAuditRow) });
    } catch (error) {
        console.error('Get audit error:', error);
        res.status(500).json({ error: 'Failed to load audit log' });
    }
});

app.get('/api/settings', authMiddleware, async(req, res) => {
    try {
        const settings = await SystemSettings.findById('main');
        if (!settings) {
            return res.status(404).json({ error: 'Settings not found' });
        }
        res.json({
            votingOpen: settings.votingOpen,
            allowRegistration: settings.allowRegistration,
            maxVotesPerUser: settings.maxVotesPerUser
        });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ error: 'Failed to load settings' });
    }
});

app.put('/api/settings', authMiddleware, adminMiddleware, async(req, res) => {
    try {
        const { votingOpen, allowRegistration, maxVotesPerUser } = req.body;
        const current = await SystemSettings.findById('main');
        if (!current) {
            return res.status(404).json({ error: 'Settings not found' });
        }

        current.votingOpen = Boolean(votingOpen);
        current.allowRegistration = Boolean(allowRegistration);
        current.maxVotesPerUser = Number(maxVotesPerUser) || 1;
        await current.save();

        await logAudit('SETTINGS_UPDATED', req.user.userId, req.user.email, req, { votingOpen, allowRegistration, maxVotesPerUser });
        res.json({ message: 'Settings updated' });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ error: 'Failed to update settings' });
    }
});

app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

async function initialize() {
    await ensureSystemSettings();
    await seedDefaultCandidates();
    app.listen(PORT, () => {
        console.log(`Server listening on http://localhost:${PORT}`);
    });
}

initialize().catch((err) => {
    console.error('Initialization failed:', err);
    process.exit(1);
});