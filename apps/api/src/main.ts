import { createApp } from './create-app';

async function bootstrap(): Promise<void> {
  const app = await createApp({ enableSwaggerUi: true });
  const port = process.env.PORT ?? '3000';
  await app.listen(Number.parseInt(port, 10), '0.0.0.0');
}

void bootstrap();
