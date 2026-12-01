# 41. Admin - Thông báo hệ thống

*Admin gửi thông báo hệ thống (ngay / hẹn giờ), xem lịch sử, thu hồi, thống kê thông báo*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/admin/notifications/broadcast | Gửi thông báo hệ thống |
| GET | /api/v1/admin/notifications/broadcasts | Lịch sử các đợt thông báo |
| GET | /api/v1/admin/notifications/broadcasts/{id} | Chi tiết một đợt thông báo |
| DELETE | /api/v1/admin/notifications/broadcasts/{id} | Hủy đợt hẹn giờ chưa gửi, hoặc thu hồi đợt đã gửi (ẩn khỏi hộp thư của người nhận) |
| GET | /api/v1/admin/notifications/statistics | Thống kê thông báo trong days ngày gần nhất (mặc định 30) |

## 41.1. Gửi thông báo hệ thống

| **Endpoint** | **POST /api/v1/admin/notifications/broadcast** |
|---|---|
| **Chức năng** | Gửi thông báo hệ thống |
| **Mục đích** | Gửi thông báo hệ thống. target: ALL (Player + Owner) \| PLAYER \| OWNER \| USERS (kèm userIds). Có thể gắn referenceType + referenceId; scheduledAt để hẹn giờ gửi (bỏ trống = gửi ngay). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateBroadcastRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| title | string | Có | tối đa 255 ký tự |
| body | string | Có | tối đa 2000 ký tự |
| target | string | Không | ALL (mọi Player + Owner) \| PLAYER \| OWNER \| USERS (gửi cho userIds) |
| userIds | List\<Guid (uuid)\>? | Không | Bắt buộc khi Target = USERS |
| referenceType | string? | Không | Liên kết tùy chọn (vd TOURNAMENT + id giải) để FE mở đúng màn hình |
| referenceId | Guid (uuid)? | Không | |
| scheduledAt | DateTimeOffset? | Không | Hẹn giờ gửi (bỏ trống = gửi ngay); phải sau thời điểm hiện tại ít nhất 1 phút, tối đa 30 ngày |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BroadcastResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| body | string | |
| target | string | |
| targetUserCount | int | |
| referenceType | string? | |
| referenceId | Guid (uuid)? | |
| status | string | SCHEDULED \| SENT \| CANCELLED \| RECALLED |
| scheduledAt | DateTimeOffset? | |
| sentAt | DateTimeOffset? | |
| recalledAt | DateTimeOffset? | |
| recipientCount | int | |
| readCount | int | |
| readRate | double | Tỷ lệ đã đọc (%) |
| createdById | Guid (uuid) | |
| createdByName | string | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã hẹn gửi thông báo lúc {thời gian}. |
| **201** | Tạo mới thành công | Đã gửi thông báo tới {sent} người. |
| **201** | Tạo mới thành công | Không có người nhận phù hợp, đợt thông báo được ghi nhận với 0 người nhận. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tiêu đề và nội dung. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | target chỉ nhận: ALL, PLAYER, OWNER, USERS. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 người nhận (userIds). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tối đa 1.000 người nhận cho mỗi đợt. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Một hoặc nhiều người nhận không tồn tại hoặc đã bị khóa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | referenceType chỉ nhận: {danh sách giá trị hợp lệ}. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | referenceType và referenceId phải đi cùng nhau. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thời gian hẹn gửi phải sau thời điểm hiện tại ít nhất 1 phút. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hẹn gửi trong vòng 30 ngày. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 41.2. Lịch sử các đợt thông báo

| **Endpoint** | **GET /api/v1/admin/notifications/broadcasts** |
|---|---|
| **Chức năng** | Lịch sử các đợt thông báo |
| **Mục đích** | Lịch sử các đợt thông báo: số người nhận, số đã đọc, tỷ lệ đọc. Lọc status: SCHEDULED \| SENT \| CANCELLED \| RECALLED. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | SCHEDULED \| SENT \| CANCELLED \| RECALLED |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ BroadcastResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| body | string | |
| target | string | |
| targetUserCount | int | |
| referenceType | string? | |
| referenceId | Guid (uuid)? | |
| status | string | SCHEDULED \| SENT \| CANCELLED \| RECALLED |
| scheduledAt | DateTimeOffset? | |
| sentAt | DateTimeOffset? | |
| recalledAt | DateTimeOffset? | |
| recipientCount | int | |
| readCount | int | |
| readRate | double | Tỷ lệ đã đọc (%) |
| createdById | Guid (uuid) | |
| createdByName | string | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có đợt thông báo nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: SCHEDULED, SENT, CANCELLED, RECALLED. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 41.3. Chi tiết một đợt thông báo

| **Endpoint** | **GET /api/v1/admin/notifications/broadcasts/{id}** |
|---|---|
| **Chức năng** | Chi tiết một đợt thông báo |
| **Mục đích** | Chi tiết một đợt thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BroadcastResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| body | string | |
| target | string | |
| targetUserCount | int | |
| referenceType | string? | |
| referenceId | Guid (uuid)? | |
| status | string | SCHEDULED \| SENT \| CANCELLED \| RECALLED |
| scheduledAt | DateTimeOffset? | |
| sentAt | DateTimeOffset? | |
| recalledAt | DateTimeOffset? | |
| recipientCount | int | |
| readCount | int | |
| readRate | double | Tỷ lệ đã đọc (%) |
| createdById | Guid (uuid) | |
| createdByName | string | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đợt thông báo. |

## 41.4. Hủy đợt hẹn giờ chưa gửi, hoặc thu hồi đợt đã gửi (ẩn khỏi hộp thư của người nhận)

| **Endpoint** | **DELETE /api/v1/admin/notifications/broadcasts/{id}** |
|---|---|
| **Chức năng** | Hủy đợt hẹn giờ chưa gửi, hoặc thu hồi đợt đã gửi (ẩn khỏi hộp thư của người nhận) |
| **Mục đích** | Hủy đợt hẹn giờ chưa gửi, hoặc thu hồi đợt đã gửi (ẩn khỏi hộp thư của người nhận). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy đợt thông báo hẹn giờ. |
| **200** | Thành công | Đã thu hồi thông báo khỏi hộp thư của {recalled} người. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đợt thông báo này đã bị hủy hoặc thu hồi trước đó. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đợt thông báo. |

## 41.5. Thống kê thông báo trong days ngày gần nhất (mặc định 30)

| **Endpoint** | **GET /api/v1/admin/notifications/statistics** |
|---|---|
| **Chức năng** | Thống kê thông báo trong days ngày gần nhất (mặc định 30) |
| **Mục đích** | Thống kê thông báo trong days ngày gần nhất (mặc định 30): tổng gửi / đã đọc, tỷ lệ đọc theo nhóm, theo ngày. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| days | Query | int | Không | Mặc định: 30 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminNotificationStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| days | int | |
| totalSent | int | |
| totalRead | int | |
| readRate | double | |
| broadcastsSent | int | |
| broadcastsScheduled | int | |
| byType | List\<NotificationTypeStatItem\> | Cấu trúc: xem Phụ lục NotificationTypeStatItem |
| daily | List\<NotificationDailyStatItem\> | Cấu trúc: xem Phụ lục NotificationDailyStatItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | days phải từ 1 đến 90. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
