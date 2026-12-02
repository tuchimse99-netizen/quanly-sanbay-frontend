A complete SaaS-style Admin Dashboard built with React + Vite + TypeScript + Tailwind CSS.

## Stack

- React + Vite + TypeScript (strict)
- Tailwind CSS
- React Router DOM
- Lucide React
- Recharts
- Zustand
- Axios (REST API-ready)
- PHP REST API and MySQL-backed airport and booking data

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
- `/aircraft` (aircraft records and flight assignment)
- `/airlines` (airline records and flight links)
- `/infrastructure`
- `/passengers`
- `/tickets`
- `/baggage` (baggage records and handling workflow)
- `/dat-ve` (public passenger booking request; staff confirmation required)
- `/orders` (redirects to `/tickets`)
- `/customers`
- `/analytics`
- `/staff` (administrator-only employee account management)
- `/messages`
- `/settings`

## Notes

The Dashboard reads current flight, passenger, gate, runway, ticket and check-in metrics from `api/dashboard_api.php`, and shows aircraft totals and assigned aircraft on upcoming flights from `api/aircraft_api.php`. It also flags missing aircraft/gate/runway assignments and delayed flights among the next eight scheduled flights. Flight progress is estimated from scheduled departure/arrival times in the `Asia/Ho_Chi_Minh` time zone: a non-cancelled flight is shown as in flight between those times and arrived after the scheduled arrival. The app refreshes those estimates once a minute; it is not connected to live flight tracking. Local development uses `/quanly_sanbay/api`; production defaults to `/api`. Set `VITE_API_BASE_URL` when the PHP API is hosted separately. Start Apache and MySQL and import `database.sql` before using the airport modules.

For local development, Vite proxies `/quanly_sanbay` requests to `http://localhost`, avoiding browser CORS errors; open the app at the `localhost` URL printed by Vite. If the PHP API is hosted elsewhere, set `VITE_API_BASE_URL` in `.env.local` and configure that server to allow the frontend origin.

The Infrastructure page manages gates and runways through `api/infrastructure_api.php`. Flight schedules select gates and one runway from the same MySQL infrastructure data. A runway assigned to a flight cannot be deleted or placed under maintenance while it is scheduled to be used.

The Flight Management page highlights upcoming flights with missing aircraft, gate, or runway assignments and can filter the schedule by assignment completeness. The Baggage page summarizes and filters existing handling states. Baggage updates follow the server-enforced workflow `Chua tiep nhan` → `Da tiep nhan` → `Da len may bay` → `Da giao khach`; baggage can be marked `That lac` from an active handling state and recovered to `Da tiep nhan`. Delivered baggage is terminal. This workflow uses the existing `hanh_ly` table and does not add migration requirements.

The Aircraft page is administrator-editable and staff read-only. It manages aircraft registration, manufacturer/model, operator, seating capacity and operational status; aircraft are associated with their airline/operator and are not represented as airport-owned property. The Dashboard separates the recorded ready-at-airport, scheduled in-flight, maintenance, grounded and retired counts. In-flight is estimated from current flight schedules; physical location is not live-tracked. The PHP endpoint `api/aircraft_api.php` supports authenticated reads and administrator-only writes. Apply `database_migrations/20261028_aircraft_flight_status_ticket_payment.sql` and `database_migrations/20261028_aircraft_operational_status.sql` once to an existing database, or import the updated `database.sql` for a fresh database. This creates the aircraft table/link when missing and adds the ticket-payment table. The status migration preserves existing aircraft records and maps legacy maintenance statuses to `Bao tri`; it does not drop existing maintenance schedules or history.

The Airlines page manages `hang_hang_khong` records through `api/airline_api.php`. The catalogue includes Vietnam Airlines, Sun PhuQuoc Airways, Vietjet Air, Bamboo Airways, and Vietravel Airlines. New installations seed all five in `database.sql`; existing databases should apply `database_migrations/20261102_airlines_and_profile_images.sql`, `database_migrations/20261104_airline_catalogue.sql`, and, if the flight airline column or foreign key was removed, `database_migrations/20261104_restore_flight_airline_link.sql`. The repair migration restores/backfills `chuyenbay.ma_hang`, its index, and its foreign key from the existing airline name while preserving legacy airline records. `ma_hang` in the flight table is the foreign-key reference to `hang_hang_khong.ma_hang`, not a duplicate airline record. Each airline has a locally generated code-and-name mark unless a custom logo is uploaded. Aircraft operators are selected from this same catalogue, and flight creation filters assigned aircraft by operator; both pages display the matching airline mark. Airline logos can also be selected, pasted, or dragged into the editor; the `logo` field is sent to the API and cached locally if the API omits it from subsequent reads. Airlines referenced by flights cannot be deleted.

