import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateFarmRequestDto {
  @ApiProperty({ example: 'Fazenda Boa Vista' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Ribeirão Preto' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'SP' })
  @IsString()
  @IsNotEmpty()
  state!: string;

  @ApiProperty({
    example: '100.50',
    description: 'Total area in hectares as a finite non-negative decimal string'
  })
  @IsString()
  @IsNotEmpty()
  totalArea!: string;

  @ApiProperty({
    example: '60.25',
    description: 'Agricultural area in hectares as a decimal string'
  })
  @IsString()
  @IsNotEmpty()
  agriculturalArea!: string;

  @ApiProperty({
    example: '40.25',
    description: 'Vegetation area in hectares as a decimal string'
  })
  @IsString()
  @IsNotEmpty()
  vegetationArea!: string;
}
