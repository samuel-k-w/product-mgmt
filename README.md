# Product Management Service

A comprehensive NestJS REST API service for managing users, products, and transaction history with PostgreSQL and TypeORM.

## Features

- User management with email uniqueness validation
- Product management with inventory and price tracking
- Product adjustments (inventory and/or price) with transaction logging
- Transaction history tracking (purchases and adjustments)
- Product status endpoint with recent transaction summary
- Full DTO validation with proper HTTP status codes
- Docker Compose setup for local development
- TypeORM migrations for database schema management

## Prerequisites

- Node.js 20+ and pnpm (or npm/yarn)
- Docker and Docker Compose (for containerized setup)
- PostgreSQL 16+ (if running without Docker)

## Quick Start with Docker Compose

1. **Clone the repository** (if applicable)

2. **Start the services:**
   ```bash
   docker-compose up -d
   ```

3. **Run migrations:**
   ```bash
   docker-compose exec api pnpm run migration:run
   ```

4. **The API will be available at:** `http://localhost:3000`

## Local Development Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Environment Variables

Create a `.env` file in the root directory:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=product_mgmt
PORT=3000
NODE_ENV=development
```

### 3. Start PostgreSQL

Using Docker:
```bash
docker run -d \
  --name product-mgmt-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=product_mgmt \
  -p 5432:5432 \
  postgres:16-alpine
```

Or use your local PostgreSQL instance.

### 4. Run Migrations

```bash
pnpm run migration:run
```

### 5. Start the Development Server

```bash
pnpm run start:dev
```

The API will be available at `http://localhost:3000`

## API Documentation (Swagger)

Interactive API documentation is available via Swagger UI:

- **Swagger UI**: `http://localhost:3000/api`
- **OpenAPI JSON**: `http://localhost:3000/api-json`

The Swagger UI provides:
- Complete API endpoint documentation
- Interactive API explorer for testing endpoints
- Request/response schemas with examples
- HTTP status code documentation
- Try-it-out functionality

### Accessing Swagger Documentation

1. Start the application (see setup instructions above)
2. Open your browser and navigate to `http://localhost:3000/api`
3. Explore all available endpoints grouped by tags:
   - **users**: User management endpoints
   - **products**: Product management endpoints
   - **transactions**: Transaction history endpoints

You can test any endpoint directly from the Swagger UI by clicking "Try it out" and providing the required parameters.

## API Endpoints

### POST /users

Create a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "address": "123 Main St, City, Country",
  "phone": "+1234567890"
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "address": "123 Main St, City, Country",
  "phone": "+1234567890",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors
- `409 Conflict` - Email already exists

---

### POST /products

Create a new product.

