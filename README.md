# Hệ thống quản lý thi trắc nghiệm trực tuyến

Ứng dụng local theo nghiệp vụ, giao diện và mô hình dữ liệu trong `docs/`. Frontend dùng Vue 3 + TypeScript + Vite; backend dùng Express + TypeScript; dữ liệu lưu trong SQLite. Mã nguồn được tổ chức theo kiến trúc ba lớp:

1. **Trình bày (Presentation):** `src/App.vue` hiển thị giao diện Vue theo vai trò; `backend/src/presentation/http/` nhận HTTP request và trả response.
2. **Nghiệp vụ (Application):** `backend/src/application/services/` xử lý đăng nhập, quản lý danh mục, cấu trúc đề, tạo đề/ca thi, làm bài, chấm điểm, công bố đáp án và báo cáo.
3. **Dữ liệu (Infrastructure):** `backend/src/infrastructure/repositories/` truy vấn SQLite; `backend/src/infrastructure/database/` khởi tạo database và dữ liệu demo; cấu trúc bảng ở `backend/schema.sql`.

`backend/src/domain/entities/` chứa kiểu dữ liệu miền nghiệp vụ. Phần frontend chỉ gọi API, không truy vấn SQL hay tự quyết định quyền nghiệp vụ. Tài liệu phân tích, thiết kế, giao diện và cơ sở dữ liệu gốc được giữ trong `docs/`.

## Chức năng

- Học sinh: làm bài thi trực tuyến với đồng hồ đếm ngược, tự lưu đáp án, tiếp tục bài đang làm sau khi đăng nhập lại, nộp bài và xem kết quả thi. Đáp án chi tiết chỉ hiện khi chính sách cho phép và mọi ca thi của môn đã kết thúc.
- Giáo viên: nhập cấu trúc bài thi theo chương/mức độ, quản lý ngân hàng câu hỏi, tạo đề thi theo cấu trúc, lập báo cáo kết quả thi và xuất Excel (`.xlsx`).
- Quản trị viên hệ thống: quản lý người dùng (thêm/sửa/xóa/khóa/tìm kiếm tài khoản) và quản lý ca thi (gắn đề thi, kiểm tra trùng khung giờ).
- Backend tự cập nhật trạng thái ca thi theo lịch và chấm điểm khi nộp bài.

## Yêu cầu

- Node.js 22 trở lên và npm.
- SQLite qua `node:sqlite` (có sẵn trong Node.js phiên bản tương thích).
- Trình duyệt hiện đại.

## Cài đặt và chạy trên Windows

Mở PowerShell tại thư mục dự án. Cài gói lần đầu:

```powershell
npm.cmd install
```

Chạy cả frontend và backend bằng **một lệnh duy nhất** (khuyên dùng):

```powershell
npm.cmd run start:all
```

Sau đó mở trình duyệt tại `http://127.0.0.1:8000` (Express tự phục vụ cả API `/api` lẫn giao diện từ `dist/`).

Hoặc chạy chế độ phát triển (2 cửa sổ PowerShell riêng):

```powershell
npm.cmd run backend:dev
```

```powershell
npm.cmd start
```

Mở `http://127.0.0.1:5173`. Vite chuyển tiếp `/api` đến Express tại `http://127.0.0.1:8000`.

## Tài khoản mẫu

Các tài khoản sau đều dùng mật khẩu `12345678`:

| Vai trò | Mã đăng nhập |
|---|---|
| Quản trị viên | `admin` |
| Giáo viên | `gv001` |
| Học sinh | `hs001`, `hs002`, `hs003` |

Dữ liệu SQLite được tạo tự động lần đầu tại `backend/data/exam.db`. Câu hỏi, tài khoản và ca thi mẫu được khởi tạo cùng lúc. Mật khẩu được băm PBKDF2 trước khi lưu. Để tạo lại dữ liệu demo, dừng backend rồi xóa `backend/data/exam.db`.

Bộ dữ liệu demo có môn Toán và Vật lý, cấu trúc đề, câu hỏi có đáp án, một ca Toán đang mở và một ca Vật lý sắp mở. Học sinh `hs001` có bài đang làm để thử luồng tiếp tục bài thi; `hs002` và `hs003` có kết quả mẫu. Seed chỉ chạy khi database chưa có tài khoản.

## Ghi chú triển khai

Backend chỉ bind vào `127.0.0.1`, phù hợp để chạy và trình diễn trên một máy. SQLite bật khóa ngoại, WAL và `busy_timeout`; nên sao lưu `backend/data/exam.db` định kỳ. Tài liệu dự án đặt mục tiêu 500 học sinh đồng thời; mục tiêu này chưa được kiểm chứng tải. WAL hỗ trợ nhiều thao tác đọc nhưng SQLite tuần tự hóa thao tác ghi, nên cần kiểm thử tải trước khi triển khai thi thật. Có thể thay repository bằng PostgreSQL và triển khai Express sau reverse proxy mà không phải viết lại giao diện Vue.
