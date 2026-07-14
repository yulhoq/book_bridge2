const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const hpp = require('hpp');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

const env = require('./config/env');
const apiRoutes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const notFound = require('./middleware/notFound.middleware');
const errorHandler = require('./middleware/error.middleware');

const app = express();

// Trust the first proxy hop (Vercel/most PaaS) so req.ip / rate-limiting
// and secure cookies behave correctly behind a load balancer.
app.set('trust proxy', 1);

// ---- Security & parsing middleware ----
app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl === '*' ? true : env.clientUrl.split(',').map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());
app.use(mongoSanitize()); // strips $/. keys that could be used for NoSQL/operator injection
app.use(xss()); // sanitizes user input from malicious HTML/JS
app.use(hpp()); // protects against HTTP parameter pollution

if (!env.isProduction) {
  app.use(morgan('dev'));
}

// ---- Rate limiting (applied to all /api routes) ----
app.use('/api', apiLimiter);

// ---- Routes ----
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Campus Book Sharing Platform API',
    version: '1.0.0',
  });
});

app.use('/api/v1', apiRoutes);

// ---- 404 + centralized error handling ----
app.use(notFound);
app.use(errorHandler);

module.exports = app;
