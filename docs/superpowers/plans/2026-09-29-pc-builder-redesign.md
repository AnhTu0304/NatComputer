# Kế Hoạch Triển Khai: Tái Tạo Trang Xây Dựng & Build PC

- **Spec:** `docs/superpowers/specs/2026-09-29-pc-builder-redesign.md`
- **Mục tiêu:** Tái tạo trang Build PC theo đúng 100% thiết kế ảnh mẫu, bổ sung cơ sở dữ liệu linh kiện 9 danh mục, tối ưu React và dọn dẹp mã nguồn cũ.

---

### Task 1: Cơ Sở Dữ Liệu & API Linh Kiện Máy Tính
- **Files:** `backend/data/db.json`, `backend/src/models/ProductModel.js`, `backend/src/controllers/productController.js`
- **Nội dung thực hiện:**
  - Bổ sung danh mục và bộ dữ liệu sản phẩm linh kiện đa dạng cho 9 nhóm:
    1. CPU (Intel Core i3, i5, i7, i9; AMD Ryzen 5, 7, 9)
    2. MAINBOARD (ASUS, MSI, Gigabyte socket LGA1700, AM5)
    3. RAM (DDR4, DDR5 8GB, 16GB, 32GB, 64GB)
    4. CARD ĐỒ HỌA (RTX 3060, 4060, 4070, 4080, 4090, RX 6600, 7800 XT)
    5. Ổ CỨNG (SSD NVMe Gen3, Gen4 500GB, 1TB, 2TB)
    6. NGUỒN PSU (550W, 650W, 750W, 850W, 1000W 80 Plus Bronze/Gold)
    7. TẢN NHIỆT (Tản khí, Tản nhiệt nước AIO 240mm, 360mm)
    8. VỎ CASE (M-ATX, ATX, Bể cá Panorama)
    9. MÀN HÌNH (24 inch, 27 inch, 32 inch 144Hz - 240Hz)
  - Đảm bảo API `GET /api/products?category=...&search=...` trả về đầy đủ, chính xác.

---

### Task 2: Xây Dựng Các Component Giao Diện PC Builder Mới
- **Files:**
  - `frontend/src/components/pc-builder/PcBuilderTable.jsx`
  - `frontend/src/components/pc-builder/PartSelectionModal.jsx`
  - `frontend/src/components/pc-builder/BuildPrintModal.jsx`
- **Nội dung thực hiện:**
  - `PcBuilderTable.jsx`:
    - Tiêu đề trung tâm: `CHỌN LINH KIỆN XÂY DỰNG CẤU HÌNH`.
    - Thanh điều khiển trên: Nút đỏ `LÀM MỚI ↺` bên trái, `Chi phí dự tính: 0 đ` (chữ đỏ đậm) bên phải.
    - Bảng hiển thị 9 hàng linh kiện chuẩn từ 1 đến 9:
      - 1. CPU -> Nút đỏ `+ Chọn CPU`
      - 2. MAINBOARD -> Nút đỏ `+ Chọn Mainboard`
      - 3. RAM -> Nút đỏ `+ Chọn RAM`
      - 4. CARD ĐỒ HỌA -> Nút đỏ `+ Chọn Card Đồ Họa`
      - 5. Ổ CỨNG -> Nút đỏ `+ Chọn Ổ Cứng`
      - 6. NGUỒN (PSU) -> Nút đỏ `+ Chọn Nguồn (PSU)`
      - 7. TẢN NHIỆT -> Nút đỏ `+ Chọn Tản Nhiệt`
      - 8. VỎ CASE -> Nút đỏ `+ Chọn Vỏ Case`
      - 9. MÀN HÌNH -> Nút đỏ `+ Chọn Màn Hình`
    - Khi có linh kiện được chọn: Hiển thị ảnh, tên, đơn giá, số lượng, nút Đổi và nút Xóa.
    - Cảnh báo tương thích socket (CPU vs Mainboard) và công suất nguồn PSU.
    - Thanh dưới: `Chi phí dự tính`, Nút "Thêm vào giỏ hàng", Nút "In / Xuất cấu hình".
  - `PartSelectionModal.jsx`: Modal tìm kiếm linh kiện nhanh, lọc hãng, danh sách trực quan.
  - `BuildPrintModal.jsx`: Giao diện phiếu báo giá cấu hình PC Nat Computer đẹp mắt để in hoặc lưu file.

---

### Task 3: Tích Hợp Vào `BuildPage.jsx` & Kết Nối Giỏ Hàng
- **Files:** `frontend/src/pages/BuildPage.jsx`
- **Nội dung thực hiện:**
  - Kết nối với hàm `onAddToCart` để cho phép người dùng thêm cùng lúc toàn bộ cấu hình PC vừa tạo vào giỏ hàng.
  - Hỗ trợ lưu tạm cấu hình vào `localStorage` để khi F5 không bị mất cấu hình đang build dở.

---

### Task 4: Dọn Dẹp Mã Nguồn Cũ (Refactoring & Clean-up)
- **Files:** `frontend/src/components/ThreeDBuilderSection.jsx`, `frontend/src/components/ThreeDCanvas.jsx`
- **Nội dung thực hiện:**
  - Loại bỏ các file và logic 3D không còn dùng tới trên trang build để giảm dung lượng bundle và tăng tốc độ load trang lên tối đa.

---

### Task 5: Kiểm Thử & Xác Minh Hoàn Chỉnh (Verification)
- **Nội dung thực hiện:**
  - Chạy backend test kiểm tra API danh mục linh kiện.
  - Chạy frontend build/lint kiểm tra không có lỗi syntax hoặc import gãy.
  - Xác minh giao diện và chức năng chọn linh kiện, tính tiền, reset, add to cart.
