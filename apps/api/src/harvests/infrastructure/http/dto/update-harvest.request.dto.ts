import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateHarvestRequestDto {
  @ApiProperty({ example: 'Safra 2021/22' })
  @IsString()
  @IsNotEmpty()
  label!: string;
}
