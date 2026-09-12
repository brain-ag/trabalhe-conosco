import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min
} from 'class-validator';

function trimToUndefined(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function digitsOnlyOptional(value: unknown): unknown {
  const trimmed = trimToUndefined(value);
  if (typeof trimmed !== 'string') {
    return trimmed;
  }
  const digits = trimmed.replace(/\D/g, '');
  return digits.length === 0 ? undefined : digits;
}

export class ListProducersQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;

  @ApiPropertyOptional({
    description: 'Filter by producer name (case-insensitive contains)'
  })
  @IsOptional()
  @Transform(({ value }) => trimToUndefined(value))
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({
    description: 'Filter by document digits (contains)'
  })
  @IsOptional()
  @Transform(({ value }) => digitsOnlyOptional(value))
  @IsString()
  @MaxLength(14)
  document?: string;

  @ApiPropertyOptional({
    description: 'Filter by farm name (case-insensitive contains)'
  })
  @IsOptional()
  @Transform(({ value }) => trimToUndefined(value))
  @IsString()
  @MaxLength(200)
  farm?: string;

  @ApiPropertyOptional({
    description: 'Filter by crop name (case-insensitive contains)'
  })
  @IsOptional()
  @Transform(({ value }) => trimToUndefined(value))
  @IsString()
  @MaxLength(200)
  crop?: string;
}

export class ProducerResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['CPF', 'CNPJ'] })
  documentType!: 'CPF' | 'CNPJ';

  @ApiProperty({ example: '39053344705' })
  document!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class ProducerListItemDto extends ProducerResponseDto {
  @ApiProperty({
    type: [String],
    description: 'Farm names owned by the producer'
  })
  farms!: string[];

  @ApiProperty({
    type: [String],
    description: 'Distinct crop names across the producer farms'
  })
  crops!: string[];
}

export class PaginationMetaDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  pageSize!: number;

  @ApiProperty()
  totalItems!: number;

  @ApiProperty()
  totalPages!: number;
}

export class PaginatedProducerResponseDto {
  @ApiProperty({ type: [ProducerListItemDto] })
  items!: ProducerListItemDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export { ApiErrorResponseDto } from '../../../../platform/http/api-error.response.dto';
