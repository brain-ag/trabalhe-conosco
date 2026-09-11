import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorBodyDto {
  @ApiProperty({
    example: 'INVALID_DOCUMENT',
    description: 'Stable machine-readable error code'
  })
  code!: string;

  @ApiProperty({
    example: 'Invalid CPF document',
    description: 'Safe message for clients'
  })
  message!: string;

  @ApiPropertyOptional({
    description: 'Optional non-sensitive validation or context details',
    type: 'object',
    additionalProperties: true,
    example: {
      fields: [{ field: 'document', code: 'isString', message: 'must be a string' }]
    }
  })
  details?: Record<string, unknown>;

  @ApiProperty({
    example: '2026-09-10T12:00:00.000Z',
    description: 'ISO-8601 timestamp'
  })
  timestamp!: string;

  @ApiProperty({
    example: 'req-12345678',
    description: 'Request correlation id'
  })
  requestId!: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ type: ApiErrorBodyDto })
  error!: ApiErrorBodyDto;
}
