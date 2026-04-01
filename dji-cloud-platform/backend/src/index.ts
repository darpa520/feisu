import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import http from 'http';
import { Server } from 'socket.io';

import { config } from './config';
import { AppDataSource } from './config/database';
import { redis } from './config/redis';
import { logger } from './utils/logger';
import { errorHandler, notFound } from './middleware/errorHandler';
import { authController } from './controllers/AuthController';
import { DJIMQTTService } from './services/DJIMQTTService';

// Import routes
import authRoutes from './routes/auth';
import deviceRoutes from './routes/devices';
import taskRoutes from './routes/tasks';
import flightLogRoutes from './routes/flight-logs';

const app = express();
const server = http.createServer(app);

// Socket.io for real-time updates
const io = new Server(server, {
  cors: {
    origin: config.cors.origin,
    credentials: true,
  },
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API routes
app.use(`${config.server.apiPrefix}/auth`, authRoutes);
app.use(`${config.server.apiPrefix}/devices`, deviceRoutes);
app.use(`${config.server.apiPrefix}/tasks`, taskRoutes);
app.use(`${config.server.apiPrefix}/flight-logs`, flightLogRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.server.nodeEnv,
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start application
const start = async () => {
  try {
    // Connect to database
    await AppDataSource.initialize();
    logger.info('Database connected successfully');

    // Connect to Redis
    await redis.connect();
    logger.info('Redis connected successfully');

    // Create default admin user if none exists
    await authController.createAdminIfNotExists();

    // Initialize DJI MQTT service
    DJIMQTTService.initialize(io);
    logger.info('DJI MQTT service initialized');

    // Start server
    server.listen(config.server.port, () => {
      logger.info(`Server running on port ${config.server.port}`);
      logger.info(`API available at http://localhost:${config.server.port}${config.server.apiPrefix}`);
    });
  } catch (error) {
    logger.error('Failed to start application:', error);
    process.exit(1);
  }
};

// Handle shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received, shutting down');
  DJIMQTTService.disconnect();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received, shutting down');
  DJIMQTTService.disconnect();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

start();
