import {
  IsString,
  IsNumber,
  IsOptional,
  IsNotEmpty,
  MaxLength,
  MinLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({
    description: 'Name of the product (must be unique)',
    example: 'Laptop',
    minLength: 1,
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(255)
  name: string;

  @ApiProperty({
    description: 'Description of the product',
    example: 'High-performance laptop with 16GB RAM',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Price of the product (supports 2 decimal places)',
    example: 1299.99,
    minimum: 0,
    type: Number,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Type(() => Number)
  @IsNotEmpty()
  @Min(0)
  price: number;

  @ApiProperty({
    description: 'Initial quantity/inventory of the product (defaults to 0 if not provided)',
    example: 10,
    minimum: 0,
    required: false,
    type: Number,
  })
  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  @Min(0)
  quantity?: number;
}