Ticket sales are recorded at the airport counter. Staff can select an existing passenger or register a new passenger and choose a seat from the shared seat map. Default listed fares are VND 4,500,000, VND 2,200,000, and VND 1,500,000; the frontend and API use the same capacity-aware seat index and derive both class and fare from it. Occupied seats are blocked, cancelled tickets release seats, and the API validates capacity and duplicate reservations. Direct airport sales collect payment and mark the ticket checked in in one transaction. For existing booked tickets, staff selects cash or QR at the check-in screen; cash is confirmed by the staff member, while QR requires manual verification of funds in the bank account. Public booking creates a staff-reviewed request for each passenger under a shared request code. Passenger profiles include legal name, date of birth, gender, nationality, document type, and identity-document number. Cash bookings remain unpaid until the airport counter collects payment. The online QR step is explicitly a local test simulation: it waits 5–10 seconds, checks the entered amount against the server-calculated total, and stores the transfer note and a test-source marker. It does not connect to a bank, confirm a real transfer, or prove that funds arrived; staff can see that the result is simulated. Each group request and ticket issuance is processed in a database transaction. For existing databases, back up first and apply `database_migrations/20261130_group_booking_requests.sql`, `database_migrations/20261201_qr_manual_payment_confirmation.sql`, and `database_migrations/20261201_online_payment_simulation_source.sql` once and in that order.

The public `/dat-ve` page supports one-way booking requests for 1–9 passengers. It validates seat availability on the server and creates the passenger requests atomically under one shared request code; staff assigns final seats and issues tickets. Signed-in customers can save one primary passenger profile from `/tai-khoan` or save/update passenger 1 when submitting a booking; it prefills passenger 1 on future bookings, including group bookings, while other passengers remain separate and are not saved to the account. Booking and management pages retrieve operational records through PHP APIs backed by MySQL; the frontend does not substitute sample records when these APIs fail. For existing databases, apply `database_migrations/20261202_vietnamese_customer_account_schema.sql` once after the customer-account migrations; it renames the customer account tables and columns to Vietnamese without deleting their data. The cash option leaves payment to the airport counter. The QR path presents an amount and transfer note and runs a clearly identified test-only check; it must not be presented as real bank reconciliation. Replace the test flow with a bank or payment-provider API/webhook before using it for real payments. Configure `ApiAccess` CORS origins appropriately before deploying the frontend/API on a non-local origin.

Aircraft assignment and the flight API check aircraft availability and overlapping flight intervals. The ticket API checks assigned aircraft seating capacity and duplicate seat assignments. In-flight/arrived statuses are calculated from scheduled times and the Vietnam time zone, not actual aircraft telemetry.

The Personnel page manages `nhan_su` records through the administrator-only `api/staff_api.php`: add and edit employee details, link an existing staff login account or create a new username/password that is saved to `taikhoan` and linked automatically, filter records, and deactivate/reactivate without deleting history. Personnel photos can be selected from a file, dragged and dropped, or pasted with Ctrl+V; photos are resized before being sent as `anh_the` and previewed in the list. Photos are also cached in the browser so they remain visible when the API does not include them in its response. The API should persist and return `anh_the` for cross-device storage. New passwords are stored using PHP `password_hash`; each account can link to one personnel record. Deactivation disables the linked account and the API rejects existing sessions; reactivation enables it again. For an existing XAMPP database, apply `database_migrations/20261020_add_staff_status.sql`, `database_migrations/20261020_link_staff_login_accounts.sql`, `database_migrations/20261102_airlines_and_profile_images.sql`, and `database_migrations/20261104_staff_photo_storage.sql` once each before opening the page.

The Passengers page reads and manages passenger records through `api/passenger_api.php`; passengers are linked to tickets by passenger code, and cannot be deleted while tickets reference them. Passenger portraits are not used in the interface. The Tickets & Check-in page manages tickets through `api/ticket_api.php`. For an existing database, apply the migrations needed to match the current schema, including `database_migrations/20261028_aircraft_flight_status_ticket_payment.sql`, `database_migrations/20261028_add_ticket_class.sql`, `database_migrations/20261102_airlines_and_profile_images.sql`, and `database_migrations/20261104_staff_photo_storage.sql`; back up the database first. The aircraft migration adds the aircraft table/link if missing and creates `thanh_toan` without deleting prior maintenance records; the ticket-class migration adds the class column and treats existing tickets as Economy. Check-in is permitted only for booked tickets before a non-cancelled flight departs. The Announcements & Dispatch page uses `api/announcement_api.php` to publish owner-only airport announcements and send role-targeted dispatch messages between the airport owner and staff. Apply `database_migrations/20261015_add_airport_announcements_dispatch.sql` once to extend the existing `thong_bao` table; the migration preserves existing notices.

