const mongoose = require('mongoose');

const sosSchema = new mongoose.Schema(
  {
    citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emergencyType: {
      type: String,
      enum: ['Medical', 'Flood Rescue', 'Fire', 'Trapped', 'Evacuation', 'Food/Water', 'Other'],
      required: true,
    },
    description: { type: String, required: [true, 'Emergency description is required'], trim: true },
    contactNumber: { type: String, required: [true, 'Contact number is required'], trim: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      address: { type: String, default: '' },
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'High',
    },
    status: {
      type: String,
      enum: ['Pending', 'Assigned', 'In Progress', 'Resolved'],
      default: 'Pending',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedRole: { type: String, enum: ['volunteer', 'ngo', null], default: null },
    notes: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

sosSchema.index({ status: 1, priority: 1, createdAt: -1 });
sosSchema.index({ citizen: 1 });

module.exports = mongoose.model('SOS', sosSchema);
