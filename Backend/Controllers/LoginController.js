const User = require('../Model/UserModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { inferRoleFromEmail } = require('../utils/roleUtils');

// Demo accounts for rapid development and testing across all roles
const DEMO_ACCOUNTS = {
  'admin@gmail.com': { name: 'Demo Administrator', role: 'Admin' },
  'pm@gmail.com': { name: 'Demo Project Manager', role: 'Project Manager' },
  'supervisor@gmail.com': { name: 'Demo Site Supervisor', role: 'Site Supervisor' },
  'labor@gmail.com': { name: 'Demo Laborer', role: 'Labor' },
  'client@gmail.com': { name: 'Demo Client', role: 'Client' },
  'sitemanager@gmail.com': { name: 'Demo Site Manager', role: 'Site Manager' },
};

const VALID_DEMO_PASSWORDS = ['password123', 'admin123', '123456'];

// Login controller
exports.login = async (req, res) => {
  try {
    const { gmail, password } = req.body; // Changed from email to gmail
    if (!gmail || !password) {
      return res.status(400).json({ success: false, message: 'Gmail and password are required' });
    }

    const cleanEmail = String(gmail).toLowerCase().trim();
    const demoConfig = DEMO_ACCOUNTS[cleanEmail];

    // Check if database is offline/connecting (graceful dev fallback)
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1 && demoConfig && VALID_DEMO_PASSWORDS.includes(password)) {
      const token = jwt.sign(
        { userId: `demo-${demoConfig.role.toLowerCase().replace(/[^a-z0-9]/g, '-')}-001`, role: demoConfig.role },
        process.env.JWT_SECRET || 'your-fallback-secret-key',
        { expiresIn: '7d' }
      );
      return res.status(200).json({
        success: true,
        message: 'Offline dev login successful (MongoDB offline)',
        token,
        user: {
          _id: `demo-${demoConfig.role.toLowerCase().replace(/[^a-z0-9]/g, '-')}-001`,
          name: demoConfig.name,
          gmail: cleanEmail,
          role: demoConfig.role,
        },
      });
    }

    // Find user by gmail
    let user = await User.findOne({ gmail: cleanEmail });

    // Auto-provision demo account during development if it does not exist yet
    if (!user && demoConfig && VALID_DEMO_PASSWORDS.includes(password)) {
      user = new User({
        name: demoConfig.name,
        gmail: cleanEmail,
        password: password, // UserModel pre-save hook will hash this
        role: demoConfig.role,
      });
      await user.save();
    }

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid gmail or password' });
    }

    // Compare password directly
    let isMatch = await bcrypt.compare(password, user.password);

    // If demo account password mismatch, sync to the dev password for seamless testing
    if (!isMatch && demoConfig && VALID_DEMO_PASSWORDS.includes(password)) {
      user.password = password; // pre-save hook will re-hash
      await user.save();
      isMatch = true;
    }

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid gmail or password' });
    }
    // Auto-heal role if empty or legacy mismatch
    if (!user.role) {
      user.role = inferRoleFromEmail(user.gmail);
    }
    user.lastLogin = new Date();
    await user.save();
    user.addActivity('USER_LOGIN', { from: 'credentials' });
    // Generate JWT token
    const token = jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET || 'your-fallback-secret-key', { expiresIn: '7d' });
    res.status(200).json({
      success: true,
      message: 'Login successful',
      loginTime: new Date(),
      token,
      user: {
        _id: user._id,
        name: user.name,
        gmail: user.gmail, // Changed from email to gmail
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Login failed', error: err.message });
  }
};
