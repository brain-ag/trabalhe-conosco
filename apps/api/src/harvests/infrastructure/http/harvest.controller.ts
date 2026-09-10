import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger';
import { FastifyReply } from 'fastify';
import { ApiErrorResponseDto } from '../../../producers/infrastructure/http/dto/producer.response.dto';
import { HarvestService } from '../../application/harvest.service';
import { AssociateCropRequestDto } from './dto/associate-crop.request.dto';
import {
  CropResponseDto,
  HarvestResponseDto
} from './dto/harvest.response.dto';
import { UpdateHarvestRequestDto } from './dto/update-harvest.request.dto';

@ApiTags('harvests')
@Controller('harvests')
export class HarvestController {
  constructor(private readonly harvests: HarvestService) {}

  @Get(':harvestId')
  @ApiOperation({ operationId: 'getHarvest' })
  @ApiOkResponse({ type: HarvestResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  getHarvest(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string
  ): Promise<HarvestResponseDto> {
    return this.harvests.getById(harvestId);
  }

  @Patch(':harvestId')
  @ApiOperation({ operationId: 'updateHarvest' })
  @ApiOkResponse({ type: HarvestResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  updateHarvest(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string,
    @Body() body: UpdateHarvestRequestDto
  ): Promise<HarvestResponseDto> {
    return this.harvests.update(harvestId, body);
  }

  @Delete(':harvestId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'deleteHarvest' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async deleteHarvest(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string
  ): Promise<void> {
    await this.harvests.delete(harvestId);
  }

  @Post(':harvestId/crops')
  @ApiOperation({ operationId: 'associateCrop' })
  @ApiCreatedResponse({ type: CropResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async associateCrop(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string,
    @Body() body: AssociateCropRequestDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ): Promise<CropResponseDto> {
    const created = await this.harvests.associateCrop(harvestId, body);
    void reply.status(HttpStatus.CREATED);
    return created;
  }

  @Get(':harvestId/crops')
  @ApiOperation({ operationId: 'listHarvestCrops' })
  @ApiOkResponse({ type: [CropResponseDto] })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  listHarvestCrops(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string
  ): Promise<CropResponseDto[]> {
    return this.harvests.listCrops(harvestId);
  }

  @Delete(':harvestId/crops/:cropId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'disassociateCrop' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async disassociateCrop(
    @Param('harvestId', new ParseUUIDPipe({ version: '4' })) harvestId: string,
    @Param('cropId', new ParseUUIDPipe({ version: '4' })) cropId: string
  ): Promise<void> {
    await this.harvests.disassociateCrop(harvestId, cropId);
  }
}
