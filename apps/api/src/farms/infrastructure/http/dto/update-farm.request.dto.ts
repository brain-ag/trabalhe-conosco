import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const FREE_TEXT_MAX_LENGTH = 120;

export class UpdateFarmRequestDto {
  @ApiPropertyOptional({
    example: 'Fazenda Nova',
    maxLength: FREE_TEXT_MAX_LENGTH
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    example: 'Campinas',
    maxLength: FREE_TEXT_MAX_LENGTH
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  city?: string;

  @ApiPropertyOptional({ example: 'SP', maxLength: 2 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2)
  state?: string;

  @ApiPropertyOptional({
    example: '120.00',
    description:
      'Total area in hectares as a finite non-negative decimal string with at most 2 fractional digits'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  totalArea?: string;

  @ApiPropertyOptional({
    example: '70.00',
    description:
      'Agricultural area in hectares as a decimal string with at most 2 fractional digits'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  agriculturalArea?: string;

  @ApiPropertyOptional({
    example: '30.00',
    description:
      'Vegetation area in hectares as a decimal string with at most 2 fractional digits'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vegetationArea?: string;
}
