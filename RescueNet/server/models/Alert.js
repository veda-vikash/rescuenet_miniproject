const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    disasterType: {
      type: String,
      enum: ['Flood', 'Cyclone', 'Earthquake', 'Fire', 'Landslide', 'Tsunami', 'Heatwave', 'Other'],
      required: true,
    },
    title: { type: String, required: [true, 'Alert title is required'], trim: true },
    titleTa: { type: String, trim: true, default: '' },
    titleHi: { type: String, trim: true, default: '' },
    description: { type: String, required: [true, 'Description is required'] },
    descriptionTa: { type: String, default: '' },
    descriptionHi: { type: String, default: '' },
    affectedArea: { type: String, required: [true, 'Affected area is required'], trim: true },
    location: {
      lat: { type: Number, default: 13.0827 },
      lng: { type: Number, default: 80.2707 },
    },
    severity: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'High',
    },
    alertDate: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

alertSchema.index({ isActive: 1, severity: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
