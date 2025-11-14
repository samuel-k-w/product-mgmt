import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Transaction, TransactionType } from '../entities/transaction.entity';
import { TransactionQueryDto } from '../dto/transaction-query.dto';
import { CreatePurchaseDto } from '../dto/create-purchase.dto';
import { User } from '../entities/user.entity';
import { Product } from '../entities/product.entity';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(queryDto: TransactionQueryDto): Promise<{
    transactions: Transaction[];
    total: number;
    limit: number;
    offset: number;
  }> {
    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.user', 'user')
      .leftJoinAndSelect('transaction.product', 'product');

    if (queryDto.userId) {
      queryBuilder.andWhere('transaction.userId = :userId', {
        userId: queryDto.userId,
      });
    }

    if (queryDto.productId) {
      queryBuilder.andWhere('transaction.productId = :productId', {
        productId: queryDto.productId,
      });
    }

    if (queryDto.type) {
      queryBuilder.andWhere('transaction.type = :type', {
        type: queryDto.type,
      });
    }

    const total = await queryBuilder.getCount();

    const limit = queryDto.limit || 10;
    const offset = queryDto.offset || 0;

    queryBuilder
      .orderBy('transaction.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    const transactions = await queryBuilder.getMany();

    return {
      transactions,
      total,
      limit,
      offset,
    };
  }

  async create(transactionData: Partial<Transaction>): Promise<Transaction> {
    const transaction = this.transactionRepository.create(transactionData);
    return await this.transactionRepository.save(transaction);
  }

  async createPurchase(
    createPurchaseDto: CreatePurchaseDto,
  ): Promise<Transaction> {
    // Validate user exists
    const user = await this.userRepository.findOne({
      where: { id: createPurchaseDto.userId },
    });
    if (!user) {
      throw new NotFoundException(
        `User with ID ${createPurchaseDto.userId} not found`,
      );
    }

    // Validate product exists
    const product = await this.productRepository.findOne({
      where: { id: createPurchaseDto.productId },
    });
    if (!product) {
      throw new NotFoundException(
        `Product with ID ${createPurchaseDto.productId} not found`,
      );
    }

    // Validate sufficient quantity
    if (product.quantity < createPurchaseDto.quantity) {
      throw new BadRequestException(
        `Insufficient product quantity. Available: ${product.quantity}, Requested: ${createPurchaseDto.quantity}`,
      );
    }

    // Use database transaction for atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const previousQuantity = product.quantity;
      const newQuantity = previousQuantity - createPurchaseDto.quantity;

      // Update product quantity
      product.quantity = newQuantity;
      await queryRunner.manager.save(product);

      // Create purchase transaction record
      const transaction = this.transactionRepository.create({
        type: TransactionType.PURCHASE,
        userId: user.id,
        productId: product.id,
        quantity: createPurchaseDto.quantity,
        price: product.price,
        previousQuantity,
        newQuantity,
      });

      const savedTransaction = await queryRunner.manager.save(transaction);
      await queryRunner.commitTransaction();

      // Load relations for response
      const transactionWithRelations = await this.transactionRepository.findOne({
        where: { id: savedTransaction.id },
        relations: ['user', 'product'],
      });

      if (!transactionWithRelations) {
        throw new Error('Failed to retrieve saved transaction');
      }

      return transactionWithRelations;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

