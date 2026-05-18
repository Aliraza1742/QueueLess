const Token = require('../models/Token');
const Clinic = require('../models/Clinic');
const pushService = require('../services/pushService');

const emitQueueEvent = (req, { clinicId, tokenId, type, data = {} }) => {
  const io = req.app.get('io');
  if (!io) return;

  const payload = {
    type,
    clinicId: String(clinicId),
    tokenId: tokenId ? String(tokenId) : null,
    timestamp: new Date().toISOString(),
    ...data,
  };

  io.to(`clinic_${clinicId}`).emit('queue:updated', payload);
  if (tokenId) {
    io.to(`token_${tokenId}`).emit('queue:updated', payload);
  }
};

/**
 * @route   POST /api/queue/join
 * @desc    Patient joins a clinic queue — generates a new token
 * @access  Public
 */
const joinQueue = async (req, res, next) => {
  try {
    const { name, phone, clinicId } = req.body;

    // Validate clinic exists
    const clinic = await Clinic.findById(clinicId);
    if (!clinic) {
      return res.status(404).json({
        success: false,
        message: 'Clinic not found',
      });
    }

    // Check max queue size
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const activeCount = await Token.countDocuments({
      clinic: clinicId,
      createdAt: { $gte: todayStart },
      status: { $in: ['waiting', 'calling'] },
    });

    if (activeCount >= clinic.settings.maxQueueSize) {
      return res.status(400).json({
        success: false,
        message: 'Queue is currently full. Please try again later.',
      });
    }

    // Generate next token number
    const tokenNumber = await Token.getNextTokenNumber(clinicId);

    const selectedDepartment =
      req.body.department || clinic.departments?.[0] || '';

    const token = await Token.create({
      tokenNumber,
      patientName: name,
      patientPhone: phone,
      department: selectedDepartment,
      clinic: clinicId,
    });

    // Calculate estimated wait (rough: 5 min per person ahead)
    const peopleAhead = await Token.countDocuments({
      clinic: clinicId,
      createdAt: { $gte: todayStart },
      status: 'waiting',
      tokenNumber: { $lt: tokenNumber },
    });

    const estimatedMinutes = peopleAhead * 5;
    const estimatedWaitTime =
      estimatedMinutes < 5
        ? '< 5 mins'
        : `${estimatedMinutes} mins`;

    const result = {
      tokenId: token._id,
      tokenNumber: token.tokenNumber,
      estimatedWaitTime,
      peopleAhead,
      clinicName: clinic.name,
      department: token.department,
      timestamp: token.createdAt,
    };

    emitQueueEvent(req, {
      clinicId,
      tokenId: token._id,
      type: 'token_created',
      data: {
        token: {
          id: token._id,
          number: token.tokenNumber,
          name: token.patientName,
          dept: token.department,
          status: token.status,
        },
      },
    });

    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/queue/status/:tokenId
 * @desc    Get live queue status for a specific token
 * @access  Public
 */
const getQueueStatus = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.tokenId).populate(
      'clinic',
      'name'
    );

    if (!token) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    // Get the currently serving token for this clinic today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const currentlyServing = await Token.findOne({
      clinic: token.clinic._id,
      createdAt: { $gte: todayStart },
      status: 'calling',
    }).sort({ tokenNumber: 1 });

    const currentServing = currentlyServing
      ? currentlyServing.tokenNumber
      : 0;

    const peopleAhead = await Token.countDocuments({
      clinic: token.clinic._id,
      createdAt: { $gte: todayStart },
      status: 'waiting',
      tokenNumber: { $lt: token.tokenNumber },
    });

    res.json({
      success: true,
      data: {
        tokenId: token._id,
        tokenNumber: token.tokenNumber,
        status: token.status,
        currentServing,
        peopleAhead,
        clinicName: token.clinic.name,
        estimatedWaitTime: `${peopleAhead * 5} mins`,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/queue/tokens/:clinicId
 * @desc    Get all today's tokens for a clinic (admin live queue view)
 * @access  Private
 */
const getClinicTokens = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({
      _id: req.params.clinicId,
      admin: req.admin._id,
    }).select('_id');
    if (!clinic) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to access this clinic queue',
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const tokens = await Token.find({
      clinic: req.params.clinicId,
      createdAt: { $gte: todayStart },
      status: { $in: ['waiting', 'calling'] },
    }).sort({ tokenNumber: 1 });

    const formatted = tokens.map((t) => ({
      id: t._id,
      number: t.tokenNumber,
      name: t.patientName,
      phone: t.patientPhone,
      time: t.createdAt.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      dept: t.department,
      status: t.status,
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/queue/call/:tokenId
 * @desc    Call the next patient (changes status to 'calling')
 * @access  Private
 */
const callToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.tokenId);
    if (!token) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    const clinic = await Clinic.findOne({
      _id: token.clinic,
      admin: req.admin._id,
    }).select('_id');
    if (!clinic) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this token',
      });
    }

    // Mark any currently-calling token for this clinic as completed
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    await Token.updateMany(
      {
        clinic: token.clinic,
        createdAt: { $gte: todayStart },
        status: 'calling',
      },
      { status: 'completed', completedAt: new Date() }
    );

    // Set this token to calling
    token.status = 'calling';
    token.calledAt = new Date();
    await token.save();

    emitQueueEvent(req, {
      clinicId: token.clinic,
      tokenId: token._id,
      type: 'token_called',
      data: {
        tokenNumber: token.tokenNumber,
      },
    });

    // Send web-push notifications to any stored subscriptions for this token
    try {
      const subs = await pushService.getSubscriptionsForToken(token._id);
      if (subs && subs.length) {
        const payload = {
          title: 'QueueLess: It\'s your turn',
          body: `Your token #${token.tokenNumber} is being called. Please proceed to the counter.`,
          data: { tokenId: String(token._id), clinicId: String(token.clinic) },
        };
        for (const s of subs) {
          const subscription = {
            endpoint: s.endpoint,
            keys: { p256dh: s.keys.p256dh, auth: s.keys.auth },
          };
          // fire-and-forget
          pushService.sendPush(subscription, payload).catch(() => {});
        }
      }
    } catch (err) {
      // log and continue
      console.error('Failed to send push notifications:', err?.message || err);
    }

    res.json({ success: true, data: { id: token._id, status: token.status } });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/queue/:tokenId
 * @desc    Remove / cancel a token from the queue
 * @access  Private
 */
const removeToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.tokenId);
    if (!token) {
      return res.status(404).json({
        success: false,
        message: 'Token not found',
      });
    }

    const clinic = await Clinic.findOne({
      _id: token.clinic,
      admin: req.admin._id,
    }).select('_id');
    if (!clinic) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to remove this token',
      });
    }

    const clinicId = token.clinic;
    await Token.findByIdAndDelete(req.params.tokenId);

    emitQueueEvent(req, {
      clinicId,
      tokenId: req.params.tokenId,
      type: 'token_removed',
    });

    res.json({ success: true, message: 'Token removed' });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/queue/history/:clinicId
 * @desc    Get aggregated queue history for the past 7 days
 * @access  Private
 */
