# Implementation Plan: Mô Phỏng Allocation View (HA & Failover) Bằng Docker Compose

- **Spec:** `docs/superpowers/specs/2026-10-26-allocation-view-ha-failover-design.md`
- **Mục tiêu:** Xây dựng toàn bộ mã nguồn, cấu hình và kịch bản chạy/test mô phỏng cụm Computer E-Commerce High Availability (Nginx -> 2 Web Apps -> HAProxy -> PostgreSQL HA Patroni/etcd) tại thư mục `allocation-simulation/`.

---

### Task 1: Khởi tạo cấu trúc thư mục & Database Init Script
- **Files:**
  - `allocation-simulation/db/init.sql`
- **Nội dung thực hiện:**
  - Định nghĩa bảng `products` (với danh mục, giá, tồn kho `CHECK >= 0`) và bảng `orders`.
  - Seed các sản phẩm máy tính và linh kiện PC thực tế (Laptop ASUS ROG, CPU i9-14900K, RTX 4080 Super, RAM Corsair DDR5, SSD Samsung 990 Pro).

---

### Task 2: Cấu hình Tầng Proxy & Load Balancer
- **Files:**
  - `allocation-simulation/nginx/nginx.conf`
  - `allocation-simulation/haproxy/haproxy.cfg`
- **Nội dung thực hiện:**
  - `nginx.conf`: Round-Robin upstream trỏ vào `ecom-web-1:3000` và `ecom-web-2:3000`. Đính kèm header `X-Served-By $upstream_addr`. Cấu hình `proxy_next_upstream` để tự động chuyển node khi lỗi.
  - `haproxy.cfg`: Cấu hình frontend 5000 (Write) với backend kiểm tra Patroni endpoint `GET /primary` (Port 8008). Thêm giao diện giám sát HAProxy Stats trên cổng 7000.

---

### Task 3: Phát triển Stateless Web Application (Node.js + Express)
- **Files:**
  - `allocation-simulation/app/package.json`
  - `allocation-simulation/app/server.js`
  - `allocation-simulation/app/Dockerfile`
- **Nội dung thực hiện:**
  - Tạo Express application kết nối tới Database qua HAProxy (`DB_HOST=haproxy-db:5000`).
  - Endpoint `GET /health`: Kiểm tra node alive và trả về `SERVER_ID`.
  - Endpoint `GET /api/products`: Đọc danh sách linh kiện và địa chỉ IP thực tế của node DB đang kết nối (`inet_server_addr()`).
  - Endpoint `POST /api/orders`: Thực hiện transaction kiểm tra tồn kho, trừ tồn kho và tạo order, trả về `SERVER_ID` và `db_host`.
  - Viết `Dockerfile` tối ưu dựa trên `node:20-alpine`.

---

### Task 4: Xây dựng `docker-compose.yml` Hoàn Chỉnh
- **Files:**
  - `allocation-simulation/docker-compose.yml`
- **Nội dung thực hiện:**
  - Định nghĩa 3 networks phân tầng: `dmz-net`, `app-net`, `db-net`.
  - Service `etcd-dcs` làm Distributed Consensus Store.
  - Services `db-master` & `db-replica` sử dụng image Spilo PostgreSQL 16 + Patroni.
  - Service `haproxy-db` quản lý routing kết nối DB.
  - Services `ecom-web-1` & `ecom-web-2` với biến môi trường `SERVER_ID` khác nhau.
  - Service `nginx-lb` mở cổng 80 tiếp nhận request người dùng.

---

### Task 5: Tạo Script Kiểm Thử Tự Động & Hướng Dẫn Vận Hành
- **Files:**
  - `allocation-simulation/test-ha-failover.ps1`
  - `allocation-simulation/README.md`
- **Nội dung thực hiện:**
  - Script PowerShell `test-ha-failover.ps1` tự động chạy 4 kịch bản:
    1. Kiểm tra Web Round-Robin.
    2. Tắt `ecom-web-1` kiểm tra chịu lỗi Web.
    3. Đặt hàng kiểm tra Streaming Replication.
    4. Tắt `db-master` kiểm tra Patroni auto-failover sang `db-replica` và đặt hàng thành công.
  - Hướng dẫn chi tiết cách chạy và giải thích từng bước cho hội đồng.
