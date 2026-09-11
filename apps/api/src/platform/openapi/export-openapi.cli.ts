import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { buildOpenApiDocument, createApp } from '../../create-app';

async function main(): Promise<void> {
  const repoRoot = path.resolve(__dirname, '../../../../..');
  loadEnv({ path: path.join(repoRoot, '.env') });

  process.env.DATABASE_URL ??=
    'postgresql://agro_brain:local_only_change_me@localhost:5432/agro_brain';

  const app = await createApp({ enableSwaggerUi: false });
  await app.init();

  const document = buildOpenApiDocument(app);
  const outputDir = path.join(repoRoot, 'docs');
  const outputPath = path.join(outputDir, 'openapi.json');

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');

  await app.close();
  process.stdout.write(`OpenAPI document written to ${outputPath}\n`);
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.stack ?? error.message : String(error)}\n`
  );
  process.exitCode = 1;
});
