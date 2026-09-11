import { ApplicationError } from '../errors/application.error';
import { PrismaService } from '../persistence/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns ok when PostgreSQL responds', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }])
    } as unknown as PrismaService;

    const service = new HealthService(prisma);
    await expect(service.getReadiness()).resolves.toEqual({ status: 'ok' });
  });

  it('throws SERVICE_NOT_READY when PostgreSQL is unavailable', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused'))
    } as unknown as PrismaService;

    const service = new HealthService(prisma);
    await expect(service.getReadiness()).rejects.toEqual(
      expect.objectContaining({
        code: 'SERVICE_NOT_READY',
        message: 'Application is not ready'
      }) as ApplicationError
    );
  });
});
