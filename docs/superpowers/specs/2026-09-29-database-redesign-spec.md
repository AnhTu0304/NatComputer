# Thiết Kế Chi Tiết: Chuẩn Hóa Cơ Sở Dữ Liệu PostgreSQL (Nat Computer)

- **Ngày tạo:** 2026-09-29
- **Trạng thái:** Đã phê duyệt (Approved)
- **Tác giả:** Antigravity Team & Lead Developer

---

## 1. Tổng Quan (Overview)

### 1.1. Mục tiêu
Chuẩn hóa và nâng cấp toàn diện cơ sở dữ liệu PostgreSQL cho sàn thương mại điện tử linh kiện máy tính **Nat Computer** nhằm đạt chuẩn 3NF (Third Normal Form), thiết lập quan hệ chặt chẽ giữa các bảng bằng Foreign Keys, tối ưu hóa tốc độ truy vấn với hệ thống Indexes chuyên sâu, và tự động hóa các quy tắc toàn vẹn dữ liệu (tồn kho, rating, audit trail, updated_at) thông qua Stored Functions & Triggers.

### 1.2. Yêu cầu then chốt
- **Bảo toàn dữ liệu (Safe Migration):** Không xóa hay làm gián đoạn các bảng/bản ghi hiện có (`users`, `categories`, `products`, `orders`, `order_items`, `payments`, `banners`, `notifications`, `coupons`).
- **Khả năng tương thích ngược 100%:** Toàn bộ API Backend hiện tại và Frontend không bị lỗi hay phát sinh hành vi bất thường.
- **Tự động hóa ở tầng Database:** Giảm thiểu rủi ro chênh lệch số liệu giữa Backend và Database khi có nhiều luồng xử lý đồng thời (Race condition) qua Triggers.

---

## 2. Kiến Trúc & Thiết Kế Bảng (Schema Architecture)

