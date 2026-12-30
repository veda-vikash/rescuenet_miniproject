require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const { Server } = require('socket.io');

const { connectDB, getDbStatus } = require('./config/db');
const { initSocket } = require('./socket/socketHandler');
const { seedIfEmpty } = require('./utils/seedData');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { checkPythonHealth } = require('./utils/pythonClient');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);
initSocket(io);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/api/health', async (req, res) => {
  const python = await checkPythonHealth();
  res.json({
    status: 'ok',
    service: 'RescueNet API',
    database: getDbStatus(),
    pythonApi: python,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/sos', require('./routes/sosRoutes'));
app.use('/api/alerts', require('./routes/alertRoutes'));
app.use('/api/shelters', require('./routes/shelterRoutes'));
app.use('/api/missing-persons', require('./routes/missingPersonRoutes'));
app.use('/api/aid-requests', require('./routes/aidRequestRoutes'));
app.use('/api/campaigns', require('./routes/campaignRoutes'));
app.use('/api/donations', require('./routes/donationRoutes'));
app.use('/api/tasks', require('./routes/rescueTaskRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/stats', require('./routes/statsRoutes'));
app.use('/api/python', require('./routes/pythonRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(async () => {
  await seedIfEmpty();
  server.listen(PORT, () => {
    console.log(`RescueNet Server running on port ${PORT}`);
  });
});
