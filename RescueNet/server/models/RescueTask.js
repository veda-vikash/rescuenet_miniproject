const mongoose = require('mongoose');

const rescueTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Task title is required'], trim: true },
    description: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'High',
    },
    assignedVolunteer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    workSource: {
      type: String,
      enum: ['ngo', 'admin', 'independent'],
      default: 'ngo',
    },
    relatedSOS: { type: mongoose.Schema.Types.ObjectId, ref: 'SOS', default: null },
    relatedAidRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'AidRequest', default: null },
    location: {
      lat: { type: Number, default: 13.0827 },
      lng: { type: Number, default: 80.2707 },
      address: { type: String, required: true, trim: true },
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'In Progress', 'Completed'],
      default: 'Pending',
    },
    progressNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

rescueTaskSchema.index({ assignedVolunteer: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('RescueTask', rescueTaskSchema);