const getQueueHistory = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({
      _id: req.params.clinicId,
      admin: req.admin._id,
    }).select('_id');
    if (!clinic) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this clinic history',
      });
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const history = await Token.aggregate([
      {
        $match: {
          clinic: require('mongoose').Types.ObjectId.createFromHexString(
            req.params.clinicId
          ),
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          tokens: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          avgWaitMs: {
            $avg: {
              $cond: [
                { $and: [{ $ne: ['$calledAt', null] }] },
                { $subtract: ['$calledAt', '$createdAt'] },
                null,
              ],
            },
          },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const formatted = history.map((day) => {
      const avgWaitMinutes = day.avgWaitMs
        ? Math.round(day.avgWaitMs / 60000)
        : 0;

      // Determine display date
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000)
        .toISOString()
        .split('T')[0];

      let displayDate = day._id;
      if (day._id === today) displayDate = 'Today';
      else if (day._id === yesterday) displayDate = 'Yesterday';

      return {
        id: day._id,
        date: displayDate,
        tokens: day.tokens,
        avgWait: `${avgWaitMinutes}m`,
        peakHour: '--', // Could be computed with another aggregation stage
        resolved: day.resolved,
      };
    });

    // Compute summary stats
    const totalServed = formatted.reduce((s, d) => s + d.resolved, 0);
    const totalTokens = formatted.reduce((s, d) => s + d.tokens, 0);
    const avgWaitAll =
      formatted.length > 0
        ? Math.round(
            formatted.reduce(
              (s, d) => s + parseInt(d.avgWait) || 0,
              0
            ) / formatted.length
          )
        : 0;

    const resolutionRate =
      totalTokens > 0
        ? Math.round((totalServed / totalTokens) * 100)
        : 0;

    res.json({
      success: true,
      data: {
        summary: {
          totalServed,
          avgWait: `${avgWaitAll}m`,
          resolutionRate: `${resolutionRate}%`,
          activeDays: formatted.length,
        },
        days: formatted,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/queue/reset/:clinicId
 * @desc    Reset today's queue for a clinic by cancelling active tokens
 * @access  Private
 */
const resetQueue = async (req, res, next) => {
  try {
    const clinic = await Clinic.findOne({
      _id: req.params.clinicId,
      admin: req.admin._id,
    }).select('_id');
    if (!clinic) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to reset this clinic queue',
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const result = await Token.updateMany(
      {
        clinic: req.params.clinicId,
        createdAt: { $gte: todayStart },
        status: { $in: ['waiting', 'calling'] },
      },
      { status: 'cancelled', completedAt: new Date() }
    );

    emitQueueEvent(req, {
      clinicId: req.params.clinicId,
      type: 'queue_reset',
      data: { cancelledTokens: result.modifiedCount || 0 },
    });

    res.json({
      success: true,
      data: { cancelledTokens: result.modifiedCount || 0 },
      message: 'Queue reset completed',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  joinQueue,
  getQueueStatus,
  getClinicTokens,
  callToken,
  removeToken,
  getQueueHistory,
  resetQueue,
};
