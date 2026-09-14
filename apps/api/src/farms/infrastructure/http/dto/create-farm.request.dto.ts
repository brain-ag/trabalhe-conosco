import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const FREE_TEXT_MAX_LENGTH = 120;

export class CreateFarmRequestDto {
  @ApiProperty({ example: 'Fazenda Boa Vista', maxLength: FREE_TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  name!: string;

  @ApiProperty({ example: 'Ribeirão Preto', maxLength: FREE_TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  city!: string;

  @ApiProperty({ example: 'SP', maxLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2)
  state!: string;

  @ApiProperty({
    example: '100.50',
    description:
      'Total area in hectares as a finite non-negative decimal string with at most 2 fractional digits'
  })
  @IsString()
  @IsNotEmpty()
  totalArea!: string;

  @ApiProperty({
    example: '60.25',
    description:
      'Agricultural area in hectares as a decimal string with at most 2 fractional digits'
  })
  @IsString()
  @IsNotEmpty()
  agriculturalArea!: string;

  @ApiProperty({
    example: '40.25',
    description:
      'Vegetation area in hectares as a decimal string with at most 2 fractional digits'
  })
  @IsString()
  @IsNotEmpty()
  vegetationArea!: string;
}
