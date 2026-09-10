import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateFarmRequestDto {
  @ApiPropertyOptional({ example: 'Fazenda Nova' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ example: 'Campinas' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  city?: string;

  @ApiPropertyOptional({ example: 'SP' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  state?: string;

  @ApiPropertyOptional({
    example: '120.00',
    description: 'Total area in hectares as a finite non-negative decimal string'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  totalArea?: string;

  @ApiPropertyOptional({
    example: '70.00',
    description: 'Agricultural area in hectares as a decimal string'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  agriculturalArea?: string;

  @ApiPropertyOptional({
    example: '30.00',
    description: 'Vegetation area in hectares as a decimal string'
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  vegetationArea?: string;
}
