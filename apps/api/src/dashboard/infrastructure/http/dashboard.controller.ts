import { Controller, Get } from '@nestjs/common';
import {
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags
} from '@nestjs/swagger';
import { ApiErrorResponseDto } from '../../../platform/http/api-error.response.dto';
import { DashboardService } from '../../application/dashboard.service';
import { DashboardResponseDto } from './dto/dashboard.response.dto';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOperation({ operationId: 'getDashboard' })
  @ApiOkResponse({ type: DashboardResponseDto })
  @ApiInternalServerErrorResponse({ type: ApiErrorResponseDto })
  getDashboard(): Promise<DashboardResponseDto> {
    return this.dashboard.getDashboard();
  }
}
