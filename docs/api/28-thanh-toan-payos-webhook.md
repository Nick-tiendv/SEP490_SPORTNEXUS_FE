# 28. Thanh toán PayOS (webhook)

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/payments/payos/webhook | Webhook PayOS (đăng ký URL này trong trang quản lý PayOS) |

## 28.1. Webhook PayOS (đăng ký URL này trong trang quản lý PayOS)

| **Endpoint** | **POST /api/v1/payments/payos/webhook** |
|---|---|
| **Chức năng** | Webhook PayOS (đăng ký URL này trong trang quản lý PayOS) |
| **Mục đích** | Webhook PayOS (đăng ký URL này trong trang quản lý PayOS). Kiểm tra chữ ký, cộng tiền vào ví khi chuyển khoản thành công. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có giao dịch tương ứng, bỏ qua |
| **200** | Thành công | Giao dịch chưa thành công |
| **200** | Thành công | Giao dịch đã được xử lý trước đó |
| **200** | Thành công | Đã cộng tiền vào ví |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu webhook không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sai chữ ký webhook |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số tiền không khớp với giao dịch nạp |