**Request Body:**
```json
{
  "name": "Laptop",
  "description": "High-performance laptop",
  "price": 1299.99,
  "quantity": 10
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "name": "Laptop",
  "description": "High-performance laptop",
  "price": "1299.99",
  "quantity": 10,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors
- `409 Conflict` - Product name already exists

---

### PUT /products/adjust

Adjust product price and/or quantity. Creates an ADJUSTMENT transaction record.

**Request Body:**
```json
{
  "id": "product-uuid",
  "price": 1199.99,
  "quantity": 15
}
```

**Note:** At least one of `price` or `quantity` must be provided.

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "Laptop",
  "description": "High-performance laptop",
  "price": "1199.99",
  "quantity": 15,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors or negative quantity
- `404 Not Found` - Product not found

---

### GET /status/:productId

Get product status with recent transaction summary.

**Query Parameters:**
- `limit` (optional): Number of recent transactions to include (default: 10)

**Example:**
```
GET /status/123e4567-e89b-12d3-a456-426614174000?limit=5
```

**Response:** `200 OK`
```json
{
  "product": {
    "id": "uuid",
    "name": "Laptop",
    "description": "High-performance laptop",
    "price": "1199.99",
    "quantity": 15,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "recentTransactions": [
    {
      "id": "uuid",
      "type": "ADJUSTMENT",
      "userId": null,
      "productId": "uuid",
      "quantity": 5,
      "price": "1199.99",
      "previousQuantity": 10,
      "newQuantity": 15,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "user": null,
      "product": { ... }
    }
  ]
}
```

**Error Responses:**
- `404 Not Found` - Product not found

---

### GET /transactions

Get transaction history with filtering and pagination.

**Query Parameters:**
- `userId` (optional): Filter by user ID (UUID)
- `productId` (optional): Filter by product ID (UUID)
- `type` (optional): Filter by transaction type (`PURCHASE` or `ADJUSTMENT`)
- `limit` (optional): Number of results per page (default: 10, max: 100)
- `offset` (optional): Number of results to skip (default: 0)

**Example:**
```
GET /transactions?productId=123e4567-e89b-12d3-a456-426614174000&type=ADJUSTMENT&limit=20&offset=0
```

**Response:** `200 OK`
```json
{
  "transactions": [
    {
      "id": "uuid",
      "type": "ADJUSTMENT",
      "userId": null,
      "productId": "uuid",
      "quantity": 5,
      "price": "1199.99",
      "previousQuantity": 10,
      "newQuantity": 15,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "user": null,
      "product": {
        "id": "uuid",
        "name": "Laptop",
        ...
      }
    }
  ],
  "total": 50,
  "limit": 20,
  "offset": 0
}
```

**Error Responses:**
- `400 Bad Request` - Invalid query parameters

---

## Database Migrations

### Run Migrations

```bash
pnpm run migration:run
```

### Generate Migration

```bash
pnpm run migration:generate src/migrations/MigrationName
```

### Revert Migration

```bash
pnpm run migration:revert
```

## Testing

### Unit Tests

```bash
pnpm run test
```

### E2E Tests

```bash
pnpm run test:e2e
```

### Test Coverage

```bash
pnpm run test:cov
```

## Project Structure

```
src/
├── entities/           # TypeORM entities
│   ├── user.entity.ts
│   ├── product.entity.ts
│   └── transaction.entity.ts
├── dto/                # Data Transfer Objects with validation
│   ├── create-user.dto.ts
│   ├── create-product.dto.ts
│   ├── adjust-product.dto.ts
│   └── transaction-query.dto.ts
├── users/              # Users module
│   ├── users.module.ts
│   ├── users.controller.ts
│   └── users.service.ts
├── products/           # Products module
│   ├── products.module.ts
│   ├── products.controller.ts
│   └── products.service.ts
├── transactions/       # Transactions module
│   ├── transactions.module.ts
│   ├── transactions.controller.ts
│   └── transactions.service.ts
├── config/            # Configuration files
│   └── database.config.ts
├── migrations/        # Database migrations
│   └── 1700000000000-InitialMigration.ts
├── common/            # Shared utilities
│   └── filters/
│       └── http-exception.filter.ts
├── app.module.ts      # Root module
└── main.ts            # Application entry point
```

## Assumptions and Trade-offs

### Assumptions

1. **Transaction Types:**
   - `PURCHASE`: Represents a user purchasing a product (future implementation)
   - `ADJUSTMENT`: Represents admin/system adjustments to product inventory or price

2. **Product Adjustments:**
   - Adjustments are atomic operations (using database transactions)
   - Both price and quantity can be adjusted in a single request
   - At least one field (price or quantity) must be provided

3. **User Model:**
   - Email addresses are unique and required
   - Address and phone are optional fields

4. **Product Model:**
   - Product names are unique
   - Initial quantity defaults to 0 if not provided
   - Price supports 2 decimal places

5. **Transaction History:**
   - Includes both user purchases and inventory adjustments
   - ADJUSTMENT transactions have `userId` as null
   - Transaction records include previous and new quantity for adjustments

6. **Product Status:**
   - Returns last 10 transactions by default
   - Limit can be customized via query parameter

### Trade-offs

1. **No Authentication/Authorization:**
   - Endpoints are publicly accessible
   - Can be added later with JWT or similar authentication

2. **Pagination:**
   - Uses limit/offset pagination (not cursor-based)
   - Suitable for small to medium datasets
   - For large datasets, cursor-based pagination would be more efficient

3. **Database Synchronization:**
   - `synchronize: false` - Requires manual migrations
   - More control but requires migration management

4. **Error Handling:**
   - Global exception filter provides consistent error format
   - Validation errors are returned as arrays

5. **Transaction Safety:**
   - Product adjustments use database transactions for atomicity
   - Ensures data consistency between product updates and transaction records

6. **UUID Generation:**
   - Uses PostgreSQL's `uuid_generate_v4()` function
   - Requires `uuid-ossp` extension (included in standard PostgreSQL)

## Improvements for Production

With more time, the following improvements would be valuable:

1. **Authentication & Authorization:**
   - JWT-based authentication
   - Role-based access control (RBAC)
   - Protected endpoints for sensitive operations

2. **Caching:**
   - Redis for frequently accessed data
   - Cache product status and transaction queries

3. **Logging & Monitoring:**
   - Structured logging (Winston, Pino)
   - Application monitoring (Prometheus, Grafana)
   - Error tracking (Sentry)

4. **API Documentation:**
   - Swagger/OpenAPI documentation
   - Interactive API explorer

5. **Testing:**
   - Comprehensive unit tests for all services
   - Integration tests for database operations
   - E2E tests for all endpoints

6. **Performance:**
   - Database query optimization
   - Index optimization
   - Connection pooling configuration

7. **Features:**
   - User purchase functionality (PURCHASE transactions)
   - Product search and filtering
   - Bulk operations
   - Export functionality for transactions

8. **DevOps:**
   - CI/CD pipeline
   - Automated testing in pipeline
   - Database migration automation
   - Health check endpoints

## License

UNLICENSED
