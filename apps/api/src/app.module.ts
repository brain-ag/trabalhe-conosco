import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { PrismaModule } from './platform/persistence/prisma.module';
import { ProducerModule } from './producers/producer.module';

@Module({
  imports: [PrismaModule, ProducerModule],
  controllers: [AppController]
})
export class AppModule {}
