import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNotEmpty, MaxLength } from 'class-validator';

const FREE_TEXT_MAX_LENGTH = 120;

export class UpdateProducerRequestDto {
  @ApiPropertyOptional({ example: '390.533.447-05', maxLength: 18 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(18)
  document?: string;

  @ApiPropertyOptional({
    example: 'Maria Souza',
    maxLength: FREE_TEXT_MAX_LENGTH
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  name?: string;
}
