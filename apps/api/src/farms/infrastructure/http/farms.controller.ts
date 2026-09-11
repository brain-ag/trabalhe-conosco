import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../../../platform/http/api-error.response.dto';
import { FarmService } from '../../application/farm.service';
import { FarmResponseDto } from './dto/farm.response.dto';
import { UpdateFarmRequestDto } from './dto/update-farm.request.dto';

@ApiTags('farms')
@Controller('farms')
export class FarmsController {
  constructor(private readonly farms: FarmService) {}

  @Get(':farmId')
  @ApiOperation({ operationId: 'getFarm' })
  @ApiOkResponse({ type: FarmResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  getById(
    @Param('farmId', new ParseUUIDPipe({ version: '4' })) farmId: string
  ): Promise<FarmResponseDto> {
    return this.farms.getById(farmId);
  }

  @Patch(':farmId')
  @ApiOperation({ operationId: 'updateFarm' })
  @ApiOkResponse({ type: FarmResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  update(
    @Param('farmId', new ParseUUIDPipe({ version: '4' })) farmId: string,
    @Body() body: UpdateFarmRequestDto
  ): Promise<FarmResponseDto> {
    return this.farms.update(farmId, body);
  }

  @Delete(':farmId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'deleteFarm' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async delete(
    @Param('farmId', new ParseUUIDPipe({ version: '4' })) farmId: string
  ): Promise<void> {
    await this.farms.delete(farmId);
  }
}
