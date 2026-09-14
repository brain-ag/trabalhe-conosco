import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const FREE_TEXT_MAX_LENGTH = 120;

export class UpdateHarvestRequestDto {
  @ApiProperty({ example: 'Safra 2021/22', maxLength: FREE_TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  label!: string;
}
