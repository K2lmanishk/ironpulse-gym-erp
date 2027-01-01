import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { authenticate, requireRole } from './middleware/auth';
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

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: [
          "'self'",
          'https://ironpulse-gym-erp-api.onrender.com',
          'https://*.supabase.co',
          'http://localhost:5000',
          'http://localhost:5173',
        ],
      },
    },
  })
);
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : [env.CORS_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173', 'https://gymerp-7bb23.web.app', 'https://gymerp-7bb23.firebaseapp.com'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again.' },
});

app.use('/api', apiLimiter);

app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    next();
  },
  express.static(path.resolve(env.UPLOAD_DIR))
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'IronPulse Gym ERP API', timestamp: new Date().toISOString() });
});

// Swagger API Docs — strictly restricted to SUPER_ADMIN
app.use('/api/docs', authenticate, requireRole('SUPER_ADMIN'), swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get('/api/openapi.json', authenticate, requireRole('SUPER_ADMIN'), (_req, res) => res.json(openApiSpec));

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
