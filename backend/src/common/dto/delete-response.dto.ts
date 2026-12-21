import { ApiProperty } from '@nestjs/swagger';

export class DeleteResponseDto {
  @ApiProperty({
    description: 'Indica si el recurso fue eliminado correctamente',
    example: true,
  })
  deleted: boolean;
}
