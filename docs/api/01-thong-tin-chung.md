# 1. Thông tin chung

## 1.1. Địa chỉ máy chủ

| **Môi trường** | **Base URL** |
|---|---|
| Production (Render) | https://sep490-sportnexus-be.onrender.com |
| Local (Visual Studio) | https://localhost:7164 (http://localhost:5254 tự chuyển sang https) |
| Swagger | \<Base URL\>/swagger |

Lưu ý: frontend phải gọi địa chỉ https. Gọi http sẽ bị chuyển hướng và trình duyệt chặn bước kiểm tra CORS (lỗi "Failed to fetch").

## 1.2. Xác thực

Các API cần đăng nhập gửi header: Authorization: Bearer \<token\>. Token (JWT, hạn 7 ngày) lấy từ đăng nhập /api/auth/login, /api/auth/google, /api/auth/facebook hoặc làm mới bằng /api/auth/refresh-token.

| **Role** | **Ý nghĩa** |
|---|---|
| Player | Người chơi |
| Owner | Chủ sân |
| Admin | Quản trị viên |

## 1.3. Định dạng phản hồi

Mọi API (trừ lỗi kiểm tra dữ liệu tự động của ASP.NET) trả về cùng một khung:

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| statusCode | int | Mã trạng thái, trùng với HTTP status |
| message | string | Câu thông báo tiếng Việt để hiển thị cho người dùng |
| data | object / mảng / null | Dữ liệu kết quả; null khi lỗi |

Danh sách phân trang (PagedResponse): { page, pageSize, totalItems, totalPages, items: \[...\] }.

Trong cột thông báo, phần {tênBiến} là giá trị thực tế được hệ thống điền vào lúc chạy (ví dụ số tiền, thời gian, tên).

## 1.4. Mã trạng thái chung

| **Mã** | **Ý nghĩa** | **Khi nào xảy ra** |
|---|---|---|
| **200** | Thành công | Yêu cầu xử lý thành công |
| **201** | Tạo mới thành công | Tạo dữ liệu mới (đặt sân, tạo kèo, nạp tiền, ...) |
| **400** | Dữ liệu không hợp lệ | Sai định dạng, thiếu trường, vi phạm quy tắc nghiệp vụ |
| **401** | Chưa đăng nhập | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. (sai role), hoặc thông báo riêng của nghiệp vụ |
| **404** | Không tìm thấy | Đối tượng không tồn tại hoặc đã bị xóa |
| **409** | Xung đột | Trùng lặp, đã xử lý trước đó |
| **500** | Lỗi hệ thống | Lỗi không mong muốn phía máy chủ |
| **502** | Lỗi dịch vụ ngoài | PayOS / Google / Facebook / Gemini không phản hồi đúng |
| **503** | Chưa sẵn sàng | Chức năng chưa được cấu hình (khóa PayOS, Google, Facebook, Gemini, ...) hoặc dịch vụ bên ngoài quá tải |
