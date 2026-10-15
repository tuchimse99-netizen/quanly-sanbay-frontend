# Nova Admin Dashboard

A complete SaaS-style Admin Dashboard built with React + Vite + TypeScript + Tailwind CSS.

## Stack

- React + Vite + TypeScript (strict)
- Tailwind CSS
- React Router DOM
- Lucide React
- Recharts
- Zustand
- Axios (REST API-ready)
- Mock data in `src/data/`

## Run

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Routes

- `/dashboard`
- `/flights`
- `/infrastructure`
- `/passengers`
- `/tickets`
- `/orders` (redirects to `/tickets`)
- `/customers`
- `/analytics`
- `/messages`
- `/settings`

## Notes

The Dashboard reads current flight, passenger, gate, runway, ticket and check-in metrics from `api/dashboard_api.php`. The default API base URL is `http://localhost/quanly_sanbay/api`; override it in `.env.local` with `VITE_API_BASE_URL` if the PHP project is hosted at a different URL, then restart Vite. Start Apache and MySQL and import `database.sql` before using the airport modules.

The Infrastructure page manages gates and runways through `api/infrastructure_api.php`. Flight schedules select gates and one runway from the same MySQL infrastructure data. A runway assigned to a flight cannot be deleted or placed under maintenance while it is scheduled to be used.

The Passengers page reads and manages passenger records through `api/passenger_api.php`; passengers are linked to tickets by passenger code, and cannot be deleted while tickets reference them. The Tickets & Check-in page manages tickets through `api/ticket_api.php`. For an existing database, run the scripts in `database_migrations/` once, in date order, to create the runway table, link it to flights, add passenger nationality/status and ticket references, then add ticket booking/check-in fields and flight references. The ticket API permits check-in only for booked tickets before a non-cancelled flight departs; seat assignments are checked for conflicts per flight. The Announcements & Dispatch page uses `api/announcement_api.php` to publish owner-only airport announcements and send role-targeted dispatch messages between the airport owner and staff. Apply `database_migrations/20261015_add_airport_announcements_dispatch.sql` once to extend the existing `thong_bao` table; the migration preserves existing notices.

The Analytics page reads reports from `api/analytics_api.php`: flight totals and delay rate for the last seven calendar days, daily flight/passenger traffic, and hourly flight traffic for today. Passenger totals are based on passenger profiles; passenger traffic in the daily chart is counted from non-cancelled tickets for flights departing on each date. Ticket and check-in cards show activity during the same seven-day period. The Messages page also reserves a clearly marked area for a future airport operations AI assistant; the chatbot is not connected yet.

Authentication, profile, password changes and airport General settings now use `quanly_sanbay` through `api/auth_api.php`, `api/profile_api.php`, `api/password_api.php` and `api/settings_api.php`. Log in from `/login`; all airport APIs require the airport session. The owner can manage flights, airport infrastructure, reports and settings. Staff can view the dashboard, flight schedule and infrastructure, manage passenger/ticket/check-in operations, and send internal dispatches; staff cannot change flight schedules or infrastructure, open reports/settings, or publish general announcements. These restrictions are enforced by PHP APIs as well as reflected in the React routes and controls. Both roles can update only their own profile and password. The airport account table is `taikhoan` (`admin`/`staff`); accounts must use a PHP `password_hash` value, never a plaintext password. The SQL dump intentionally contains no default credentials, so a fresh installation must provision an initial owner account before login. For an existing database, back up `quanly_sanbay.taikhoan` and `quanly_phongtro.settings`, then run `database_migrations/20261015_move_auth_and_settings_to_airport.sql` once. It adds profile email and airport settings, copies the existing `store_name`/`admin_email` values, and leaves the old database and existing airport accounts untouched. The migration requires both schemas to be available on the same MySQL server. Email delivery and two-factor authentication are not configured; the Notifications tab does not claim to save or send email preferences.

## Chức năng menu và phân quyền

| Thành phần menu | Chức năng | Chủ sân bay | Nhân viên |
|---|---|---|---|
| Tổng quan | Xem số liệu chuyến bay, hành khách, cổng, đường băng, vé và check-in. | Xem số liệu tổng quan. | Xem cùng số liệu tổng quan. |
| Chuyến bay | Tra cứu lịch bay, tìm kiếm/lọc chuyến; quản lý giờ bay, trạng thái, cổng và đường băng được phân công. | Xem, thêm, sửa và xóa chuyến bay. | Chỉ xem, tìm kiếm, lọc và tải lại lịch; không được thêm, sửa hoặc xóa. |
| Hạ tầng & Cổng | Theo dõi cổng lên máy bay và đường băng; quản lý trạng thái và tài nguyên hạ tầng. | Xem, thêm, sửa và xóa cổng/đường băng (tuân thủ ràng buộc chuyến bay đang sử dụng). | Chỉ xem và tra cứu; không được thay đổi hoặc xóa hạ tầng. |
| Vé & Check-in | Quản lý vé, mã đặt chỗ, ghế ngồi, trạng thái vé và thủ tục check-in. | Quản lý vé và thực hiện check-in theo điều kiện nghiệp vụ. | Có cùng quyền quản lý vé và check-in; chỉ check-in vé đủ điều kiện. |
| Hành khách | Quản lý hồ sơ và thông tin giấy tờ hành khách, liên kết hồ sơ với vé. | Xem, thêm, sửa và xóa hồ sơ (không xóa hồ sơ đang được vé tham chiếu). | Có cùng quyền xem, thêm, sửa và xóa, theo cùng ràng buộc vé. |
| Thống kê | Xem báo cáo số chuyến, tỷ lệ hoãn/hủy, lưu lượng hành khách, vé và check-in. | Được truy cập báo cáo. | Không được truy cập; menu bị ẩn và API từ chối quyền. |
| Thông báo & Điều phối | Đọc thông báo/điều phối gửi đến mình và trao đổi thông tin vận hành nội bộ. | Phát thông báo chung cho nhân sự sân bay và gửi điều phối cho nhân viên. | Nhận thông báo chung; gửi điều phối nội bộ cho chủ sân bay. Không được phát thông báo chung. |
| Cài đặt | Cấu hình thông tin chung sân bay và các phần cài đặt tài khoản. | Được truy cập trang cài đặt. | Không được truy cập trang cài đặt; menu bị ẩn và API cài đặt từ chối quyền. |

**Điểm khác nhau chính:** Nhân viên được xem lịch bay và hạ tầng nhưng không được ghi/chỉnh sửa hai phần này; có quyền thực hiện nghiệp vụ hành khách, vé và check-in; không được xem báo cáo, sửa cài đặt hoặc phát thông báo chung. Các giới hạn ghi dữ liệu và truy cập báo cáo/cài đặt được kiểm tra ở PHP API, không chỉ dựa vào việc ẩn nút trên giao diện.

**Lưu ý tài khoản:** API hồ sơ và đổi mật khẩu giới hạn mỗi người dùng vào chính tài khoản của mình. Tuy nhiên, trang **Cài đặt** hiện chỉ dành cho Chủ sân bay nên Nhân viên chưa có giao diện menu để thao tác hồ sơ/đổi mật khẩu. Email thông báo và trợ lý AI điều phối hiện chưa được kết nối.
