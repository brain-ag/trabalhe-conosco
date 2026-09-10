import { ApiProperty } from '@nestjs/swagger';

export class CropResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Soja' })
  name!: string;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class HarvestResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  farmId!: string;

  @ApiProperty({ example: 'Safra 2021' })
  label!: string;

  @ApiProperty({ type: [CropResponseDto] })
  crops!: CropResponseDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}
