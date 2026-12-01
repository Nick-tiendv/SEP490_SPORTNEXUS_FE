# 42. Dữ liệu mẫu (môi trường phát triển)

> **Đã gỡ:** Swagger ngày 17/11/2026 không còn endpoint này.

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/seeder/run | Sinh dữ liệu mẫu cho môi trường phát triển (cần mã bí mật) |

## 42.1. Sinh dữ liệu mẫu cho môi trường phát triển (cần mã bí mật)

| **Endpoint** | **POST /api/v1/seeder/run** |
|---|---|
| **Chức năng** | Sinh dữ liệu mẫu cho môi trường phát triển (cần mã bí mật) |
| **Mục đích** | Sinh dữ liệu mẫu cho môi trường phát triển (cần mã bí mật). Không dùng trên môi trường thật. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| secret | Query | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Invalid secret key |
