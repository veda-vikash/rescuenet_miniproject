const mongoose = require('mongoose');

const aidRequestSchema = new mongoose.Schema(
  {
    citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: ['Food', 'Clothing', 'Shelter', 'Drinking Water', 'Medicine', 'Emergency Kits'],
      required: true,
    },
    quantity: { type: String, required: [true, 'Quantity is required'], trim: true },
    description: { type: String, required: true, trim: true },
    location: {
      lat: { type: Number, default: 13.0827 },
      lng: { type: Number, default: 80.2707 },
      address: { type: String, required: true, trim: true },
    },
    urgency: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    targetAudience: {
      type: String,
      enum: ['Both', 'NGO', 'Volunteer'],
      default: 'Both',
    },
    status: {
      type: String,
      enum: ['Pending', 'Assigned', 'In Transit', 'Delivered'],
      default: 'Pending',
    },
    workMode: {
      type: String,
      enum: ['unassigned', 'ngo_direct', 'ngo_allocated', 'volunteer_independent'],
      default: 'unassigned',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedVolunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    aiAnalysis: {
      priorityScore: { type: Number, default: 50 },
      recommendedUrgency: { type: String, default: 'Medium' },
      estimatedVolunteersNeeded: { type: Number, default: 1 },
      suggestedKit: [{ type: String }],
      triageSummary: { type: String, default: '' },
      pythonPowered: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

aidRequestSchema.index({ status: 1, urgency: 1, createdAt: -1 });
aidRequestSchema.index({ workMode: 1, assignedVolunteer: 1 });

module.exports = mongoose.model('AidRequest', aidRequestSchema);
