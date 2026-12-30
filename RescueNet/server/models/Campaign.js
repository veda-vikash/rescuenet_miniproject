const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: [true, 'Campaign title is required'], trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    requiredResources: [{ type: String, trim: true }],
    targetAmount: { type: Number, required: true, min: 0 },
    raisedAmount: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    volunteers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['Active', 'Completed'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

campaignSchema.index({ status: 1, ngo: 1 });

module.exports = mongoose.model('Campaign', campaignSchema);
