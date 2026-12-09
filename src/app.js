const path = require('node:path');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const config = require('./config/environment');
const swaggerSpec = require('./config/swagger');
const { uploadRoot } = require('./config/upload');
const {
  errorHandler,
  notFound,
} = require('./middlewares/errorHandler');
const routes = require('./routes');
const ApiError = require('./utils/ApiError');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || config.corsOrigins.includes(origin.replace(/\/+$/, ''))) {
        callback(null, true);
        return;
      }

      callback(new ApiError(403, 'This origin is not allowed by CORS.'));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(
  '/uploads',
  express.static(path.resolve(uploadRoot), {
    dotfiles: 'deny',
    index: false,
    maxAge: '1h',
  }),
);

app.get('/api-docs.json', (request, response) => {
  response.json(swaggerSpec);
});
app.use(
  '/api-docs',
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
  }),
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec),
);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
