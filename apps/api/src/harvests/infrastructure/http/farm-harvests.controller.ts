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
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger';
import { FastifyReply } from 'fastify';
import { ApiErrorResponseDto } from '../../../producers/infrastructure/http/dto/producer.response.dto';
import { HarvestService } from '../../application/harvest.service';
import { CreateHarvestRequestDto } from './dto/create-harvest.request.dto';
import { HarvestResponseDto } from './dto/harvest.response.dto';

@ApiTags('harvests')
@Controller('farms/:farmId/harvests')
export class FarmHarvestsController {
  constructor(private readonly harvests: HarvestService) {}

  @Post()
  @ApiOperation({ operationId: 'createHarvest' })
  @ApiCreatedResponse({ type: HarvestResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async createHarvest(
    @Param('farmId', new ParseUUIDPipe({ version: '4' })) farmId: string,
    @Body() body: CreateHarvestRequestDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ): Promise<HarvestResponseDto> {
    const created = await this.harvests.create(farmId, body);
    void reply.header('Location', `/api/v1/harvests/${created.id}`);
    void reply.status(HttpStatus.CREATED);
    return created;
  }

  @Get()
  @ApiOperation({ operationId: 'listFarmHarvests' })
  @ApiOkResponse({ type: [HarvestResponseDto] })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  listFarmHarvests(
    @Param('farmId', new ParseUUIDPipe({ version: '4' })) farmId: string
  ): Promise<HarvestResponseDto[]> {
    return this.harvests.listByFarm(farmId);
  }
}
