import { Injectable } from '@nestjs/common';
import { ApplicationError } from '../errors/application.error';
import { PrismaService } from '../persistence/prisma.service';
import { HealthResponseDto } from './health.response.dto';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async getReadiness(): Promise<HealthResponseDto> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok' };
    } catch {
      throw new ApplicationError(
        'SERVICE_NOT_READY',
        'Application is not ready'
      );
    }
  }
}
