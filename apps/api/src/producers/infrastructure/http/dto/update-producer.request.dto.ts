import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateProducerRequestDto {
  @ApiPropertyOptional({ example: '390.533.447-05' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  document?: string;

  @ApiPropertyOptional({ example: 'Maria Souza' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;
}
