import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import roomRoutes from './routes/roomRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import cleaningRoutes from './routes/cleaningRoutes.js';
import pool, { ensureSchema } from './config/database.js';
import { initializeWebSocket } from './websocket/index.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Smart Hotel API is running',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Smart Hotel API is running',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/rooms', roomRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/services', serviceRoutes);
app.use('/api/v1/cleaning', cleaningRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message_ru: 'Маршрут не найден',
      message_en: 'Route not found',
      message_uz: 'Marshrut topilmadi'
    }
  });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message_ru: 'Внутренняя ошибка сервера',
      message_en: 'Internal server error',
      message_uz: 'Ichki server xatosi'
    }
  });
});

async function startServer() {
  try {
    await pool.query('SELECT 1');
    await ensureSchema();
    console.log('Database connected');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }

  initializeWebSocket(httpServer);
  httpServer.listen(Number(PORT), '0.0.0.0', () => {
    console.log('Server is running on port ' + PORT);
  });
}

startServer();

process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await pool.end();
  process.exit(0);
});
