import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [liveEvents, setLiveEvents] = useState({ lastAlert: null, lastSOS: null, lastTask: null });

  useEffect(() => {
    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const newSocket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    setSocket(newSocket);

    newSocket.on('connect', () => {
      if (user) {
        newSocket.emit('join', { userId: user._id, role: user.role });
      }
    });

    newSocket.on('notification', (notif) => {
      const msg = `${notif.title}: ${notif.message}`;
      if (notif.type === 'sos' || notif.type === 'alert') {
        toast.error(msg, { toastId: notif._id });
      } else {
        toast.info(msg, { toastId: notif._id });
      }
    });

    newSocket.on('new_alert', (alert) => {
      setLiveEvents((prev) => ({ ...prev, lastAlert: alert }));
    });

    newSocket.on('new_sos', (sos) => {
      setLiveEvents((prev) => ({ ...prev, lastSOS: sos }));
    });

    newSocket.on('sos_updated', (sos) => {
      setLiveEvents((prev) => ({ ...prev, lastSOS: sos }));
    });

    newSocket.on('task_assigned', (task) => {
      setLiveEvents((prev) => ({ ...prev, lastTask: task }));
    });

    newSocket.on('task_updated', (task) => {
      setLiveEvents((prev) => ({ ...prev, lastTask: task }));
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user?._id, user?.role]);

  return (
    <SocketContext.Provider value={{ socket, liveEvents }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
