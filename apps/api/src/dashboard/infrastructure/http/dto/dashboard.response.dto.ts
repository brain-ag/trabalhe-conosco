import { ApiProperty } from '@nestjs/swagger';

export class DashboardTotalsDto {
  @ApiProperty({ example: 12, description: 'Total number of registered farms' })
  farms!: number;

  @ApiProperty({
    example: '1500.75',
    description: 'Sum of farm totalArea values as a decimal string'
  })
  hectares!: string;
}

export class FarmsByStateDto {
  @ApiProperty({ example: 'SP' })
  state!: string;

  @ApiProperty({ example: 4 })
  farms!: number;
}

export class CropOccurrenceDto {
  @ApiProperty({ example: 'Soja' })
  crop!: string;

  @ApiProperty({
    example: 2,
    description:
      'Number of harvest–crop associations for this culture (same crop in two harvests counts twice)'
  })
  occurrences!: number;
}

export class LandUseDto {
  @ApiProperty({
    example: '900.5',
    description: 'Sum of farm agriculturalArea values as a decimal string'
  })
  agriculturalArea!: string;

  @ApiProperty({
    example: '600.25',
    description: 'Sum of farm vegetationArea values as a decimal string'
  })
  vegetationArea!: string;
}

export class DashboardResponseDto {
  @ApiProperty({ type: DashboardTotalsDto })
  totals!: DashboardTotalsDto;

  @ApiProperty({ type: [FarmsByStateDto] })
  farmsByState!: FarmsByStateDto[];

  @ApiProperty({ type: [CropOccurrenceDto] })
  crops!: CropOccurrenceDto[];

  @ApiProperty({ type: LandUseDto })
  landUse!: LandUseDto;
}
