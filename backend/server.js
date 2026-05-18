const express = require('express');
const http = require('http');
const os = require('os');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const setupSocket = require('./socket/socketHandler');

// Route imports
const adminRoutes = require('./routes/adminRoutes');
const clinicRoutes = require('./routes/clinicRoutes');
const queueRoutes = require('./routes/queueRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// ─── Initialize App ────────────────────────────────────────────────────────────
const app = express();
const server = http.createServer(app);

// ─── Socket.IO ─────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// Make io accessible from controllers via req.app.get('io')
app.set('io', io);

// Initialize socket event handlers
setupSocket(io);

// ─── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/admin', adminRoutes);
app.use('/api/clinics', clinicRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/notifications', notificationRoutes);

// Runtime info for mobile-friendly URLs during local development
app.get('/api/runtime-info', (req, res) => {
  const interfaces = os.networkInterfaces();
  let lanIp = null;

  for (const interfaceName of Object.keys(interfaces)) {
    for (const iface of interfaces[interfaceName] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        lanIp = iface.address;
        break;
      }
    }
    if (lanIp) break;
  }

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const frontendPort = new URL(clientUrl).port || '5173';

  res.json({
    success: true,
    data: {
      lanAppUrl: lanIp ? `http://${lanIp}:${frontendPort}` : null,
      localhostAppUrl: `http://localhost:${frontendPort}`,
    },
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'QueueLess API is running 🚀', timestamp: new Date() });
});

// ─── Error Handler (must be last) ──────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  server.on('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} is already in use. Stop the other backend instance and try again.`);
      process.exit(1);
    }
    console.error('❌ Server error:', err?.message || err);
    process.exit(1);
  });

  server.listen(PORT, () => {
    console.log(`\n🚀 QueueLess Backend running on port ${PORT}`);
    console.log(`📡 Socket.IO ready for connections`);
    console.log(`🌐 API: http://localhost:${PORT}/api/health\n`);
  });
};

startServer();
