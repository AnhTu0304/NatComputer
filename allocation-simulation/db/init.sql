-- =============================================================================
-- COMPUTER E-COMMERCE ALLOCATION VIEW SIMULATION
-- Database Schema & Initial Product Catalog
-- =============================================================================

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    stock_quantity INT NOT NULL CHECK (stock_quantity >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    product_id INT REFERENCES products(id),
    quantity INT NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    served_by_node VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed danh mục Laptop & Linh kiện PC
INSERT INTO products (name, category, price, stock_quantity) VALUES
('Laptop Gaming ASUS ROG Strix G16 (i9-14900HX, RTX 4070)', 'Laptop', 46990000.00, 15),
('CPU Intel Core i9-14900K (Up to 6.0GHz, 24 Cores)', 'Linh kiện PC', 14890000.00, 25),
('VGA ASUS TUF Gaming GeForce RTX 4080 Super 16GB', 'Linh kiện PC', 29500000.00, 8),
('RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz', 'Linh kiện PC', 3250000.00, 40),
('SSD Samsung 990 PRO 2TB PCIe Gen 4.0 NVMe', 'Linh kiện PC', 4590000.00, 30)
ON CONFLICT DO NOTHING;

-- Phân quyền cho ứng dụng Web kết nối
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO ecom_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO ecom_user;
