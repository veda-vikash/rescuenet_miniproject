const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['citizen', 'volunteer', 'ngo', 'admin'],
      default: 'citizen',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      lat: { type: Number, default: 13.0827 },
      lng: { type: Number, default: 80.2707 },
      address: { type: String, default: '' },
    },
    // Volunteer-specific fields
    skills: [{ type: String, trim: true }],
    availability: {
      type: String,
      enum: ['available', 'busy', 'offline'],
      default: 'available',
    },
    // NGO-specific fields
    organizationName: { type: String, trim: true, default: '' },
    registrationNumber: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ta', 'hi'],
      default: 'en',
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, availability: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
