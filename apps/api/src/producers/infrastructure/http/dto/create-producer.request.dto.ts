import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateProducerRequestDto {
  @ApiProperty({
    example: '390.533.447-05',
    description: 'CPF or CNPJ using digits or a known mask'
  })
  @IsString()
  @IsNotEmpty()
  document!: string;

  @ApiProperty({ example: 'Maria Silva' })
  @IsString()
  @IsNotEmpty()
  name!: string;
}
