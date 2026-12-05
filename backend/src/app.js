require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { dbModule } = require('./config/dbHelper');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const emailRoutes = require('./routes/emailRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();

app.set('trust proxy', 1);
app.use(helmet());

const corsOrigin = process.env.CORS_ORIGIN;
app.use(cors(
  corsOrigin && corsOrigin !== '*'
    ? { origin: corsOrigin.split(',').map(s => s.trim()), credentials: true }
    : undefined
));
app.use(express.json());

// Request logging to stdout/stderr for container observability (skipped in test)
if (process.env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const durationMs = Date.now() - start;
      const line = `${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`;
      if (res.statusCode >= 500) {
        console.error(line);
      } else {
        console.log(line);
      }
    });
    next();
  });
}

// Health Check API (/health always checks DB; /api/health checks DB when HEALTH_STRICT_DB=true)
async function handleHealthCheck(req, res) {
  const strictDb = process.env.HEALTH_STRICT_DB === 'true';
  let dbOk = false;
  let dbError = null;

  try {
    await dbModule.checkConnection();
    dbOk = true;
  } catch (err) {
    dbError = err.message;
    if (strictDb || req.path === '/health') {
      console.error(`❌ Healthcheck DB error on ${req.path}:`, err.message);
    }
  }

  if (!dbOk && (req.path === '/health' || strictDb)) {
    return res.status(503).json({
      status: 'ERROR',
      message: 'Database dependency unavailable',
      postgres: 'Disconnected',
      error: dbError,
      timestamp: new Date()
    });
  }

  return res.status(200).json({
    status: 'OK',
    message: 'NAT Computer Backend API is running clean (MVC Architecture)',
    postgres: dbOk ? 'Connected' : (dbModule.getIsPostgresConnected() ? 'Connected' : 'Fallback DB'),
    timestamp: new Date()
  });
}

app.get('/health', handleHealthCheck);
app.get('/api/health', handleHealthCheck);

// Mount modular MVC Routes
app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api', orderRoutes);
app.use('/api', paymentRoutes);
app.use('/api', emailRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

// Global error logger to stderr
app.use((err, req, res, _next) => {
  console.error('❌ Unhandled Express error:', err.stack || err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message
  });
});

module.exports = app;
