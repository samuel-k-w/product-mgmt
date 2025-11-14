import {
  Controller,
  Post,
  Put,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { AdjustProductDto } from '../dto/adjust-product.dto';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new product',
    description: 'Creates a new product with the provided information. Product name must be unique.',
  })
  @ApiBody({ type: CreateProductDto })
  @ApiResponse({
    status: 201,
    description: 'Product successfully created',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Laptop',
        description: 'High-performance laptop',
        price: '1299.99',
        quantity: 10,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error - invalid input data',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - product with this name already exists',
  })
  async create(@Body() createProductDto: CreateProductDto) {
    return await this.productsService.create(createProductDto);
  }

  @Put('adjust')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Adjust product price and/or quantity',
    description: 'Adjusts the price and/or quantity of a product. Creates an ADJUSTMENT transaction record. At least one of price or quantity must be provided.',
  })
  @ApiBody({ type: AdjustProductDto })
  @ApiResponse({
    status: 200,
    description: 'Product successfully adjusted',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Laptop',
        description: 'High-performance laptop',
        price: '1199.99',
        quantity: 15,
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation error or missing required fields',
    schema: {
      example: {
        statusCode: 400,
        message: ['At least one of price or quantity must be provided'],
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async adjust(@Body() adjustProductDto: AdjustProductDto) {
    return await this.productsService.adjust(
      adjustProductDto.id,
      adjustProductDto,
    );
  }

  @Get('status/:productId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get product status with transaction history',
    description: 'Retrieves product details along with recent transaction history. Returns the product information and the most recent transactions for that product.',
  })
  @ApiParam({
    name: 'productId',
    description: 'UUID of the product',
    type: String,
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of recent transactions to include (default: 10)',
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Product status retrieved successfully',
    schema: {
      example: {
        product: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'Laptop',
          description: 'High-performance laptop',
          price: '1199.99',
          quantity: 15,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
        recentTransactions: [
          {
            id: '123e4567-e89b-12d3-a456-426614174001',
            type: 'ADJUSTMENT',
            userId: null,
            productId: '123e4567-e89b-12d3-a456-426614174000',
            quantity: 5,
            price: '1199.99',
            previousQuantity: 10,
            newQuantity: 15,
            createdAt: '2024-01-01T00:00:00.000Z',
            user: null,
          },
        ],
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  async getStatus(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Query('limit') limit?: number,
  ) {
    const transactionLimit = limit ? parseInt(limit.toString(), 10) : 10;
    return await this.productsService.getStatusWithTransactions(
      productId,
      transactionLimit,
    );
  }
}

