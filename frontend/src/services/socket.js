import { io } from 'socket.io-client';

let socketInstance = null;

const getSocketBaseUrl = () => {
  const explicitApi = import.meta.env.VITE_API_URL;
  if (explicitApi) {
    return explicitApi.replace(/\/api\/?$/, '').replace(/\/$/, '');
  }
  return window.location.origin;
};

export const getSocket = () => {
  if (!socketInstance) {
    socketInstance = io(getSocketBaseUrl(), {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });
  }
  return socketInstance;
};

export const joinClinicRoom = (clinicId) => {
  if (!clinicId) return;
  const socket = getSocket();
  socket.emit('join:clinic', clinicId);
};

export const leaveClinicRoom = (clinicId) => {
  if (!clinicId) return;
  const socket = getSocket();
  socket.emit('leave:clinic', clinicId);
};

export const joinTokenRoom = (tokenId) => {
  if (!tokenId) return;
  const socket = getSocket();
  socket.emit('join:token', tokenId);
};

export const leaveTokenRoom = (tokenId) => {
  if (!tokenId) return;
  const socket = getSocket();
  socket.emit('leave:token', tokenId);
};
