const mongoose = require('mongoose');

const clinicSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Clinic name is required'],
      trim: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true,
    },
    departments: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    contactNumber: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    workingHours: {
      type: String,
      default: '9:00 AM – 5:00 PM',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    settings: {
      maxQueueSize: { type: Number, default: 100 },
      autoCallNext: { type: Boolean, default: false },
      waitAlertThreshold: { type: Number, default: 15 }, // minutes
      soundAlerts: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: false },
      smsAlerts: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Clinic', clinicSchema);
