import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

async function bootstrap() {
  await prisma.$connect();
  app.listen(env.PORT, () => {
    console.log(`🚀 IronPulse Gym ERP API running at http://localhost:${env.PORT}`);
    console.log(`📚 Swagger API Docs at http://localhost:${env.PORT}/api/docs`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
