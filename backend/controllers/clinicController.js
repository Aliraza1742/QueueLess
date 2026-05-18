const Clinic = require('../models/Clinic');
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

/**
 * @route   GET /api/clinics
 * @desc    Get all active clinics (patient-facing, public)
 * @access  Public
 */
const getClinics = async (req, res, next) => {
  try {
    const clinics = await Clinic.find({ isActive: true })
      .select('name departments location')
      .sort({ createdAt: -1 });

    // Transform to match frontend expected shape:
    // { id, name, department, location }
    const formatted = clinics.map((c) => ({
      id: c._id,
      name: c.name,
      department: c.departments,
      location: c.location,
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/clinics/:id
 * @desc    Get a single clinic by ID
 * @access  Public
 */
const getClinicById = async (req, res, next) => {
  try {
    const clinic = await Clinic.findById(req.params.id);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: 'Clinic not found',
      });
    }

    // Patient-facing default response (public).
    // If a valid admin token is present *and* the admin owns the clinic,
    // return full clinic details for the admin dashboard settings page.
    let includeAdminFields = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const admin = await Admin.findById(decoded.id).select('_id');
        if (admin && String(clinic.admin) === String(admin._id)) {
          includeAdminFields = true;
        }
      } catch (_err) {
        includeAdminFields = false;
      }
    }

    if (includeAdminFields) {
      return res.json({
        success: true,
        data: {
          id: clinic._id,
          name: clinic.name,
          departments: clinic.departments,
          location: clinic.location,
          contactNumber: clinic.contactNumber,
          address: clinic.address,
          workingHours: clinic.workingHours,
          isActive: clinic.isActive,
          settings: clinic.settings,
        },
      });
    }

    return res.json({
      success: true,
      data: {
        id: clinic._id,
        name: clinic.name,
        department: clinic.departments,
        location: clinic.location,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/clinics/:id
 * @desc    Update clinic details (admin only)
 * @access  Private
 */
const updateClinic = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({
      _id: req.params.id,
      admin: req.admin._id,
    });

    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: 'Clinic not found or you are not authorized',
      });
    }

    const allowedFields = [
      'name',
      'departments',
      'location',
      'contactNumber',
      'address',
      'workingHours',
      'isActive',
      'settings',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        clinic[field] = req.body[field];
      }
    });

    await clinic.save();

    res.json({
      success: true,
      data: clinic,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getClinics, getClinicById, updateClinic };
