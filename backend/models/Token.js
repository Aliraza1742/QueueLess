const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: Number,
      required: true,
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    patientPhone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    department: {
      type: String,
      default: '',
    },
    clinic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'calling', 'completed', 'cancelled'],
      default: 'waiting',
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Auto-generate token number per clinic per day
tokenSchema.statics.getNextTokenNumber = async function (clinicId) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const lastToken = await this.findOne({
    clinic: clinicId,
    createdAt: { $gte: todayStart },
  }).sort({ tokenNumber: -1 });

  return lastToken ? lastToken.tokenNumber + 1 : 1;
};

module.exports = mongoose.model('Token', tokenSchema);
