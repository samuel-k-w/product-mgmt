import {
  IsNumber,
  IsOptional,
  IsUUID,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class AdjustProductDto {
  @ApiProperty({
    description: 'UUID of the product to adjust',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'New price for the product (supports 2 decimal places). At least one of price or quantity must be provided.',
    example: 1199.99,
    minimum: 0,
    required: false,
    type: Number,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Type(() => Number)
  @IsOptional()
  @Min(0)
  @ValidateIf((o) => o.price !== undefined)
  price?: number;

  @ApiProperty({
    description: 'New quantity/inventory for the product. At least one of price or quantity must be provided.',
    example: 15,
    minimum: 0,
    required: false,
    type: Number,
  })
  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @ValidateIf((o) => o.quantity !== undefined)
  quantity?: number;
}

