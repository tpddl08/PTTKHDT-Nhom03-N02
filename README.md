# Hệ thống quản lý thi trắc nghiệm trực tuyến
Frontend dùng Vue 3 + TypeScript + Vite; backend dùng Express + TypeScript; dữ liệu lưu trong SQLite. Mã nguồn được tổ chức theo kiến trúc ba lớp:

1. **Trình bày (Presentation):** `src/App.vue` hiển thị giao diện Vue theo vai trò; `backend/src/presentation/http/` nhận HTTP request và trả response.
2. **Nghiệp vụ (Application):** `backend/src/application/services/` xử lý đăng nhập, quản lý danh mục, cấu trúc đề, tạo đề/ca thi, làm bài, chấm điểm, công bố đáp án và báo cáo.
3. **Dữ liệu (Infrastructure):** `backend/src/infrastructure/repositories/` truy vấn SQLite; `backend/src/infrastructure/database/` khởi tạo database và dữ liệu demo; cấu trúc bảng ở `backend/schema.sql`.

`backend/src/domain/entities/` chứa kiểu dữ liệu miền nghiệp vụ. Phần frontend chỉ gọi API, không truy vấn SQL hay tự quyết định quyền nghiệp vụ. Tài liệu phân tích, thiết kế, giao diện và cơ sở dữ liệu gốc được giữ trong `docs/`.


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

## Tài khoản mẫu
Các tài khoản sau đều dùng mật khẩu `12345678`:

| Vai trò | Mã đăng nhập |
|---|---|
| Quản trị viên | `admin` |
| Giáo viên | `gv001` |
| Học sinh | `hs001`, `hs002`, `hs003` |

Dữ liệu SQLite được tạo tự động lần đầu tại `backend/data/exam.db`. Câu hỏi, tài khoản và ca thi mẫu được khởi tạo cùng lúc. Mật khẩu được băm PBKDF2 trước khi lưu. Để tạo lại dữ liệu demo, dừng backend rồi xóa `backend/data/exam.db`.

Bộ dữ liệu demo có môn Toán và Vật lý, cấu trúc đề, câu hỏi có đáp án, một ca Toán đang mở và một ca Vật lý sắp mở. Học sinh `hs001` có bài đang làm để thử luồng tiếp tục bài thi; `hs002` và `hs003` có kết quả mẫu. Seed chỉ chạy khi database chưa có tài khoản.
