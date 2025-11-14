import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import { TransactionQueryDto } from '../dto/transaction-query.dto';
import { CreatePurchaseDto } from '../dto/create-purchase.dto';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get transaction history',
    description: 'Retrieves transaction history with optional filtering by userId, productId, and type. Supports pagination with limit and offset.',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Filter transactions by user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'productId',
    required: false,
    type: String,
    format: 'uuid',
    description: 'Filter transactions by product ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['PURCHASE', 'ADJUSTMENT'],
    description: 'Filter transactions by type',
    example: 'ADJUSTMENT',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of results per page (default: 10, max: 100)',
    example: 20,
  })
  @ApiQuery({
    name: 'offset',
    required: false,
    type: Number,
    description: 'Number of results to skip for pagination (default: 0)',
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: 'Transactions retrieved successfully',
    schema: {
      example: {
        transactions: [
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
            product: {
              id: '123e4567-e89b-12d3-a456-426614174000',
              name: 'Laptop',
              description: 'High-performance laptop',
              price: '1199.99',
              quantity: 15,
            },
          },
        ],
        total: 1,
        limit: 20,
        offset: 0,
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid query parameters',
  })
  async findAll(@Query() queryDto: TransactionQueryDto) {
    return await this.transactionsService.findAll(queryDto);
  }

  @Post('purchase')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a purchase transaction',
    description: 'Creates a PURCHASE transaction where a user purchases a product. This decreases the product quantity and creates a transaction record linked to the user.',
  })
  @ApiBody({ type: CreatePurchaseDto })
  @ApiResponse({
    status: 201,
    description: 'Purchase transaction created successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174001',
        type: 'PURCHASE',
        userId: '123e4567-e89b-12d3-a456-426614174000',
        productId: '123e4567-e89b-12d3-a456-426614174002',
        quantity: 2,
        price: '1299.99',
        previousQuantity: 10,
        newQuantity: 8,
        createdAt: '2024-01-01T00:00:00.000Z',
        user: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'John Doe',
          email: 'john.doe@example.com',
        },
        product: {
          id: '123e4567-e89b-12d3-a456-426614174002',
          name: 'Laptop',
          price: '1299.99',
          quantity: 8,
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - validation error or insufficient product quantity',
    schema: {
      example: {
        statusCode: 400,
        message: [
          'Insufficient product quantity. Available: 5, Requested: 10',
        ],
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'User or product not found',
    schema: {
      example: {
        statusCode: 404,
        message: ['User with ID 123e4567-e89b-12d3-a456-426614174000 not found'],
      },
    },
  })
  async createPurchase(@Body() createPurchaseDto: CreatePurchaseDto) {
    return await this.transactionsService.createPurchase(createPurchaseDto);
  }
}

