import { Module } from '@nestjs/common';
import { ProducerService } from './application/producer.service';
import { PRODUCER_REPOSITORY } from './application/producer.repository';
import { ProducerController } from './infrastructure/http/producer.controller';
import { PrismaProducerRepository } from './infrastructure/persistence/prisma-producer.repository';

@Module({
  controllers: [ProducerController],
  providers: [
    ProducerService,
    {
      provide: PRODUCER_REPOSITORY,
      useClass: PrismaProducerRepository
    }
  ],
  exports: [ProducerService]
})
export class ProducerModule {}
