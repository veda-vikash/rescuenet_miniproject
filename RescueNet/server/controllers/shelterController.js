const Shelter = require('../models/Shelter');

// Haversine formula for distance in km
const getDistanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// @desc    Get shelters (optionally sorted by distance or filtered by search)
// @route   GET /api/shelters
// @access  Public
const getShelters = async (req, res, next) => {
  try {
    const { search, status, lat, lng } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { facilities: { $regex: search, $options: 'i' } },
      ];
    }

    let shelters = await Shelter.find(filter).sort({ createdAt: -1 }).lean();

    if (lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);
      if (!Number.isNaN(userLat) && !Number.isNaN(userLng)) {
        shelters = shelters
          .map((s) => ({
            ...s,
            distanceKm: Number(getDistanceKm(userLat, userLng, s.location.lat, s.location.lng).toFixed(2)),
          }))
          .sort((a, b) => a.distanceKm - b.distanceKm);
      }
    }

    res.json(shelters);
  } catch (err) {
    next(err);
  }
};

// @desc    Create shelter
// @route   POST /api/shelters
// @access  Private (Admin)
const createShelter = async (req, res, next) => {
  try {
    const { facilities } = req.body;
    const normalizedFacilities = Array.isArray(facilities)
      ? facilities
      : typeof facilities === 'string'
      ? facilities.split(',').map((f) => f.trim()).filter(Boolean)
      : [];

    const shelter = await Shelter.create({
      ...req.body,
      facilities: normalizedFacilities,
      managedBy: req.user._id,
    });
    res.status(201).json(shelter);
  } catch (err) {
    next(err);
  }
};

// @desc    Update shelter
// @route   PUT /api/shelters/:id
// @access  Private (Admin)
const updateShelter = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    if (typeof updateData.facilities === 'string') {
      updateData.facilities = updateData.facilities.split(',').map((f) => f.trim()).filter(Boolean);
    }

    const shelter = await Shelter.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!shelter) return res.status(404).json({ message: 'Shelter not found' });
    res.json(shelter);
  } catch (err) {
    next(err);
  }
};

// @desc    Delete shelter
// @route   DELETE /api/shelters/:id
// @access  Private (Admin)
const deleteShelter = async (req, res, next) => {
  try {
    const shelter = await Shelter.findById(req.params.id);
    if (!shelter) return res.status(404).json({ message: 'Shelter not found' });
    await shelter.deleteOne();
    res.json({ message: 'Shelter deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getShelters, createShelter, updateShelter, deleteShelter };
