import { ApiProperty } from '@nestjs/swagger';

export class FarmResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  producerId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  city!: string;

  @ApiProperty()
  state!: string;

  @ApiProperty({
    example: '100.5',
    description: 'Total area in hectares as a decimal string'
  })
  totalArea!: string;

  @ApiProperty({
    example: '60.25',
    description: 'Agricultural area in hectares as a decimal string'
  })
  agriculturalArea!: string;

  @ApiProperty({
    example: '40.25',
    description: 'Vegetation area in hectares as a decimal string'
  })
  vegetationArea!: string;

  @ApiProperty({
    type: [String],
    example: ['Soja', 'Milho'],
    description: 'Distinct crop names across all harvests on this farm'
  })
  crops!: string[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
