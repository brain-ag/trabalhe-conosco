import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { createApp } from './create-app';

// Local fullstack smoke / `npm run dev:api` expects root `.env` (see `.env.example`).
loadEnv({ path: path.resolve(__dirname, '../../..', '.env') });

async function bootstrap(): Promise<void> {
  const app = await createApp({ enableSwaggerUi: true });
  const port = process.env.PORT ?? '3000';
  await app.listen(Number.parseInt(port, 10), '0.0.0.0');
}

void bootstrap();
