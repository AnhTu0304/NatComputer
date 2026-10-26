const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const SERVER_ID = process.env.SERVER_ID || 'unknown-web-node';

// Kết nối thông qua HAProxy Routing Proxy duy nhất
const pool = new Pool({
  host: process.env.DB_HOST || 'haproxy-db',
  port: parseInt(process.env.DB_PORT || '5000', 10),
  database: process.env.DB_NAME || 'computernat_db',
  user: process.env.DB_USER || 'ecom_user',
  password: process.env.DB_PASS || 'ecom_pass_secure',
  connectionTimeoutMillis: 3000,
  idleTimeoutMillis: 10000,
  max: 15,
  ssl: { rejectUnauthorized: false }
});

pool.on('error', (err) => {
  console.error(`[${SERVER_ID}] Unexpected database client error:`, err.message);
});

// Endpoint 1: Healthcheck
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    server_id: SERVER_ID,
    timestamp: new Date().toISOString()
  });
});

// Endpoint 2: GET /api/products - Xem danh mục linh kiện máy tính
app.get('/api/products', async (req, res) => {
  try {
    const dbQuery = await pool.query(
      'SELECT id, name, category, price, stock_quantity, created_at, inet_server_addr() AS db_host FROM products ORDER BY id ASC'
    );
    res.json({
      status: 'success',
      served_by_web: SERVER_ID,
      connected_db_node: dbQuery.rows[0]?.db_host || 'connected',
      count: dbQuery.rows.length,
      data: dbQuery.rows
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      served_by_web: SERVER_ID,
      message: 'Database query failed: ' + err.message
    });
  }
});

// Endpoint 3: POST /api/orders - Đặt mua linh kiện (Thao tác Ghi với Transaction ACID)
app.post('/api/orders', async (req, res) => {
  const { productId, quantity } = req.body;
  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({
      status: 'fail',
      error: 'productId và quantity (> 0) là bắt buộc'
    });
  }

  let client;
  try {
    client = await pool.connect();
  } catch (connErr) {
    return res.status(503).json({
      status: 'error',
      served_by_web: SERVER_ID,
      message: 'Không thể kết nối đến Database Proxy: ' + connErr.message
    });
  }

  try {
    await client.query('BEGIN');

    // 1. Kiểm tra tồn kho và khóa bản ghi
    const prodRes = await client.query(
      'SELECT id, name, price, stock_quantity, inet_server_addr() AS db_host FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );

    if (prodRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        status: 'fail',
        served_by_web: SERVER_ID,
        error: 'Sản phẩm không tồn tại trong hệ thống'
      });
    }

    const product = prodRes.rows[0];
    if (product.stock_quantity < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        status: 'fail',
        served_by_web: SERVER_ID,
        error: `Số lượng tồn kho không đủ (Còn ${product.stock_quantity}, yêu cầu ${quantity})`
      });
    }

    // 2. Trừ số lượng tồn kho
    await client.query(
      'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
      [quantity, productId]
    );

    const totalAmount = parseFloat(product.price) * quantity;

    // 3. Tạo bản ghi đơn hàng
    const orderRes = await client.query(
      'INSERT INTO orders (product_id, quantity, total_amount, served_by_node) VALUES ($1, $2, $3, $4) RETURNING *',
      [productId, quantity, totalAmount, SERVER_ID]
    );

    await client.query('COMMIT');

    res.status(201).json({
      status: 'success',
      message: 'Đặt hàng thành công!',
      served_by_web: SERVER_ID,
      written_to_db_node: product.db_host,
      order: orderRes.rows[0]
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({
      status: 'error',
      served_by_web: SERVER_ID,
      message: 'Transaction failed: ' + err.message
    });
  } finally {
    client.release();
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[${SERVER_ID}] Computer E-Commerce Web Service running on port ${PORT}`);
});