The Analytics page reads reports from `api/analytics_api.php`: flight totals and delay rate for the last seven calendar days, daily flight/passenger traffic, and hourly flight traffic for today. Passenger totals are based on passenger profiles; passenger traffic in the daily chart is counted from non-cancelled tickets for flights departing on each date. Ticket and check-in cards show activity during the same seven-day period. The Messages page includes an authenticated Copilot assistant at `api/chatbot_api.php`; the public booking page has an anonymous assistant at `api/public_chatbot_api.php`. The staff endpoint retains airport-session authentication and limits requests to 10 per session per minute. The public endpoint limits requests to 5 per IP per minute and 30 per IP per hour; both endpoints limit history and message sizes and reject likely email, phone-number, and long numeric identifier patterns. They invoke the server-side Node.js runner in `chatbot_sdk/`; no OpenAI API key or browser-side key is used. Node.js 22 or later is required. From `C:\hethongquanly\chatbot_sdk`, run `npm.cmd install`; install GitHub Copilot CLI with `npm.cmd install -g @github/copilot`, then run `copilot` and use `/login` with an account that has a Copilot subscription. Apache must run under the same Windows account that signed in to Copilot CLI; restart Apache after installing the CLI. The runner uses `COPILOT_HOME` when set, otherwise the Apache user's `.copilot` directory, for runtime data and authentication; ensure CLI login is available in that same profile. Chat sessions have an empty tool allowlist and do not receive live airport database records. Prompts are sent to Copilot, so users are warned not to submit personal data. Before starting Copilot, the runner rejects messages without recognizable topic terms. The public assistant is limited to online booking; the authenticated staff assistant is limited to airport operations and system features authorized for the user. Short answers in an in-scope conversation are allowed so users can provide requested details, so the keyword filter remains best-effort. The runner includes at most the latest six messages in each prompt.

Authentication, profile, password changes and airport General settings now use `quanly_sanbay` through `api/auth_api.php`, `api/profile_api.php`, `api/password_api.php` and `api/settings_api.php`. Log in from `/login`; all airport APIs require the airport session. The owner can manage flights, airport infrastructure, reports, settings, and personnel. Staff can view the dashboard, flight schedule and infrastructure, manage passenger/ticket/check-in operations, and send internal dispatches; staff cannot change flight schedules or infrastructure, open reports/settings/personnel, or publish general announcements. These restrictions are enforced by PHP APIs as well as reflected in the React routes and controls. Both roles can update only their own profile and password. The airport account table is `taikhoan` (`admin`/`staff`); accounts must use a PHP `password_hash` value, never a plaintext password. The SQL dump intentionally contains no default credentials, so a fresh installation must provision an initial owner account before login. For an existing database, back up `quanly_sanbay.taikhoan` and `quanly_phongtro.settings`, then run `database_migrations/20261015_move_auth_and_settings_to_airport.sql` once. It adds profile email and airport settings, copies the existing `store_name`/`admin_email` values, and leaves the old database and existing airport accounts untouched. The migration requires both schemas to be available on the same MySQL server. Email delivery and two-factor authentication are not configured; the Notifications tab does not claim to save or send email preferences.

## Chức năng menu và phân quyền

