# Thiết Kế Chi Tiết: Tái Cấu Trúc Trang Xây Dựng & Build PC (Nat Computer)

- **Ngày tạo:** 2026-09-29
- **Trạng thái:** Đã thống nhất yêu cầu (Approved by User)
- **Tác giả:** Antigravity Team & Lead Project Developer

---

## 1. Tổng Quan (Overview)

### 1.1. Mục tiêu
Thay thế toàn bộ mô-đun 3D Builder cũ (`ThreeDBuilderSection.jsx`, `ThreeDCanvas.jsx`) bằng giao diện trang **Xây Dựng Cấu Hình PC** chuyên nghiệp chuẩn thương mại điện tử (đúng theo thiết kế ảnh mẫu do khách hàng cung cấp). Đồng thời xây dựng cơ sở dữ liệu linh kiện đầy đủ 9 nhóm, cung cấp API linh hoạt và tối ưu hiệu năng toàn diện trên React.

### 1.2. Các yêu cầu cốt lõi
1. **Thiết kế UI chuẩn ảnh mẫu**:
   - Header: Tiêu đề in hoa `CHỌN LINH KIỆN XÂY DỰNG CẤU HÌNH`.
   - Top Bar: Bên trái là nút đỏ **`LÀM MỚI ↺`**, bên phải là **`Chi phí dự tính: [Số tiền] đ`** (màu đỏ đậm).
   - Danh sách 9 nhóm linh kiện đánh số thứ tự từ 1 đến 9:
     1. `1. CPU` $\rightarrow$ Nút đỏ `+ Chọn CPU`
     2. `2. MAINBOARD` $\rightarrow$ Nút đỏ `+ Chọn Mainboard`
     3. `3. RAM` $\rightarrow$ Nút đỏ `+ Chọn RAM`
     4. `4. CARD ĐỒ HỌA` $\rightarrow$ Nút đỏ `+ Chọn Card Đồ Họa`
     5. `5. Ổ CỨNG` $\rightarrow$ Nút đỏ `+ Chọn Ổ Cứng`
     6. `6. NGUỒN (PSU)` $\rightarrow$ Nút đỏ `+ Chọn Nguồn (PSU)`
     7. `7. TẢN NHIỆT` $\rightarrow$ Nút đỏ `+ Chọn Tản Nhiệt`
     8. `8. VỎ CASE` $\rightarrow$ Nút đỏ `+ Chọn Vỏ Case`
     9. `9. MÀN HÌNH` $\rightarrow$ Nút đỏ `+ Chọn Màn Hình`
   - Bottom Bar: Dòng **`Chi phí dự tính: [Số tiền] đ`** cùng các nút hành động thiết yếu: **Thêm vào giỏ hàng**, **In / Xuất cấu hình (PDF/Print)**.
2. **Tương tác linh kiện (Component Interaction)**:
   - Khi chưa chọn: Hàng hiển thị nút `+ Chọn [Tên linh kiện]`.
   - Khi đã chọn: Hiển thị ảnh thumbnail, tên sản phẩm, thông số/bảo hành, đơn giá, bộ tăng giảm số lượng (với RAM, SSD), nút Đổi và nút Xóa (thùng rác đỏ).
   - Modal Chọn linh kiện: Tìm kiếm theo tên, lọc theo thương hiệu, sắp xếp theo giá, hiển thị danh sách sản phẩm với nút "Chọn".
   - Kiểm tra tương thích cơ bản (CPU Socket vs Mainboard Socket, Công suất nguồn PSU vs VGA).
3. **Database & API Backend**:
   - Bổ sung và chuẩn hóa dữ liệu linh kiện máy tính vào cả PostgreSQL và file fallback `db.json` với 9 danh mục: `cpu`, `mainboard`, `ram`, `vga`, `ssd`, `psu`, `cooler`, `case`, `monitor`.
   - Cung cấp API `GET /api/products?category=...&search=...` mượt mà, hỗ trợ tìm kiếm linh kiện.
4. **Dọn dẹp mã nguồn cũ (Clean-up)**:
   - Xóa bỏ hoặc thay thế code 3D Builder cũ không cần thiết, loại bỏ rác mã nguồn thừa, đảm bảo bundle gọn nhẹ.

---

## 2. Kiến Trúc Dữ Liệu (Database & APIs)

### 2.1. Phân loại 9 danh mục linh kiện (Category Slugs)
| Số | Tên danh mục hiển thị | Category ID / Slug | Ví dụ sản phẩm tiêu biểu |
|---|---|---|---|
| 1 | CPU | `cat_cpu` / `cpu` | Intel Core i9-14900K, i7-14700K, AMD Ryzen 7 7800X3D, Ryzen 5 7600X |
| 2 | MAINBOARD | `cat_mainboard` / `mainboard` | ASUS ROG MAXIMUS Z790, MSI B760M MORTAR, GIGABYTE X670E AORUS |
| 3 | RAM | `cat_ram` / `ram` | Corsair Vengeance 32GB DDR5, Kingston Fury Beast 16GB DDR5 |
| 4 | CARD ĐỒ HỌA | `cat_vga` / `vga` | ASUS ROG Strix RTX 4090, MSI Gaming X RTX 4070 Ti, GIGABYTE RTX 4060 |
| 5 | Ổ CỨNG | `cat_ssd` / `ssd` | Samsung 990 PRO 2TB NVMe Gen4, Kingston KC3000 1TB NVMe |
| 6 | NGUỒN (PSU) | `cat_psu` / `psu` | Corsair RM1000e 1000W 80+ Gold, Seasonic Focus GX-850 850W Gold |
| 7 | TẢN NHIỆT | `cat_cooler` / `cooler` | DeepCool LT720 360mm ARGB, Thermalright Peerless Assassin 120 SE |
| 8 | VỎ CASE | `cat_case` / `case` | Lian Li O11 Dynamic EVO, NZXT H9 Flow, Montech Sky Two |
| 9 | MÀN HÌNH | `cat_monitor` / `cat_monitors` | LG UltraGear 27GR95QE OLED 240Hz, ASUS ROG Swift PG32UCDM 4K |

