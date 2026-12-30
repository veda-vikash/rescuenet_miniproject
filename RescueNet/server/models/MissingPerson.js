const mongoose = require('mongoose');

const missingPersonSchema = new mongoose.Schema(
  {
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: [true, 'Missing person name is required'], trim: true },
    age: { type: Number, required: true, min: 0, max: 130 },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    photoUrl: { type: String, default: '' },
    lastSeenLocation: { type: String, required: [true, 'Last seen location is required'], trim: true },
    location: {
      lat: { type: Number, default: 13.0827 },
      lng: { type: Number, default: 80.2707 },
    },
    lastSeenDate: { type: Date, required: true },
    description: { type: String, required: [true, 'Description is required'], trim: true },
    contactNumber: { type: String, required: true, trim: true },
    sightingNotes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Missing', 'Found', 'Closed'],
      default: 'Missing',
    },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

missingPersonSchema.index({ status: 1, isVerified: 1, createdAt: -1 });

module.exports = mongoose.model('MissingPerson', missingPersonSchema);
