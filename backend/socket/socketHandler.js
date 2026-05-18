/**
 * Socket.IO event handler.
 * Each admin dashboard joins a room scoped to their clinic ID,
 * so real-time queue updates are broadcast only to the relevant clinic.
 */
const setupSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Admin joins their clinic's room for real-time updates
    socket.on('join:clinic', (clinicId) => {
      socket.join(`clinic_${clinicId}`);
      console.log(`📡 Socket ${socket.id} joined room clinic_${clinicId}`);
    });

    // Patient joins a room for their specific token
    socket.on('join:token', (tokenId) => {
      socket.join(`token_${tokenId}`);
      console.log(`📡 Socket ${socket.id} joined room token_${tokenId}`);
    });

    socket.on('leave:token', (tokenId) => {
      socket.leave(`token_${tokenId}`);
      console.log(`🔌 Socket ${socket.id} left room token_${tokenId}`);
    });

    // Admin leaves their clinic room
    socket.on('leave:clinic', (clinicId) => {
      socket.leave(`clinic_${clinicId}`);
      console.log(`🔌 Socket ${socket.id} left room clinic_${clinicId}`);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = setupSocket;
