import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const FREE_TEXT_MAX_LENGTH = 120;

export class CreateProducerRequestDto {
  @ApiProperty({
    example: '390.533.447-05',
    description: 'CPF or CNPJ using digits or a known mask',
    maxLength: 18
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(18)
  document!: string;

  @ApiProperty({ example: 'Maria Silva', maxLength: FREE_TEXT_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(FREE_TEXT_MAX_LENGTH)
  name!: string;
}