### 2.1. Sơ đồ Thực Thể - Quan Hệ (ERD)

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS ||--o{ PRODUCT_REVIEWS : "writes"
    CATEGORIES ||--o{ PRODUCTS : "categorizes"
    PRODUCTS ||--o{ ORDER_ITEMS : "included_in"
    PRODUCTS ||--o{ PRODUCT_REVIEWS : "receives"
    PRODUCTS ||--o{ INVENTORY_LOGS : "tracks_stock"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "has"
    ORDERS ||--o{ AUDIT_LOGS : "logs_history"
    ORDERS ||--o{ SENT_EMAILS : "sends"
    ORDERS ||--o{ NOTIFICATIONS : "triggers"
    COUPONS ||--o{ ORDERS : "applies_to"

    USERS {
        varchar id PK
        varchar name
        varchar email UK
        varchar phone
        varchar password
        varchar role
        text address
        varchar city
        varchar district
        text avatar_url
        timestamp created_at
        timestamp updated_at
    }

    CATEGORIES {
        varchar id PK
        varchar name
        varchar slug UK
        text description
        timestamp created_at
        timestamp updated_at
    }

    PRODUCTS {
        varchar id PK
        varchar category_id FK
        varchar name
        decimal price
        decimal original_price
        int stock_quantity
        decimal rating
        int reviews_count
        varchar badge
        text image_url
        jsonb specs_json
        int warranty_months
        timestamp created_at
        timestamp updated_at
    }

    ORDERS {
        varchar id PK
        varchar user_id FK
        varchar coupon_code
        varchar customer_name
        varchar customer_email
        varchar customer_phone
        text shipping_address
        varchar payment_method
        varchar payment_status
        varchar order_status
        decimal total_amount
        timestamp created_at
        timestamp updated_at
    }

    ORDER_ITEMS {
        serial id PK
        varchar order_id FK
        varchar product_id FK
        varchar product_name
        int quantity
        decimal unit_price
        text specs_breakdown
    }

    PAYMENTS {
        varchar id PK
        varchar order_id FK
        varchar gateway
        varchar transaction_code UK
        decimal amount
        varchar status
        timestamp created_at
        timestamp updated_at
    }

    PRODUCT_REVIEWS {
        varchar id PK
        varchar product_id FK
        varchar user_id FK
        int rating
        text comment
        boolean is_verified_purchase
        timestamp created_at
        timestamp updated_at
    }

    INVENTORY_LOGS {
        serial id PK
        varchar product_id FK
        varchar order_id FK
        int change_amount
        int current_stock
        varchar reason
        timestamp created_at
    }

    AUDIT_LOGS {
        serial id PK
        varchar order_id FK
        varchar entity_type
        varchar actor
        varchar old_status
        varchar new_status
        text notes
        timestamp created_at
    }

    SENT_EMAILS {
        varchar id PK
        varchar order_id FK
        varchar recipient_email
        varchar subject
        varchar template
        varchar status
        text error_message
        timestamp created_at
    }
```

---

## 3. Chi Tiết Ràng Buộc & Bảng Mới (Normalized Schema & Constraints)

### 3.1. Các bảng được nâng cấp bổ sung Foreign Key & `updated_at`:
1. `users`:
   - Thêm cột `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`.
2. `categories`:
   - Thêm cột `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`.
3. `products`:
   - Thêm cột `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`.
   - Thêm Foreign Key: `CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL`.
   - Ràng buộc: `CHECK (price >= 0)`, `CHECK (stock_quantity >= 0)`.
4. `orders`:
   - Thêm cột `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`.
   - Thêm Foreign Key: `CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL`.
   - Ràng buộc trạng thái:
     - `payment_status`: `pending`, `paid`, `failed`, `refunded`.
     - `order_status`: `processing`, `shipping`, `delivered`, `cancelled`.
5. `order_items`:
   - Thêm Foreign Key: `CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL`.
   - Ràng buộc: `CHECK (quantity > 0)`, `CHECK (unit_price >= 0)`.
6. `payments`:
   - Thêm cột `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`.
   - Khóa ngoại `order_id REFERENCES orders(id) ON DELETE CASCADE` đã có sẵn, chuẩn hóa chỉ mục tra cứu.

### 3.2. Bốn Bảng Mới Bổ Sung:
1. **`product_reviews`**:
   - `id VARCHAR(50) PRIMARY KEY`
   - `product_id VARCHAR(50) NOT NULL REFERENCES products(id) ON DELETE CASCADE`
   - `user_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL`
   - `rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5)`
   - `comment TEXT`
   - `is_verified_purchase BOOLEAN DEFAULT FALSE`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`
   - `updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

2. **`inventory_logs`**:
   - `id SERIAL PRIMARY KEY`
   - `product_id VARCHAR(50) NOT NULL REFERENCES products(id) ON DELETE CASCADE`
   - `order_id VARCHAR(50) REFERENCES orders(id) ON DELETE SET NULL`
   - `change_amount INT NOT NULL` (giảm: âm, tăng: dương)
   - `current_stock INT NOT NULL`
   - `reason VARCHAR(50) NOT NULL` (`order_paid`, `order_cancelled`, `admin_restock`, `initial_import`)
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

3. **`audit_logs`**:
   - `id SERIAL PRIMARY KEY`
   - `order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE`
   - `entity_type VARCHAR(50) DEFAULT 'order'`
   - `actor VARCHAR(50) DEFAULT 'system'` (`system`, `admin`, `webhook_sepay`)
   - `old_status VARCHAR(50)`
   - `new_status VARCHAR(50)`
   - `notes TEXT`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

4. **`sent_emails`**:
   - `id VARCHAR(50) PRIMARY KEY`
   - `order_id VARCHAR(50) REFERENCES orders(id) ON DELETE SET NULL`
   - `recipient_email VARCHAR(100) NOT NULL`
   - `subject VARCHAR(255) NOT NULL`
   - `template VARCHAR(50) NOT NULL` (`order_payment_confirmed`, `order_shipped`)
   - `status VARCHAR(20) DEFAULT 'sent'` (`sent`, `failed`)
   - `error_message TEXT`
   - `created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`

---

## 4. Hệ Thống Chỉ Mục Tối Ưu (Indexes)

| Tên Index | Bảng | Kiểu | Cột / Điều Kiện | Mục Đích |
| :--- | :--- | :--- | :--- | :--- |
| `idx_products_category_id` | `products` | B-Tree | `(category_id)` | Lọc sản phẩm theo danh mục |
| `idx_products_specs_gin` | `products` | GIN | `(specs_json)` | Lọc thông số phần cứng JSONB (RAM, CPU, GPU) |
| `idx_products_price` | `products` | B-Tree | `(price)` | Sắp xếp & lọc khoảng giá |
| `idx_orders_user_id` | `orders` | B-Tree | `(user_id)` | Lịch sử mua hàng của người dùng |
| `idx_orders_status_date` | `orders` | B-Tree | `(order_status, created_at DESC)` | Màn hình danh sách đơn Admin |
| `idx_orders_payment_status` | `orders` | B-Tree | `(payment_status)` | Truy vấn đơn hàng chờ thanh toán |
| `idx_order_items_order_id` | `order_items` | B-Tree | `(order_id)` | `JOIN` chi tiết đơn hàng |
| `idx_order_items_product_id`| `order_items` | B-Tree | `(product_id)` | Thống kê sản phẩm bán chạy |
| `idx_payments_order_id` | `payments` | B-Tree | `(order_id)` | Kiểm tra thanh toán theo đơn |
| `idx_payments_trans_code` | `payments` | B-Tree | `(transaction_code)` | Khớp lệnh nhanh Webhook SePay |
| `idx_coupons_active_code` | `coupons` | B-Tree Partial | `(code) WHERE is_active = TRUE` | Áp dụng mã coupon còn hiệu lực |
| `idx_reviews_product_id` | `product_reviews` | B-Tree | `(product_id)` | Tải danh sách đánh giá sản phẩm |
| `idx_inventory_product_id` | `inventory_logs` | B-Tree | `(product_id, created_at DESC)` | Kiểm kê lịch sử biến động kho |
| `idx_audit_order_id` | `audit_logs` | B-Tree | `(order_id, created_at DESC)` | Tra cứu lịch sử thay đổi đơn hàng |

---

## 5. PostgreSQL Stored Functions & Triggers

### 5.1. Trigger Tự Động Cập Nhật Thời Gian (`fn_set_updated_at`)
- Áp dụng trên: `users`, `categories`, `products`, `orders`, `payments`, `product_reviews`.
- Thực thi: `BEFORE UPDATE`.
- Logic: `NEW.updated_at = CURRENT_TIMESTAMP; RETURN NEW;`

### 5.2. Trigger Tự Động Tính Trung Bình Sao (`fn_recalculate_product_rating`)
- Áp dụng trên: `product_reviews`.
- Thực thi: `AFTER INSERT OR UPDATE OR DELETE`.
- Logic:
  ```sql
  UPDATE products
  SET 
      rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)), 5.0),
      reviews_count = (SELECT COUNT(*) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)),
      updated_at = CURRENT_TIMESTAMP
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  ```

### 5.3. Trigger Tự Động Đồng Bộ Tồn Kho Đơn Hàng (`fn_sync_order_inventory`)
- Áp dụng trên: `orders`.
- Thực thi: `AFTER UPDATE OF payment_status, order_status`.
- Logic:
  - Nếu chuyển từ `pending` sang `paid`:
    - Trừ `stock_quantity` của từng `product_id` trong `order_items`.
    - Ghi bản ghi vào `inventory_logs` với `reason = 'order_paid'`.
  - Nếu chuyển sang `cancelled` từ trạng thái đã thanh toán hoặc đang xử lý:
    - Cộng hoàn trả `stock_quantity`.
    - Ghi bản ghi vào `inventory_logs` với `reason = 'order_cancelled'`.

### 5.4. Trigger Tự Động Ghi Vết Lịch Sử Trạng Thái (`fn_audit_order_status_change`)
- Áp dụng trên: `orders`.
- Thực thi: `AFTER UPDATE`.
- Logic:
  - Kiểm tra `OLD.order_status IS DISTINCT FROM NEW.order_status OR OLD.payment_status IS DISTINCT FROM NEW.payment_status`.
  - Tự động `INSERT INTO audit_logs (order_id, entity_type, actor, old_status, new_status, notes)` với chi tiết thay đổi.

---

## 6. Chiến Lược Triển Khai An Toàn (Safe Migration Strategy)

1. **Tạo file Migration duy nhất:** `backend/migrations/20260929_database_normalization.sql`.
2. **Kỹ thuật Idempotency:**
   - Dùng `CREATE TABLE IF NOT EXISTS` cho các bảng mới.
   - Dùng `DO $$ BEGIN ... END $$` để kiểm tra sự tồn tại của Constraint trước khi `ALTER TABLE ... ADD CONSTRAINT`.
   - Dùng `CREATE OR REPLACE FUNCTION` và `DROP TRIGGER IF EXISTS ... CREATE TRIGGER`.
3. **Cập nhật `backend/db.js`:** Tích hợp việc tự động áp dụng migration khi khởi động server, đảm bảo môi trường Docker/Local/Production tự động đồng bộ.
4. **Kiểm thử hồi quy (Regression Testing):** Chạy toàn bộ 53 test backend và 72 test frontend để cam kết zero regression.