| Thành phần menu | Chức năng | Chủ sân bay | Nhân viên |
|---|---|---|---|
| Tổng quan | Xem số liệu chuyến bay, hành khách, cổng, đường băng, vé và check-in; trạng thái đang bay/đã đến được ước tính theo lịch giờ Việt Nam. | Xem số liệu tổng quan. | Xem cùng số liệu tổng quan. |
| Chuyến bay | Tra cứu lịch bay; trạng thái đang bay/đã đến tự tính từ giờ khởi hành/hạ cánh dự kiến, không phải theo dõi trực tiếp. | Xem, thêm, sửa và xóa chuyến bay. | Chỉ xem, tìm kiếm, lọc và tải lại lịch; không được thêm, sửa hoặc xóa. |
| Máy bay | Theo dõi đăng ký, dòng máy bay, sức chứa, hãng khai thác, trạng thái và số chuyến được phân công; tổng quan tách máy bay sẵn sàng/tại sân bay, đang bay, bảo dưỡng, ngừng khai thác và đã thanh lý. Trạng thái đang bay ước tính theo lịch, không phải định vị trực tiếp. | Quản lý máy bay và phân công chuyến. | Chỉ xem máy bay. |
| Hạ tầng & Cổng | Theo dõi cổng lên máy bay và đường băng; quản lý trạng thái và tài nguyên hạ tầng. | Xem, thêm, sửa và xóa cổng/đường băng (tuân thủ ràng buộc chuyến bay đang sử dụng). | Chỉ xem và tra cứu; không được thay đổi hoặc xóa hạ tầng. |
| Vé & Check-in | Bán vé trực tiếp; tìm/chọn hoặc tạo hành khách; thu tiền và check-in tại sân bay; quản lý vé. | Quản lý vé; xác nhận tiền mặt hoặc chuyển khoản thủ công ngay trong quy trình check-in, theo điều kiện nghiệp vụ và sức chứa máy bay. | Có cùng quyền bán vé và check-in; chỉ check-in vé đủ điều kiện. |
| Hành khách | Quản lý hồ sơ và thông tin giấy tờ hành khách, liên kết hồ sơ với vé. | Xem, thêm, sửa và xóa hồ sơ (không xóa hồ sơ đang được vé tham chiếu). | Có cùng quyền xem, thêm, sửa và xóa, theo cùng ràng buộc vé. |
| Thống kê | Xem báo cáo số chuyến, tỷ lệ hoãn/hủy, lưu lượng hành khách, vé và check-in. | Được truy cập báo cáo. | Không được truy cập; menu bị ẩn và API từ chối quyền. |
| Nhân sự | Thêm/sửa hồ sơ gồm họ tên, chức vụ, ca trực, điện thoại; liên kết tài khoản Nhân viên có sẵn; tìm kiếm, lọc và ngừng/kích hoạt lại nhân sự. Ngừng nhân sự sẽ khóa tài khoản liên kết nhưng không xóa hồ sơ/lịch sử. | Quản lý hồ sơ nhân sự và liên kết tài khoản. | Không được truy cập; menu và API chỉ dành cho Chủ sân bay. |
| Thông báo & Điều phối | Đọc thông báo/điều phối gửi đến mình và trao đổi thông tin vận hành nội bộ. | Phát thông báo chung cho nhân sự sân bay và gửi điều phối cho nhân viên. | Nhận thông báo chung; gửi điều phối nội bộ cho chủ sân bay. Không được phát thông báo chung. |
| Cài đặt | Cấu hình thông tin chung sân bay và các phần cài đặt tài khoản. | Được truy cập trang cài đặt. | Không được truy cập trang cài đặt; menu bị ẩn và API cài đặt từ chối quyền. |

**Điểm khác nhau chính:** Nhân viên được xem lịch bay và hạ tầng nhưng không được ghi/chỉnh sửa hai phần này; có quyền thực hiện nghiệp vụ hành khách, vé và check-in; không được xem báo cáo, sửa cài đặt hoặc phát thông báo chung. Các giới hạn ghi dữ liệu và truy cập báo cáo/cài đặt được kiểm tra ở PHP API, không chỉ dựa vào việc ẩn nút trên giao diện.

**Lưu ý tài khoản:** API hồ sơ và đổi mật khẩu giới hạn mỗi người dùng vào chính tài khoản của mình. Tuy nhiên, trang **Cài đặt** hiện chỉ dành cho Chủ sân bay nên Nhân viên chưa có giao diện menu để thao tác hồ sơ/đổi mật khẩu. Email thông báo và trợ lý AI điều phối hiện chưa được kết nối.

For Linux hosting, configure `COPILOT_CHATBOT_RUNNER`, `COPILOT_NODE_PATH`, `COPILOT_CLI_PATH`, and `COPILOT_HOME` for the deployed runner, Node.js executable, Copilot CLI executable, and authenticated Copilot profile directory. Install the SDK dependencies beside the runner and verify that PHP can use `proc_open` and execute Node.js and the CLI. This does not by itself establish Copilot authentication or confirm compatibility with a specific hosting plan.

## GitHub Pages deployment

GitHub Pages hosts only the static React frontend. The PHP APIs, MySQL database, and Copilot chatbot must run on a separate server. The Pages workflow builds the project site at `/hethongquanly/`; configure the repository variable `VITE_API_BASE_URL` to the HTTPS API base URL ending in `/api` before deployment. Configure the PHP server's `AIRPORT_ALLOWED_ORIGINS` to `https://tu2006x1.github.io`.

Authentication uses an opaque bearer token backed by a PHP session. The token is held in browser `sessionStorage` and expires after eight hours; use HTTPS for the API. The chatbot host must support PHP `proc_open`, Node.js 22 or later, the Copilot CLI, persistent server-side authentication and the runner's required outbound network access. Never publish host credentials, `COPILOT_HOME` data, or database passwords in the repository.
