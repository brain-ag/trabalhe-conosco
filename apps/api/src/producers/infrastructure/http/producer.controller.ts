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
  Query,
  Res
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse
} from '@nestjs/swagger';
import { FastifyReply } from 'fastify';
import { ProducerService } from '../../application/producer.service';
import { CreateProducerRequestDto } from './dto/create-producer.request.dto';
import {
  ApiErrorResponseDto,
  ListProducersQueryDto,
  PaginatedProducerResponseDto,
  ProducerResponseDto
} from './dto/producer.response.dto';
import { UpdateProducerRequestDto } from './dto/update-producer.request.dto';

@ApiTags('producers')
@Controller('producers')
export class ProducerController {
  constructor(private readonly producers: ProducerService) {}

  @Post()
  @ApiOperation({ operationId: 'createProducer' })
  @ApiCreatedResponse({ type: ProducerResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async create(
    @Body() body: CreateProducerRequestDto,
    @Res({ passthrough: true }) reply: FastifyReply
  ): Promise<ProducerResponseDto> {
    const created = await this.producers.create(body);
    void reply.header('Location', `/api/v1/producers/${created.id}`);
    void reply.status(HttpStatus.CREATED);
    return created;
  }

  @Get()
  @ApiOperation({ operationId: 'listProducers' })
  @ApiOkResponse({ type: PaginatedProducerResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  list(
    @Query() query: ListProducersQueryDto
  ): Promise<PaginatedProducerResponseDto> {
    return this.producers.list({
      page: query.page,
      pageSize: query.pageSize,
      name: query.name,
      document: query.document,
      farm: query.farm,
      crop: query.crop
    });
  }

  @Get(':producerId')
  @ApiOperation({ operationId: 'getProducer' })
  @ApiOkResponse({ type: ProducerResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  getById(
    @Param('producerId', new ParseUUIDPipe({ version: '4' })) producerId: string
  ): Promise<ProducerResponseDto> {
    return this.producers.getById(producerId);
  }

  @Patch(':producerId')
  @ApiOperation({ operationId: 'updateProducer' })
  @ApiOkResponse({ type: ProducerResponseDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  update(
    @Param('producerId', new ParseUUIDPipe({ version: '4' })) producerId: string,
    @Body() body: UpdateProducerRequestDto
  ): Promise<ProducerResponseDto> {
    return this.producers.update(producerId, body);
  }

  @Delete(':producerId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'deleteProducer' })
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async delete(
    @Param('producerId', new ParseUUIDPipe({ version: '4' })) producerId: string
  ): Promise<void> {
    await this.producers.delete(producerId);
  }
}
