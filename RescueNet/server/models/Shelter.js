const mongoose = require('mongoose');

const shelterSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Shelter name is required'], trim: true },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    contactNumber: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    availableBeds: { type: Number, required: true, min: 0 },
    facilities: [{ type: String, trim: true }],
    status: {
      type: String,
      enum: ['Open', 'Full', 'Closed'],
      default: 'Open',
    },
    isVerified: { type: Boolean, default: true },
    managedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

shelterSchema.index({ status: 1 });

module.exports = mongoose.model('Shelter', shelterSchema);
