const initSocket = (io) => {
  io.on('connection', (socket) => {
    socket.on('join', ({ userId, role }) => {
      if (userId) socket.join(`user_${userId}`);
      if (role) socket.join(`role_${role}`);
      socket.join('all_users');
    });

    socket.on('disconnect', () => {
      // client disconnected
    });
  });
};

module.exports = { initSocket };
