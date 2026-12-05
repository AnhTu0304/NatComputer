require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { initSocket } = require('./src/services/socketManager');

const PORT = parseInt(process.env.PORT || '5000', 10);
const HOST = process.env.HOST || '0.0.0.0';

// Create HTTP server and attach Socket.io
const server = http.createServer(app);
initSocket(server);

// Bind server instance to app for testing & lifecycle management
app.server = server;

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`🚀 NAT Computer Backend Server running (MVC Architecture) on http://${HOST}:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`🛑 Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      try {
        const dbModule = require('./db');
        await dbModule.pool.end();
      } catch (e) {}
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
