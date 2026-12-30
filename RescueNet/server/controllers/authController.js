const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'rescuenet_dev_secret_key_2026', {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  location: user.location,
  skills: user.skills,
  availability: user.availability,
  organizationName: user.organizationName,
  registrationNumber: user.registrationNumber,
  description: user.description,
  isVerified: user.isVerified,
  isActive: user.isActive,
  preferredLanguage: user.preferredLanguage,
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      address,
      skills,
      organizationName,
      registrationNumber,
      description,
    } = req.body;

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!cleanName || !cleanEmail || !password || !cleanPhone) {
      return res.status(400).json({ message: 'Name, phone number, email, and password are required' });
    }

    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(cleanPhone)) {
      return res.status(400).json({ message: 'Phone number must be exactly 10 digits.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address (e.g., name@gmail.com)' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const normalizedRole = role === 'user' ? 'citizen' : role;
    const allowedRoles = ['citizen', 'volunteer', 'ngo', 'admin'];
    const assignedRole = allowedRoles.includes(normalizedRole) ? normalizedRole : 'citizen';

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered. Please sign in instead.' });
    }

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
      role: assignedRole,
      phone: cleanPhone,
      address: typeof address === 'string' ? address.trim() : '',
      skills: Array.isArray(skills) ? skills : skills ? skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
      organizationName: typeof organizationName === 'string' ? organizationName.trim() : '',
      registrationNumber: typeof registrationNumber === 'string' ? registrationNumber.trim() : '',
      description: typeof description === 'string' ? description.trim() : '',
      isVerified: assignedRole === 'citizen' || assignedRole === 'admin',
    });

    res.status(201).json({
      user: formatUser(user),
      token: generateToken(user._id),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact admin.' });
    }

    res.json({
      user: formatUser(user),
      token: generateToken(user._id),
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};

// @desc    Update current user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const fields = [
      'name',
      'phone',
      'address',
      'location',
      'availability',
      'organizationName',
      'registrationNumber',
      'description',
      'preferredLanguage',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    if (req.body.skills !== undefined) {
      user.skills = Array.isArray(req.body.skills)
        ? req.body.skills
        : String(req.body.skills)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (req.body.password && req.body.password.length >= 6) {
      user.password = req.body.password;
    }

    const updated = await user.save();
    res.json({ user: formatUser(updated) });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, updateProfile };