### 2.2. Chi tiết cấu trúc dữ liệu linh kiện
Mỗi sản phẩm linh kiện có cấu trúc:
```json
{
  "id": "cpu_i9_14900k",
  "name": "CPU Intel Core i9 14900K (Up to 6.0GHz, 24 Nhân 32 Luồng)",
  "category": "cat_cpu",
  "price": 15490000,
  "originalPrice": 16990000,
  "stockQuantity": 15,
  "image": "https://...",
  "specs": {
    "socket": "LGA1700",
    "tdp": 253,
    "cores": "24 Nhân 32 Luồng",
    "warranty": "36 Tháng"
  }
}
```

---

## 3. Kiến Trúc Giao Diện & Trải Nghiệm Người Dùng (UI/UX)

### 3.1. Trang `BuildPage.jsx`
- Layout dạng thẻ phẳng (clean white card with subtle borders), thiết kế chuẩn responsive cho desktop, tablet và mobile.
- **Top Bar**:
  - Nút **LÀM MỚI ↺** (`bg-[#e22718]` hoặc `bg-red-600` với hover effect). Nhấn xác nhận sẽ xóa toàn bộ linh kiện đã chọn về 0.
  - Phía bên phải: **Chi phí dự tính: [x.xxx.xxx] đ**.
- **Danh sách 9 hàng linh kiện**:
  - Hàng chưa có linh kiện: Số thứ tự + Tên in hoa đậm (VD: `1. CPU`), bên phải là nút đỏ `+ Chọn CPU`.
  - Hàng đã chọn linh kiện:
    - Ảnh thumbnail linh kiện (64x64px).
    - Cột thông tin: Tên sản phẩm, thông số chính (socket, bảo hành, v.v.).
    - Đơn giá sản phẩm VND đỏ nổi bật.
    - Bộ tăng giảm số lượng (+/-) cho RAM, Ổ cứng.
    - Nhóm nút thao tác: Nút "Đổi linh kiện" (đổi sang sản phẩm khác) và Nút "Xóa" (icon thùng rác).
- **Cảnh báo tương thích (Compatibility Badge)**:
  - Nếu Mainboard socket khác CPU socket (ví dụ LGA1700 vs AM5) -> Hiển thị thông báo màu vàng/đỏ khuyến cáo khách hàng.
  - Nếu Tổng công suất linh kiện vượt quá công suất nguồn PSU đã chọn -> Cảnh báo cần nâng cấp nguồn.
- **Bottom Bar**:
  - Hiển thị lại Chi phí dự tính.
  - Nút **"Thêm tất cả vào giỏ hàng"**: Tự động chuyển toàn bộ linh kiện đã chọn vào giỏ hàng của website để thanh toán.
  - Nút **"In / Xuất cấu hình"**: Mở cửa sổ in ấn hoặc tạo bản in báo giá cấu hình máy tính chuyên nghiệp Nat Computer.

### 3.2. Modal Chọn Linh Kiện (`PartSelectionModal.jsx`)
- Header: Tên danh mục đang chọn (VD: "Chọn Bo mạch chủ (Mainboard)").
- Thanh công cụ:
  - Ô tìm kiếm từ khóa (Search input).
  - Bộ lọc thương hiệu (Intel, AMD, ASUS, MSI, Gigabyte, v.v.).
  - Sắp xếp theo giá (Thấp -> Cao, Cao -> Thấp).
- Danh sách sản phẩm:
  - Hiển thị dạng thẻ danh sách rõ ràng: Ảnh, Tên, Mã, Bảo hành, Giá khuyến mãi, Tình trạng còn hàng.
  - Nút **"Chọn sản phẩm"** (Theme đỏ đồng bộ).

---

## 4. Dọn Dẹp Mã Nguồn Cũ (Refactoring & Clean-up)

- Xóa / thay thế `ThreeDBuilderSection.jsx` bằng bộ component mới:
  - `frontend/src/components/pc-builder/PcBuilderTable.jsx`
  - `frontend/src/components/pc-builder/PartSelectionModal.jsx`
  - `frontend/src/components/pc-builder/BuildPrintView.jsx`
- Giữ cấu trúc thư mục sạch sẽ, tuân thủ `vercel-react-best-practices`.
- Đảm bảo các route `/build` trong `App.js` hoạt động hoàn hảo.

---

## 5. Kế Hoạch Kiểm Thử & Xác Minh (Verification)
1. **Kiểm thử dữ liệu Backend**: Chạy query lấy danh sách sản phẩm thuộc 9 danh mục linh kiện, đảm bảo trả về HTTP 200 và cấu trúc hợp lệ.
2. **Kiểm thử Giao diện & Chức năng**:
   - Mở trang `/build`: Kiểm tra 9 hàng linh kiện ban đầu đúng 100% giao diện ảnh mẫu.
   - Nhấn nút "+ Chọn CPU" -> Modal mở lên, tìm kiếm và chọn được sản phẩm.
   - Bảng cập nhật sản phẩm đã chọn, giá tổng tự động tính đúng.
   - Thử nghiệm nút "Làm mới ↺" -> Reset về 0.
   - Thử nghiệm "Thêm tất cả vào giỏ hàng" -> Giỏ hàng cập nhật đủ các linh kiện.
   - Thử nghiệm tính năng In báo giá.
