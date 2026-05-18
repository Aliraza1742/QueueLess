const Admin = require('../models/Admin');
const Clinic = require('../models/Clinic');
const { generateToken } = require('../middleware/authMiddleware');

/**
 * @route   POST /api/admin/register
 * @desc    Register a new admin and auto-create their clinic
 * @access  Public
 */
const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, clinicName, hasDepartments, departments = [] } = req.body;

    // Check if admin already exists
    const existing = await Admin.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // Create admin
    const admin = await Admin.create({ name, email, password, clinicName });

    // Auto-create a clinic for this admin
    const normalizedDepartments = Array.isArray(departments)
      ? departments
          .map((d) => String(d).trim())
          .filter(Boolean)
      : [];

    const clinic = await Clinic.create({
      name: clinicName,
      admin: admin._id,
      departments: hasDepartments ? normalizedDepartments : [],
    });

    const token = generateToken(admin._id);

    res.status(201).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        clinicName: admin.clinicName,
        clinicId: clinic._id,
        role: admin.role,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/admin/login
 * @desc    Authenticate admin and return JWT
 * @access  Public
 */
const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find admin and include password for comparison
    const admin = await Admin.findOne({ email }).select('+password');
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Find the admin's clinic
    const clinic = await Clinic.findOne({ admin: admin._id });

    const token = generateToken(admin._id);

    res.json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        clinicName: admin.clinicName,
        clinicId: clinic?._id || null,
        role: admin.role,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/admin/me
 * @desc    Get current admin profile
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({ admin: req.admin._id });

    res.json({
      success: true,
      data: {
        id: req.admin._id,
        name: req.admin.name,
        email: req.admin.email,
        clinicName: req.admin.clinicName,
        clinicId: clinic?._id || null,
        role: req.admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerAdmin, loginAdmin, getMe };
