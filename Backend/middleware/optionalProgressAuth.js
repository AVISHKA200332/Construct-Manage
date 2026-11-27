/**
 * Integration-Ready JWT Auth Middleware for Progress & Analytics Routes
 * ---------------------------------------------------------------------
 * - When an Authorization: Bearer <token> header is provided, verifies the JWT
 *   against JWT_SECRET and attaches the real User to req.user.
 * - When PROGRESS_REQUIRE_AUTH=true is set in Backend/.env, rejects
 *   unauthenticated requests with 401.
 * - Otherwise (standalone module testing without Member 1/Auth active),
 *   attaches a clearly marked demonstration user context so endpoints remain
 *   testable without blocking development.
 */

const jwt = require('jsonwebtoken');
const User = require('../Model/UserModel');

module.exports = async function optionalProgressAuth(req, res, next) {
  try {
    const authHeader = req.headers['authorization'] || req.headers['Authorization'];
    const requireAuth = String(process.env.PROGRESS_REQUIRE_AUTH || 'false').toLowerCase() === 'true';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const secret = process.env.JWT_SECRET || 'your-fallback-secret-key';
      const payload = jwt.verify(token, secret);
      const user = await User.findById(payload.userId).lean();
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not found for token' });
      }
      req.user = {
        _id: user._id,
        id: String(user._id),
        name: user.name,
        gmail: user.gmail,
        role: user.role,
        isDemoContext: false,
      };
      return next();
    }

    if (requireAuth) {
      return res.status(401).json({ success: false, message: 'Authorization token required' });
    }

    // Standalone demo context when no JWT is supplied during independent module testing
    req.user = {
      _id: null,
      id: 'demo-member4',
      name: 'Progress Module Reviewer',
      gmail: 'progress-demo@constructmanage.local',
      role: 'Project Manager',
      isDemoContext: true,
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
      error: err.message,
    });
  }
};
