import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import dashboardRoutes from './routes/dashboard.js';
import screeningRoutes from './routes/screenings.js';
import adminRoutes from './routes/admin.js';
import { errorHandler } from './middleware/error.js';
import { checkInferenceServiceHealth } from './services/inferenceClient.js';

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

app.get('/api/health', async (_req, res) => {
  const ai = await checkInferenceServiceHealth();
  return res.json({
    ok: mongoose.connection.readyState === 1,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    ai
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/screenings', screeningRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
app.use(errorHandler);

export default app;
