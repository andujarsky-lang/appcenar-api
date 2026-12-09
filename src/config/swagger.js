const path = require('node:path');
const swaggerJsdoc = require('swagger-jsdoc');
const config = require('./environment');

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'AppCenar API',
      version: '1.0.0',
      description: 'REST API for the AppCenar ordering platform.',
    },
    servers: [
      {
        url: config.apiBaseUrl,
        description: config.environment,
      },
    ],
    tags: [
      {
        name: 'Auth',
        description: 'Account registration and activation.',
      },
      {
        name: 'Account',
        description: 'Authenticated role-specific profiles.',
      },
      {
        name: 'Configurations',
        description: 'Administrative system configuration.',
      },
      {
        name: 'Commerce Types',
        description: 'Commerce type administration and cascade deletion.',
      },
      {
        name: 'Admin Dashboard',
        description: 'Administrative dashboard metrics.',
      },
      {
        name: 'Admin Users',
        description: 'Administrative user management.',
      },
      {
        name: 'Addresses',
        description: 'Client address management.',
      },
      {
        name: 'Commerce Catalog',
        description: 'Client commerce discovery and catalogs.',
      },
      {
        name: 'Favorites',
        description: 'Client favorite commerce management.',
      },
      {
        name: 'Categories',
        description: 'Commerce-owned category management.',
      },
      {
        name: 'Products',
        description: 'Commerce-owned product management.',
      },
      {
        name: 'Orders',
        description: 'Client orders, commerce assignment, and delivery completion.',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      parameters: {
        Page: {
          in: 'query',
          name: 'page',
          schema: { type: 'integer', minimum: 1, default: 1 },
        },
        PageSize: {
          in: 'query',
          name: 'pageSize',
          schema: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 10,
          },
        },
        Search: {
          in: 'query',
          name: 'search',
          schema: { type: 'string', maxLength: 100 },
        },
        SortDirection: {
          in: 'query',
          name: 'sortDirection',
          schema: { type: 'string', enum: ['asc', 'desc'] },
        },
      },
      responses: {
        ValidationError: {
          description: 'Submitted data is invalid.',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error',
              },
            },
          },
        },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['status', 'message'],
          properties: {
            status: {
              type: 'integer',
              example: 400,
            },
            message: {
              type: 'string',
              example: 'The submitted data is invalid.',
            },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        UserRegistration: {
          type: 'object',
          required: [
            'firstName',
            'lastName',
            'phone',
            'email',
            'userName',
            'password',
            'confirmPassword',
            'profileImage',
          ],
          properties: {
            firstName: { type: 'string', example: 'Ana' },
            lastName: { type: 'string', example: 'Pérez' },
            phone: { type: 'string', example: '8095550101' },
            email: {
              type: 'string',
              format: 'email',
              example: 'ana@example.com',
            },
            userName: { type: 'string', example: 'ana.perez' },
            password: { type: 'string', format: 'password' },
            confirmPassword: { type: 'string', format: 'password' },
            profileImage: { type: 'string', format: 'binary' },
          },
        },
        CommerceRegistration: {
          type: 'object',
          required: [
            'name',
            'phone',
            'email',
            'userName',
            'openingTime',
            'closingTime',
            'commerceTypeId',
            'password',
            'confirmPassword',
            'logo',
          ],
          properties: {
            name: { type: 'string', example: 'Sabor Criollo' },
            description: { type: 'string' },
            phone: { type: 'string', example: '8095550200' },
            email: {
              type: 'string',
              format: 'email',
              example: 'commerce@example.com',
            },
            userName: { type: 'string', example: 'sabor.criollo' },
            openingTime: { type: 'string', example: '08:00' },
            closingTime: { type: 'string', example: '22:00' },
            commerceTypeId: {
              type: 'string',
              description: 'Active CommerceType identifier.',
            },
            password: { type: 'string', format: 'password' },
            confirmPassword: { type: 'string', format: 'password' },
            logo: { type: 'string', format: 'binary' },
          },
        },
      },
    },
  },
  apis: [
    path
      .resolve(__dirname, '..', 'routes', '*.js')
      .replaceAll(path.sep, '/'),
  ],
});

module.exports = swaggerSpec;
