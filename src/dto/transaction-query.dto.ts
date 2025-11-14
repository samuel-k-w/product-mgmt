import {
  IsOptional,
  IsUUID,
  IsEnum,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { TransactionType } from '../entities/transaction.entity';

export class TransactionQueryDto {
  @ApiProperty({
    description: 'Filter transactions by user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  userId?: string;

  @ApiProperty({
    description: 'Filter transactions by product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    format: 'uuid',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  productId?: string;

  @ApiProperty({
    description: 'Filter transactions by type',
    enum: TransactionType,
    example: TransactionType.ADJUSTMENT,
    required: false,
  })
  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;

  @ApiProperty({
    description: 'Number of results per page (default: 10, max: 100)',
    example: 20,
    minimum: 1,
    maximum: 100,
    required: false,
    type: Number,
  })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiProperty({
    description: 'Number of results to skip for pagination (default: 0)',
    example: 0,
    minimum: 0,
    required: false,
    type: Number,
  })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  @Min(0)
  offset?: number;
}

