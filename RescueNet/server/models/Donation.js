const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },
    donorName: { type: String, required: [true, 'Donor name is required'], trim: true },
    donationType: {
      type: String,
      enum: ['Monetary', 'Food', 'Water', 'Medicine', 'Clothing', 'Emergency Kits', 'Other'],
      required: true,
    },
    amount: { type: Number, default: 0, min: 0 },
    quantity: { type: String, trim: true, default: '' },
    unit: { type: String, trim: true, default: '' },
    donationDate: { type: Date, default: Date.now },
    distributionLocation: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Available', 'Partially Distributed', 'Distributed'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

donationSchema.index({ donationType: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Donation', donationSchema);
