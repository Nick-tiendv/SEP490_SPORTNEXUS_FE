# 12. Check-in & Fair Play

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/checkin/scan | Chủ sân quét mã QR check-in của người chơi (đơn đặt sân / kèo LFG) tại cơ sở |

## 12.1. Chủ sân quét mã QR check-in của người chơi (đơn đặt sân / kèo LFG) tại cơ sở

| **Endpoint** | **POST /api/v1/checkin/scan** |
|---|---|
| **Chức năng** | Chủ sân quét mã QR check-in của người chơi (đơn đặt sân / kèo LFG) tại cơ sở |
| **Mục đích** | Chủ sân quét mã QR check-in của người chơi (đơn đặt sân / kèo LFG) tại cơ sở. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid) | Có | |
| qrCode | Query | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Check-in Booking thành công! |
| **200** | Thành công | Check-in LFG thành công! Đã chuyển {AmountPaid}đ tạm giữ cho chủ kèo. |
| **200** | Thành công | Check-in LFG thành công! |
| **200** | Thành công | Check-in Giải đấu thành công! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mã QR không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân này đã bị hủy, không thể check-in! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn chia tiền chưa góp đủ, chưa thể check-in! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vé đặt sân này không thuộc cụm sân hiện tại! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vé cá nhân này đã được điểm danh! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vé LFG không còn hiệu lực (kèo đã hủy hoặc người chơi đã rời kèo)! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vé LFG này không thuộc cụm sân hiện tại! |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy mã QR hợp lệ. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |
