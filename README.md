# Quản Lý Đơn Hàng Gia Công

Ứng dụng web quản lý và theo dõi đơn hàng gia công, lưu trữ dữ liệu trực tiếp trên **Supabase**.

## Các trường dữ liệu
- **Ngày nhận** (`ngay_nhan`)
- **Ngày giao** (`ngay_giao`)
- **Phân loại** (`phan_loai`): CNC, Tiện, Phay, Cắt Laser, Chấn, Hàn, v.v.
- **Số lượng** (`so_luong`)
- **Trạng thái** (`trang_thai`): `chưa làm`, `đang làm`, `đã làm`, `đã giao`, `bị trả`, `đang sửa`
- **Ghi chú** (`ghi_chu`)

## Tính năng chính
- Thống kê nhanh tổng đơn, tổng số lượng, đơn quá hạn giao và số lượng theo từng trạng thái.
- Thêm / Sửa / Xóa đơn hàng, đổi nhanh trạng thái trực tiếp trên bảng.
- Tìm kiếm theo phân loại / ghi chú, lọc theo trạng thái & phân loại, sắp xếp theo ngày nhận / ngày giao / số lượng.
- Xuất danh sách đơn hàng ra file CSV (hỗ trợ tiếng Việt chuẩn UTF-8 cho Excel).

## Cài đặt & Chạy Local

1. **Tạo bảng trên Supabase**:
   Mở **Supabase Dashboard → SQL Editor**, chạy nội dung trong file [`supabase/schema.sql`](./supabase/schema.sql).

2. **Cấu hình biến môi trường**:
   Tạo file `.env` từ `.env.example`:
   ```env
   VITE_SUPABASE_URL=https://skdvhxjgzrpgoszjjtml.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_OK7kGpMSipULMViW2UXvrQ_EKAgFw2K
   ```

3. **Cài thư viện và chạy**:
   ```bash
   npm install
   npm run dev
   ```
