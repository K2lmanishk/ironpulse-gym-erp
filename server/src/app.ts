import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { openApiSpec } from './docs/openapi';

import authRoutes from './routes/auth.routes';
import dashboardRoutes from './routes/dashboard.routes';
import membersRoutes from './routes/members.routes';
import attendanceRoutes from './routes/attendance.routes';
import engagementRoutes from './routes/engagement.routes';
import settingsRoutes from './routes/settings.routes';
import portalRoutes from './routes/portal.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : [env.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173', 'https://gymerp-7bb23.web.app', 'https://gymerp-7bb23.firebaseapp.com'],
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'IronPulse Gym ERP API', timestamp: new Date().toISOString() });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/engagement', engagementRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/portal', portalRoutes);

// Serve built client in production if present
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    res.status(404).json({ error: 'API endpoint not found.' });
    return;
  }
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use(errorHandler);

export default app;
