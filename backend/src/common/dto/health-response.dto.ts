import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok' })
  status: string;

  @ApiProperty({ format: 'date-time', example: '2026-10-05T21:00:00.000Z' })
  timestamp: string;
}
