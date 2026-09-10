import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger';
import { FastifyReply } from 'fastify';
import { ApiErrorResponseDto } from '../../../producers/infrastructure/http/dto/producer.response.dto';
import { FarmService } from '../../application/farm.service';
import { CreateFarmRequestDto } from './dto/create-farm.request.dto';
import { FarmResponseDto } from './dto/farm.response.dto';

@ApiTags('farms')
@Controller('producers/:producerId/farms')
export class ProducerFarmsController {
  constructor(private readonly farms: FarmService) {}

  @Post()
  @ApiOperation({ operationId: 'createFarm' })
  @ApiCreatedResponse({ type: FarmResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async create(
    @Param('producerId', new ParseUUIDPipe({ version: '4' })) producerId: string,
    @Body() body: CreateFarmRequestDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ): Promise<FarmResponseDto> {
    const created = await this.farms.create(producerId, body);
    void reply.header('Location', `/api/v1/farms/${created.id}`);
    void reply.status(HttpStatus.CREATED);
    return created;
  }

  @Get()
  @ApiOperation({ operationId: 'listProducerFarms' })
  @ApiOkResponse({ type: [FarmResponseDto] })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  list(
    @Param('producerId', new ParseUUIDPipe({ version: '4' })) producerId: string
  ): Promise<FarmResponseDto[]> {
    return this.farms.listByProducer(producerId);
  }
}
