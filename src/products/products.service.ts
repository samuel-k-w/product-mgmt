import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { Transaction } from '../entities/transaction.entity';
import { CreateProductDto } from '../dto/create-product.dto';
import { AdjustProductDto } from '../dto/adjust-product.dto';
import { TransactionType } from '../entities/transaction.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    // Check if product with name already exists
    const existingProduct = await this.productRepository.findOne({
      where: { name: createProductDto.name },
    });

    if (existingProduct) {
      throw new ConflictException('Product with this name already exists');
    }

    const product = this.productRepository.create({
      ...createProductDto,
      quantity: createProductDto.quantity ?? 0,
    });
    return await this.productRepository.save(product);
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  async adjust(
    id: string,
    adjustProductDto: AdjustProductDto,
  ): Promise<Product> {
    // Validate that at least one field is provided
    if (
      adjustProductDto.price === undefined &&
      adjustProductDto.quantity === undefined
    ) {
      throw new BadRequestException(
        'At least one of price or quantity must be provided',
      );
    }

    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    // Use transaction to ensure atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const previousQuantity = product.quantity;
      let newQuantity = previousQuantity;

      // Update price if provided
      if (adjustProductDto.price !== undefined) {
        product.price = adjustProductDto.price;
      }

      // Update quantity if provided
      if (adjustProductDto.quantity !== undefined) {
        if (adjustProductDto.quantity < 0) {
          throw new BadRequestException('Quantity cannot be negative');
        }
        product.quantity = adjustProductDto.quantity;
        newQuantity = adjustProductDto.quantity;
      }

      const updatedProduct = await queryRunner.manager.save(product);

      // Create transaction record for adjustment
      const transaction = this.transactionRepository.create({
        type: TransactionType.ADJUSTMENT,
        userId: null,
        productId: product.id,
        quantity: adjustProductDto.quantity !== undefined
          ? adjustProductDto.quantity - previousQuantity
          : 0,
        price: adjustProductDto.price !== undefined
          ? adjustProductDto.price
          : product.price,
        previousQuantity,
        newQuantity,
      });

      await queryRunner.manager.save(transaction);
      await queryRunner.commitTransaction();

      return updatedProduct;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getStatusWithTransactions(
    id: string,
    limit: number = 10,
  ): Promise<{
    product: Product;
    recentTransactions: Transaction[];
  }> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const recentTransactions = await this.transactionRepository.find({
      where: { productId: id },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit,
    });

    return {
      product,
      recentTransactions,
    };
  }
}

