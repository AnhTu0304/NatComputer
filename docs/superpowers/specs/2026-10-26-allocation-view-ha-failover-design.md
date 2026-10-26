# Architectural Design Spec: Allocation View (High Availability & Failover)

- **Date:** 2026-10-26
- **Project:** Computer E-commerce Platform (`computernat`)
- **Author:** Chief Software Architect & DevOps Engineer
- **Target Infrastructure:** Docker & Docker Compose
- **Status:** Approved

---

## 1. Bối cảnh & Mục tiêu

Mục tiêu của thiết kế này là hiện thực hóa góc nhìn **Allocation View** (Góc nhìn phân bổ hạ tầng) cho hệ thống Computer E-Commerce, đáp ứng các tiêu chuẩn cao nhất về tính sẵn sàng cao (High Availability) và tự động phục hồi khi có sự cố (Automatic Failover):
1. **Web Tier:** Khả năng cân bằng tải Layer 7 (Nginx Round-Robin), phân tán lưu lượng đến 2 Web Node hoàn toàn không lưu trạng thái (Stateless).
2. **Proxy Tier:** HAProxy đóng vai trò điểm truy cập Database tập trung, tự động kiểm tra health check qua Patroni REST API để phân định chính xác node Master (ghi) và Replica (đọc).
3. **Data Tier:** Cụm cơ sở dữ liệu PostgreSQL 16 quản trị bởi Patroni, phối hợp cùng etcd (Distributed Consensus Store) để bảo đảm đồng thuận phân tán, Streaming Replication liên tục và tự động chuyển đổi Master khi node Leader bị sập mà không gián đoạn dịch vụ.

---

## 2. Kiến trúc Allocation View & Sơ đồ phân bổ

```mermaid
flowchart TD
    subgraph ClientZone ["Client Tier"]
        Client["User Request (HTTP)"]
    end

    subgraph EdgeTier ["Web Load Balancer (dmz-net)"]
        Nginx["nginx-lb:80\n(Round-Robin + Header X-Served-By)"]
    end

    subgraph AppTier ["Stateless Web Application Tier (app-net)"]
        Web1["ecom-web-1:3000\n(Node.js Express - Node 1)"]
        Web2["ecom-web-2:3000\n(Node.js Express - Node 2)"]
    end

    subgraph ProxyTier ["Database Routing Proxy Tier (db-net & app-net)"]
        HAP["haproxy-db\n(Port 5000: Write Master)\n(Port 5001: Read Replica)\n(Port 7000: Stats UI)"]
    end

    subgraph DataTier ["High-Availability Data Tier (db-net)"]
        ETCD["etcd-dcs:2379\n(DCS Key-Value Quorum)"]
        DB1["db-master\n(PostgreSQL 16 + Patroni :8008)"]
        DB2["db-replica\n(PostgreSQL 16 + Patroni :8008)"]
    end

    Client -->|:80| Nginx
    Nginx -->|Upstream| Web1
    Nginx -->|Upstream| Web2

    Web1 -->|PostgreSQL :5000| HAP
    Web2 -->|PostgreSQL :5000| HAP

    HAP -.->|Health Check GET :8008/primary| DB1
    HAP -.->|Health Check GET :8008/primary| DB2

    HAP ===>|Active Write Channel| DB1
    DB1 ===>|WAL Streaming Replication| DB2

    DB1 <--->|Keep-Alive Heartbeat| ETCD
    DB2 <--->|Watch Leader Key| ETCD
```

---

## 3. Ranh giới thành phần & Cấu hình chi tiết

### 3.1. Thư mục dự án: `allocation-simulation/`
```text
allocation-simulation/
├── docker-compose.yml
├── nginx/
│   └── nginx.conf
├── haproxy/
│   └── haproxy.cfg
├── db/
│   └── init.sql
└── app/
    ├── package.json
    ├── server.js
    └── Dockerfile
```

### 3.2. Mạng (Networks) & Phân quyền bảo mật
- `dmz-net`: Mạng ngoại vi kết nối Nginx và các Web App nodes.
- `app-net`: Mạng nội bộ kết nối Web App nodes tới HAProxy.
- `db-net`: Mạng cô lập dữ liệu kết nối HAProxy, etcd và các node Database. Web App không thể truy cập trực tiếp vào IP của database nodes mà bắt buộc đi qua HAProxy.

### 3.3. Dịch vụ & Trách nhiệm
1. **`etcd-dcs`**: Lưu trữ trạng thái cluster, khóa leader (leader lease) và bảo đảm tính đồng thuận.
2. **`db-master` & `db-replica`**: Spilo PostgreSQL 16 tích hợp Patroni. Port 5432 phục vụ truy vấn DB, port 8008 cung cấp REST API kiểm tra role.
3. **`haproxy-db`**: Cổng 5000 chuyển tiếp các kết nối ghi tới node trả về HTTP 200 tại `/primary`. Cổng 7000 cung cấp Dashboard thống kê.
4. **`ecom-web-1` & `ecom-web-2`**: Stateless Express server. Biến môi trường `SERVER_ID` giúp định danh node phục vụ.
5. **`nginx-lb`**: Cân bằng tải Round-Robin, đính kèm header `X-Served-By`.

---

## 4. Kịch bản kiểm thử & Tiêu chuẩn chấp thuận (Acceptance Criteria)

1. **Test 1 - Web Load Balancing:**
   - Khi gửi liên tiếp nhiều request tới `http://localhost/api/products`, header `X-Served-By` và trường `served_by_web` phải luân phiên giữa `ecom-web-node-01` và `ecom-web-node-02`.
2. **Test 2 - Web Node Resiliency:**
   - Khi chạy `docker stop ecom-web-1`, 100% request vẫn thành công qua `ecom-web-2`.
3. **Test 3 - DB Streaming Replication:**
   - Thao tác `POST /api/orders` trừ tồn kho và tạo đơn trên Master phải được phản ánh ngay lập tức trên Replica.
4. **Test 4 - Database Auto-Failover:**
   - Khi `docker stop db-master`, trong vòng < 10 giây:
     - `db-replica` tự động được promote làm Leader mới.
     - HAProxy cập nhật trạng thái health-check.
     - Thao tác `POST /api/orders` tiếp tục thành công mà không cần sửa cấu hình Web App.
