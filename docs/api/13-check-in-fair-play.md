# 13. Check-in & Fair Play

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/reviews/fair-play | Chấm điểm Fair Play (1-5 sao) cho người chơi cùng trận |
| POST | /api/v1/reviews/facility | \[Giữ để tương thích\] Tạo đánh giá sân |

## 13.1. Chấm điểm Fair Play (1-5 sao) cho người chơi cùng trận

| **Endpoint** | **POST /api/v1/reviews/fair-play** |
|---|---|
| **Chức năng** | Chấm điểm Fair Play (1-5 sao) cho người chơi cùng trận |
| **Mục đích** | Chấm điểm Fair Play (1-5 sao) cho người chơi cùng trận; cả hai phải đã check-in. Điểm Fair Play được tính lại. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| dto | Body | RateFairPlayDto | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đánh giá thành công! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Điểm đánh giá phải từ 1 đến 5. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể tự đánh giá bản thân. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ những người cùng Check-in tại sân mới được đánh giá thái độ nhau! |
| **409** | Xung đột / trùng lặp | Bạn đã đánh giá người chơi này trong trận này rồi. |

## 13.2. \[Giữ để tương thích\] Tạo đánh giá sân

| **Endpoint** | **POST /api/v1/reviews/facility** |
|---|---|
| **Chức năng** | \[Giữ để tương thích\] Tạo đánh giá sân |
| **Mục đích** | \[Giữ để tương thích\] Tạo đánh giá sân. Nên dùng POST /api/v1/facility-reviews. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| dto | Body | RateFacilityDto | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: MyFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| userFullName | string | |
| userAvatarUrl | string? | |
| rating | int | |
| comment | string? | |
| createdAt | DateTimeOffset | |
| ownerReply | string? | |
| repliedAt | DateTimeOffset? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Cảm ơn bạn đã đánh giá sân! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao phải từ 1 đến 5. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung đánh giá tối đa 1.000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
