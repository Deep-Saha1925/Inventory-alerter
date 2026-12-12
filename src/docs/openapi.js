// OpenAPI 3.0 description of the API. Shown by Swagger UI at /api-docs.

const error = {
  description: 'Error',
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
};

export default {
  openapi: '3.0.3',
  info: {
    title: 'Inventory Threshold Alerter API',
    version: '1.0.0',
    description: 'Assignment 110 - track product stock and log every stock change.',
  },
  paths: {
    '/api/products': {
      post: {
        summary: 'Add a new product',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/NewProduct' },
              example: { product_name: 'Webcam', stock_count: 10, threshold_limit: 4 },
            },
          },
        },
        responses: {
          201: {
            description: 'The created product',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } },
          },
          400: { ...error, description: 'Invalid input or malformed JSON' },
          409: { ...error, description: 'A product with this name already exists' },
        },
      },
      get: {
        summary: 'List all products',
        responses: {
          200: {
            description: 'All products',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
              },
            },
          },
        },
      },
    },
    '/api/stock-update': {
      post: {
        summary: 'Change a product\'s stock (+ or -) and log it',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/StockUpdateRequest' },
              example: { product_id: 1, change: -3, note: 'Sold 3 online' },
            },
          },
        },
        responses: {
          200: {
            description: 'Updated product and the new log entry',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    product: { $ref: '#/components/schemas/Product' },
                    log: { $ref: '#/components/schemas/Log' },
                  },
                },
              },
            },
          },
          400: { ...error, description: 'Invalid input or malformed JSON' },
          404: { ...error, description: 'Product not found' },
          422: { ...error, description: 'Stock cannot go below 0' },
        },
      },
    },
    '/api/logs': {
      get: {
        summary: 'Recent stock changes, newest first',
        parameters: [
          {
            name: 'limit',
            in: 'query',
            description: 'How many entries to return (1-50)',
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
          },
        ],
        responses: {
          200: {
            description: 'Log entries',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Log' } },
              },
            },
          },
          400: { ...error, description: 'Invalid limit' },
        },
      },
    },
  },
  components: {
    schemas: {
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          product_name: { type: 'string', example: 'Wireless Mouse' },
          stock_count: { type: 'integer', example: 9 },
          threshold_limit: { type: 'integer', example: 5 },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      NewProduct: {
        type: 'object',
        required: ['product_name', 'stock_count', 'threshold_limit'],
        properties: {
          product_name: { type: 'string', maxLength: 100, example: 'Webcam' },
          stock_count: { type: 'integer', minimum: 0, example: 10 },
          threshold_limit: { type: 'integer', minimum: 0, example: 4 },
        },
      },
      StockUpdateRequest: {
        type: 'object',
        required: ['product_id', 'change'],
        properties: {
          product_id: { type: 'integer', minimum: 1, example: 1 },
          change: { type: 'integer', description: 'Signed amount, cannot be 0', example: -3 },
          note: { type: 'string', maxLength: 500, example: 'Sold 3 online' },
        },
      },
      Log: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          product_id: { type: 'integer' },
          product_name: { type: 'string' },
          change_amount: { type: 'integer' },
          previous_stock: { type: 'integer' },
          new_stock: { type: 'integer' },
          note: { type: 'string', nullable: true },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Product 99 not found' } },
      },
    },
  },
};
