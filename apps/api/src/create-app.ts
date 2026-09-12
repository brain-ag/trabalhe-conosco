import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication
} from '@nestjs/platform-fastify';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { FastifyReply, FastifyRequest } from 'fastify';
import { AppModule } from './app.module';
import { ApplicationError } from './platform/errors/application.error';
import { GlobalExceptionFilter } from './platform/errors/global-exception.filter';
import { RequestLoggingInterceptor } from './platform/logging/request-logging.interceptor';

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173'
] as const;

/** Vite Network / WSL / LAN host on the default Vite port (not a wildcard *). */
const LOCAL_VITE_NETWORK_ORIGIN =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|(?:10|127)\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}):5173$/;

/**
 * Parses `CORS_ORIGIN` as a comma-separated allow-list.
 * Empty / unset → local Vite defaults (localhost + 127.0.0.1).
 */
export function resolveCorsOrigins(
  raw: string | undefined = process.env.CORS_ORIGIN
): string[] {
  const parsed = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (parsed.length === 0) {
    return [...DEFAULT_CORS_ORIGINS];
  }

  return parsed;
}

/**
 * Allow configured origins, plus (non-production) Vite Network URLs on :5173
 * so WSL/LAN access does not look like a 200 API success that the browser blocks.
 */
export function isCorsOriginAllowed(
  origin: string | undefined,
  configured: string[] = resolveCorsOrigins(process.env.CORS_ORIGIN),
  nodeEnv: string | undefined = process.env.NODE_ENV
): boolean {
  if (origin === undefined || origin.length === 0) {
    return true;
  }

  if (configured.includes(origin)) {
    return true;
  }

  if (nodeEnv === 'production') {
    return false;
  }

  return LOCAL_VITE_NETWORK_ORIGIN.test(origin);
}

export interface CreateAppOptions {
  enableSwaggerUi?: boolean;
}

export function buildOpenApiDocument(app: NestFastifyApplication): OpenAPIObject {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Brain Agriculture API')
    .setDescription(
      'Producer, Farm, Harvest/Crop association, Dashboard, and Health API for Brain Agriculture v2'
    )
    .setVersion('0.1.0')
    .build();

  return SwaggerModule.createDocument(app, swaggerConfig);
}

export async function createApp(
  options: CreateAppOptions = {}
): Promise<NestFastifyApplication> {
  const enableSwaggerUi = options.enableSwaggerUi ?? true;

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    { bufferLogs: true }
  );

  // Local FE (Vite :5173) requires explicit origins; wildcard is not the project default.
  // Also reflect private-network Vite Origins in non-production (WSL Network URL).
  const corsOrigins = resolveCorsOrigins(process.env.CORS_ORIGIN);
  app.enableCors({
    origin: (origin, callback) => {
      callback(null, isCorsOriginAllowed(origin, corsOrigins));
    },
    exposedHeaders: ['x-request-id', 'Location']
  });

  const fastify = app.getHttpAdapter().getInstance() as {
    addHook: (
      name: 'onRequest',
      hook: (
        request: FastifyRequest & { requestId?: string; startTimeMs?: number },
        reply: FastifyReply,
        done: (error?: Error) => void
      ) => void
    ) => void;
    get: (
      path: string,
      handler: (
        request: FastifyRequest,
        reply: FastifyReply
      ) => Promise<void>
    ) => void;
  };

  fastify.addHook('onRequest', (request, reply, done) => {
    const incoming = request.headers['x-request-id'];
    const candidate = Array.isArray(incoming) ? incoming[0] : incoming;
    const requestId =
      typeof candidate === 'string' && REQUEST_ID_PATTERN.test(candidate)
        ? candidate
        : randomUUID();
    request.requestId = requestId;
    request.startTimeMs = Date.now();
    void reply.header('x-request-id', requestId);
    done();
  });

  app.setGlobalPrefix('api/v1', {
    exclude: ['docs', 'docs/{*path}', 'openapi.json']
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      exceptionFactory: (errors) => {
        const fields = errors.map((error) => ({
          field: error.property,
          code: Object.keys(error.constraints ?? {})[0] ?? 'INVALID',
          message:
            Object.values(error.constraints ?? {})[0] ?? 'Invalid field value'
        }));

        return new ApplicationError('VALIDATION_ERROR', 'Request validation failed', {
          fields
        });
      }
    })
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new RequestLoggingInterceptor());

  const document = buildOpenApiDocument(app);

  if (enableSwaggerUi) {
    SwaggerModule.setup('docs', app, document, {
      jsonDocumentUrl: 'openapi.json'
    });
  } else {
    fastify.get('/openapi.json', async (_request, reply) => {
      await reply
        .header('content-type', 'application/json; charset=utf-8')
        .send(document);
    });
  }

  return app;
}
