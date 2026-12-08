# LifeHub — Hệ thống Quản lý Đời sống Cá nhân Đa nền tảng

> **Đồ án Tốt nghiệp Đại học — Ngành Công nghệ Thông tin**  
> **Trường Đại học Kiến trúc Đà Nẵng — Khoa Công nghệ Thông tin**  
> - **Sinh viên thực hiện:** Hà Công Hiệp (`2251220184` — Lớp `22CT4`)  
> - **Giảng viên hướng dẫn:** TS. Đặng Hùng Vĩ  

---

## 1. Giới thiệu tổng quan

**LifeHub** là hệ sinh thái phần mềm quản lý đời sống cá nhân "tất cả trong một" (*All-in-One*), giúp hợp nhất các mảng nghiệp vụ thiết yếu hằng ngày gồm: **Công việc, Lịch trình, Mục tiêu cá nhân (phân rã 2 kỳ H1/H2 & Báo động đỏ), Tài chính cá nhân, Thói quen, Ghi chú, Báo cáo thống kê** và **Cổng Quản trị Admin Web độc lập**.

Hệ thống được thiết kế giao diện **Light Mode** đồng nhất, hỗ trợ phông chữ **Be Vietnam Pro** tối ưu hiển thị/gõ tiếng Việt, chạy đồng thời trên **Web Responsive**, **ứng dụng Android (Capacitor 8)** và vận hành trên cơ sở dữ liệu quan hệ **PostgreSQL 16/17**.

---

## 2. Tính năng nổi bật

### Phân hệ Người dùng (Web & Android)
- **Xác thực & Cô lập dữ liệu tài khoản:** Đăng ký, đăng nhập (JWT + `bcryptjs`), quên/đặt lại mật khẩu, cô lập dữ liệu tuyệt đối theo từng `userId` (`userStorage.js` & `ProtectedRoute key={user.id}`), hỗ trợ **Liên hệ Quản trị viên** ngay tại trang đăng nhập khi tài khoản bị khóa.
- **Bảng điều khiển Tổng quan (Dashboard):** Tổng hợp nhanh Tài sản ròng, thu/chi tháng, lịch trình hôm nay, công việc ưu tiên và tiến độ mục tiêu.
- **Quản lý Công việc (Tasks):** Thêm/sửa/xóa, chọn khung giờ làm việc tùy chỉnh, lọc ưu tiên `P1–P3`, chế độ **Danh sách** (sắp xếp theo ngày/giờ, dồn việc đã xong xuống dưới), **Kanban** và **Lịch Trình Ngày** đồng bộ 2 chiều.
- **Quản lý Lịch trình & Sự kiện (Calendar):** Lên lịch theo ngày/tuần/tháng, kiểm tra hợp lệ `end_time > start_time`.
- **Quản lý Mục tiêu cá nhân & Cơ chế 2 Kỳ (Goals):** Liên kết trực tiếp công việc nhỏ hoặc giao dịch Nạp − Chi; hỗ trợ phân rã mục tiêu 2 kỳ (`H1/H2`), tự động đồng bộ tiến độ thực tế (*Single Source of Truth*), kích hoạt **Báo động đỏ** khi H1 hụt > 30% và đề xuất giải pháp tái cân bằng H2 kèm lịch sử `goal_adjustments`.
- **Quản lý Tài chính cá nhân (Finance):** Ghi nhận Thu nhập / Chi tiêu chính xác với `NUMERIC(15,2)`, tự động tính Tài sản ròng, thống kê tỷ trọng theo danh mục, lọc lịch sử giao dịch theo tháng và xuất sao kê CSV.
- **Thói quen, Ghi chú & Báo cáo:** Điểm danh thói quen tính chuỗi `streak`/`best_streak`; ghi chú gắn nhãn `JSONB`, ghim đầu trang, tìm kiếm `ILIKE`; báo cáo tổng hợp và xuất tệp **CSV UTF-8 BOM** chuẩn tiếng Việt trên Excel + sao lưu dữ liệu cá nhân dạng **JSON**.
- **Đánh giá & Phản hồi hai chiều:** Gửi góp ý tới Admin và xem trực tiếp câu trả lời của Admin qua hộp thông báo.

### Phân hệ Quản trị viên (Admin Web — `/admin.html`)
- Cổng quản trị độc lập (`client/admin.html`), dùng khóa phiên riêng `lifehub_admin_token` và bảo vệ bởi middleware `requireAdmin`.
- **Tổng quan hệ thống:** Thống kê tổng tài khoản, tài khoản hoạt động/bị khóa, công việc, mục tiêu, giao dịch và hoạt động gần đây.
- **Quản lý người dùng:** Tìm kiếm, lọc theo vai trò/trạng thái, phân quyền `User`/`Admin`, **Khóa / Mở khóa tài khoản** có hiệu lực cưỡng chế đăng xuất tức thì phía người dùng (`403 ACCOUNT_LOCKED`).
- **Hộp thư Phản hồi & Nhật ký Kiểm toán (Audit Logs):** Trả lời trực tiếp phản hồi của người dùng (gửi thông báo in-app hoặc mở Gmail) và lưu vết mọi thao tác quản trị vào bảng `audit_logs`.

