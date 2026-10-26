# Mô Phỏng Hạ Tầng Allocation View (High Availability & Failover)

Thư mục này chứa toàn bộ cấu hình và mã nguồn để mô phỏng chính xác mô hình **Allocation View** cho dự án **Computer E-Commerce**:
- **Nginx (Port 80):** Web Load Balancer thực hiện cân bằng tải Round-Robin và trả về header `X-Served-By`.
- **Node.js Express (`ecom-web-1`, `ecom-web-2`):** Stateless Web Application Servers.
- **HAProxy (Port 5000, 5001, 7000):** Database Routing Proxy định tuyến các câu lệnh ghi tới Master thông qua kiểm tra Patroni REST API (`/primary`).
- **PostgreSQL 16 HA Cluster (`db-master`, `db-replica`):** Tự động đồng bộ Streaming Replication và Auto-Failover quản trị bởi **Patroni** cùng **etcd**.

---

## 1. Cấu Trúc Thư Mục
```text
allocation-simulation/
├── docker-compose.yml          # Định nghĩa toàn bộ 7 containers, 3 networks và volumes
├── test-ha-failover.ps1        # Script PowerShell tự động chạy toàn bộ 4 kịch bản kiểm thử
├── nginx/
│   └── nginx.conf             # Cấu hình cân bằng tải Round-Robin & Header X-Served-By
├── haproxy/
│   └── haproxy.cfg            # Cấu hình định tuyến Write/Read DB & Dashboard :7000
├── db/
│   └── init.sql               # Bảng products, orders và seed linh kiện PC
└── app/
    ├── package.json           # Khai báo express, pg, cors
    ├── server.js              # Web API (/health, /api/products, /api/orders)
    └── Dockerfile             # Multi-stage image Node.js 20 Alpine
```

---

## 2. Hướng Dẫn Chạy & Demo

### Cách 1: Chạy Tự Động Toàn Bộ Kịch Bản (Khuyên Dùng Để Báo Cáo)
Mở PowerShell tại thư mục `allocation-simulation` và chạy:
```powershell
.\test-ha-failover.ps1
```
Script sẽ tự động chạy lần lượt 4 kịch bản:
1. **Kiểm tra Web Round-Robin:** In ra header `X-Served-By` và trường `served_by_web` luân phiên giữa 2 web container.
2. **Kiểm tra chịu lỗi tầng Web:** Tắt `ecom-web-1` bằng `docker stop`, chứng minh Nginx tự động phục vụ 100% qua `ecom-web-2`.
3. **Kiểm tra Streaming Replication:** Thực hiện đặt hàng trừ tồn kho trên Master và truy vấn trực tiếp kiểm tra dữ liệu lập tức xuất hiện trên Replica.
4. **Kiểm tra Auto-Failover Database:** Tắt đột ngột `db-master`, theo dõi `db-replica` được bầu làm Master mới, và đặt hàng thành công trên Master mới mà không gián đoạn Web App.

---

### Cách 2: Chạy Từng Lệnh Thủ Công Khi Thuyết Trình

#### Bước 1: Khởi động hệ thống
```powershell
docker compose up -d --build
docker compose ps
```
Truy cập giao diện HAProxy: [http://localhost:7000](http://localhost:7000)

#### Bước 2: Thử nghiệm cân bằng tải Web (Demo 1)
```powershell
curl.exe -i http://localhost/api/products
curl.exe -i http://localhost/api/products
```

#### Bước 3: Thử nghiệm chịu lỗi Web Server (Demo 2)
```powershell
docker stop ecom-web-1
curl.exe http://localhost/api/products
docker start ecom-web-1
```

#### Bước 4: Thử nghiệm Giao dịch & Đồng bộ Database (Demo 3)
```powershell
curl.exe -X POST http://localhost/api/orders -H "Content-Type: application/json" -d "{\"productId\": 3, \"quantity\": 2}"
docker exec -i db-replica psql -U postgres -d computernat_db -c "SELECT id, name, stock_quantity FROM products WHERE id = 3;"
```

#### Bước 5: Thử nghiệm Auto-Failover DB Master (Demo 4)
```powershell
docker stop db-master
Start-Sleep -Seconds 8
docker logs --tail 15 db-replica
curl.exe -X POST http://localhost/api/orders -H "Content-Type: application/json" -d "{\"productId\": 1, \"quantity\": 1}"
```
