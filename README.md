# Phần Mềm Quản Lý Sân Bay & Đặt Vé Trực Tuyến (SAE Sân Bay)

Hệ thống web hỗ trợ **Chủ sân bay, Nhân viên điều hành và Hành khách** quản lý toàn diện hoạt động khai thác chuyến bay, điều phối hạ tầng (cổng, đường băng), xử lý đặt vé trực tuyến, theo dõi hành lý và giám sát bảo mật dữ liệu theo thời gian thực trên nền tảng đám mây.

- **Truy cập trang web trực tiếp:** https://ntt876x1.vercel.app
- **Trang đặt vé dành cho hành khách:** https://ntt876x1.vercel.app/dat-ve

---

## 1. Công nghệ sử dụng

- **Giao diện người dùng:** React, TypeScript, Vite, Tailwind CSS, Zustand, Recharts (triển khai trên Vercel).
- **Xử lý phía máy chủ:** PHP REST API (triển khai trên Railway).
- **Cơ sở dữ liệu:** MySQL tương thích đám mây (TiDB Cloud Serverless).

---

## 2. Các chức năng chính trên hệ thống

- **Đặt vé trực tuyến & Ưu đãi giờ chót (`/dat-ve`):**
  - Cho phép hành khách đặt vé một chiều cho nhóm từ 1 đến 9 người theo sơ đồ ghế trực quan (Thương gia, Phổ thông đặc biệt, Phổ thông).
  - Áp dụng quy tắc vận hành thực tế: tự động khóa nhận đặt vé khi chuyến bay chỉ còn từ **30 phút trở xuống** trước giờ khởi hành; tự động giảm giá **20%** cho các đặt chỗ trong khoảng từ **trên 30 phút đến 120 phút** trước giờ bay.
- **Quản lý Chuyến bay (`/flights`):**
  - Tự động phân loại trạng thái theo thời gian thực: hiển thị **Đã lên lịch / Mở bán** khi còn trên 6 tiếng và chuyển sang **Chuẩn bị bay** trong vòng 6 tiếng trước giờ cất cánh.
  - Cảnh báo các chuyến bay thiếu phân công máy bay, cổng lên máy bay hoặc đường băng; kiểm tra chống trùng lịch khai thác.
- **Quản lý Vé & Check-in (`/tickets`):**
  - Duyệt yêu cầu đặt vé trực tuyến, xuất vé kèm mã đặt chỗ và bán vé trực tiếp tại quầy với cơ chế khóa chống trùng ghế.
- **Quản lý Hành lý (`/baggage`):**
  - Theo dõi trạng thái xử lý hành lý từng chặng (`Chưa tiếp nhận` → `Đã tiếp nhận` → `Đã lên máy bay` → `Đã hoàn thành chuyến bay` / `Thất lạc đồ`) và tự động đồng bộ khi chuyến bay hạ cánh.
- **Quản lý Đội bay, Hãng hàng không & Hạ tầng (`/aircraft`, `/airlines`, `/infrastructure`):**
  - Quản lý danh mục hãng bay, máy bay, cổng và đường băng; khóa thao tác xóa hoặc bảo trì đối với hạ tầng đang có lịch bay.
- **Phân quyền & Bảo mật (`/staff`, `/customer-accounts`):**
  - Phân quyền chặt chẽ giữa **Chủ sân bay** (toàn quyền quản trị hệ thống, lịch bay, đội bay, ca trực nhân sự) và **Nhân viên** (nghiệp vụ vé, hành lý, hành khách).
  - Mật khẩu mã hóa một chiều kèm chuỗi ngẫu nhiên riêng biệt cho từng tài khoản; tích hợp chống spam yêu cầu và **nhật ký kiểm toán** lưu vết mọi lượt xem hồ sơ khách hàng.
- **Trợ lý AI tích hợp:** Hỗ trợ tra cứu nhanh thông tin chuyến bay và giải đáp nghiệp vụ trực tiếp trên trang web.

---

## 3. Hướng dẫn cài đặt và chạy thử trên máy cá nhân

```bash
# Cài đặt các thư viện cần thiết
npm install

# Khởi chạy môi trường phát triển
npm run dev

# Đóng gói bản triển khai
npm run build
```