---

## 3. Công nghệ sử dụng

| Tầng hệ thống | Công nghệ |
| --- | --- |
| **Frontend (User & Admin)** | React 18, Vite 6, React Router DOM 6, Lucide React |
| **Mobile App (Android)** | Capacitor 8 (`com.lifehub.app`) |
| **Backend API** | Node.js, Express 4, RESTful API, JWT (RFC 7519), `bcryptjs` |
| **Cơ sở dữ liệu** | PostgreSQL 16/17 (`pg.Pool`, 14 bảng chuẩn 3NF, 12 chỉ mục tối ưu) |
| **Kiểm thử tự động** | Node.js Test Runner (`node --test`) — 8/8 Unit Tests đạt chuẩn |

---

## 4. Cấu trúc thư mục

```text
quanlydoisongcanhan/
├── client/                     # Ứng dụng người dùng & Cổng Admin Web
│   ├── android/                # Dự án Android gốc (Capacitor 8)
│   ├── index.html              # Điểm vào ứng dụng người dùng
│   ├── admin.html              # Điểm vào Cổng Quản trị Admin Web
│   ├── capacitor.config.json   # Cấu hình đóng gói Android
│   └── src/
│       ├── admin/              # Giao diện Admin Web độc lập
│       ├── components/         # Layout, Header, Sidebar, BottomNav
│       ├── context/            # AuthContext, ThemeContext
│       ├── pages/              # dashboard, tasks, calendar, goals, finance, reminders, notes, reports, profile, help, auth
│       └── services/           # api.js, userStorage.js
├── server/                     # Máy chủ RESTful API (Node.js + Express + PostgreSQL)
│   ├── server.js               # Khởi chạy ứng dụng
│   ├── sql/postgres_schema.sql # Lược đồ 14 bảng & 12 chỉ mục PostgreSQL
│   ├── scripts/                # init-postgres.js, migrate-sqlite-to-postgres.js
│   ├── test/                   # Bộ kiểm thử đơn vị tự động (npm test)
│   └── src/
│       ├── config/             # db.js (pg.Pool), jwt.js
│       ├── middleware/         # auth.js (requireAuth, requireAdmin)
│       ├── routes/             # 13 bộ định tuyến API
│       ├── controllers/        # 13 bộ điều khiển bất đồng bộ
│       └── services/           # seedService.js, aiService.js
└── README.md
```

---

## 5. Hướng dẫn cài đặt và chạy dự án

### Yêu cầu môi trường
- **Node.js** >= 18
- **PostgreSQL** 16 hoặc 17 (mặc định cổng `5433`, database `lifehub_db`)
- **Android Studio / SDK** *(nếu chạy trên máy ảo hoặc thiết bị Android)*

### Bước 1: Cấu hình biến môi trường Backend
Tạo tệp `server/.env` (dựa trên `.env.example`):
```env
PORT=5000
DATABASE_URL=postgresql://postgres:<mat_khau>@localhost:5433/lifehub_db
JWT_SECRET=lifehub_super_secret_key
```

### Bước 2: Khởi tạo cơ sở dữ liệu PostgreSQL & chạy Backend
```bash
cd server
npm install
node scripts/init-postgres.js
npm start
```
- API chạy tại: `http://localhost:5000`
- Kiểm tra sức khỏe server: `http://localhost:5000/health`

### Bước 3: Chạy Frontend (Web & Admin Web)
```bash
cd client
npm install
npm run dev
```
- **Ứng dụng Người dùng:** `http://localhost:5173`
- **Cổng Quản trị Admin Web:** `http://localhost:5173/admin.html`

### Bước 4: Build & đồng bộ sang ứng dụng Android (Capacitor)
```bash
cd client
npm run build
npm run build:admin
npx cap copy android
```

---

## 6. Tài khoản Quản trị mặc định
- **Email:** `admin@lifehub.vn`
- **Mật khẩu:** `Admin@123` *(tự động khởi tạo lần đầu qua `seedService.js`)*

---

## 7. Kiểm thử tự động
Chạy bộ kiểm thử đơn vị (Phân tích tài chính năm & Thuật toán phân rã mục tiêu / Báo động đỏ H1–H2):
```bash
cd server
npm test
```
Kết quả đạt **8/8 tests passed (`fail 0`)**.
