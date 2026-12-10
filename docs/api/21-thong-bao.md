# 21. Thông báo

*Thông báo của người dùng đang đăng nhập (Player / Owner / Admin dùng chung)*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/notifications | Thông báo của tôi (mới nhất trước) |
| GET | /api/v1/notifications/unread-count | Số thông báo chưa đọc (tổng và theo từng nhóm) - dùng cho chấm đỏ trên chuông |
| PUT | /api/v1/notifications/{id}/read | Đánh dấu một thông báo của tôi là đã đọc |
| PUT | /api/v1/notifications/read-all | Đánh dấu tất cả thông báo là đã đọc (truyền type để chỉ đánh dấu một nhóm) |
| DELETE | /api/v1/notifications/{id} | Xóa một thông báo của tôi |
| DELETE | /api/v1/notifications | Xóa tất cả thông báo đã đọc |
| GET | /api/v1/notifications/settings | Cài đặt nhận thông báo |
| PUT | /api/v1/notifications/settings | Cập nhật cài đặt |

## 21.1. Thông báo của tôi (mới nhất trước)

| **Endpoint** | **GET /api/v1/notifications** |
|---|---|
| **Chức năng** | Thông báo của tôi (mới nhất trước) |
| **Mục đích** | Thông báo của tôi (mới nhất trước). Lọc: type (BOOKING \| LFG \| TEAM \| TOURNAMENT \| REVIEW \| COMMUNITY \| WALLET \| REPORT \| SYSTEM), unreadOnly. Mỗi thông báo có referenceType + referenceId để FE mở đúng màn hình. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| type | Query | string? | Không | BOOKING \| LFG \| TEAM \| TOURNAMENT \| REVIEW \| COMMUNITY \| WALLET \| REPORT \| SYSTEM |
| unreadOnly | Query | bool | Không | true = chỉ thông báo chưa đọc |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ NotificationResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| body | string | |
| type | string | BOOKING \| LFG \| TEAM \| TOURNAMENT \| REVIEW \| COMMUNITY \| WALLET \| REPORT \| SYSTEM |
| referenceType | string? | BOOKING \| LFG_CARD \| TEAM \| TEAM_INVITATION \| TOURNAMENT \| FACILITY_REVIEW \| FACILITY \| COMMUNITY_POST \| REPORT \| WALLET |
| referenceId | Guid (uuid)? | |
| isRead | bool | |
| readAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa có thông báo nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 21.2. Số thông báo chưa đọc (tổng và theo từng nhóm) - dùng cho chấm đỏ trên chuông

| **Endpoint** | **GET /api/v1/notifications/unread-count** |
|---|---|
| **Chức năng** | Số thông báo chưa đọc (tổng và theo từng nhóm) - dùng cho chấm đỏ trên chuông |
| **Mục đích** | Số thông báo chưa đọc (tổng và theo từng nhóm) - dùng cho chấm đỏ trên chuông. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UnreadCountResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| total | int | |
| byType | Dictionary\<string, int\> | Số chưa đọc theo từng nhóm (chỉ nhóm có thông báo chưa đọc) |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 21.3. Đánh dấu một thông báo của tôi là đã đọc

| **Endpoint** | **PUT /api/v1/notifications/{id}/read** |
|---|---|
| **Chức năng** | Đánh dấu một thông báo của tôi là đã đọc |
| **Mục đích** | Đánh dấu một thông báo của tôi là đã đọc. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **200** | Thành công | Đã đánh dấu đã đọc. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông báo. |

## 21.4. Đánh dấu tất cả thông báo là đã đọc (truyền type để chỉ đánh dấu một nhóm)

| **Endpoint** | **PUT /api/v1/notifications/read-all** |
|---|---|
| **Chức năng** | Đánh dấu tất cả thông báo là đã đọc (truyền type để chỉ đánh dấu một nhóm) |
| **Mục đích** | Đánh dấu tất cả thông báo là đã đọc (truyền type để chỉ đánh dấu một nhóm). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| type | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có thông báo chưa đọc. |
| **200** | Thành công | Đã đánh dấu {updated} thông báo là đã đọc. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 21.5. Xóa một thông báo của tôi

| **Endpoint** | **DELETE /api/v1/notifications/{id}** |
|---|---|
| **Chức năng** | Xóa một thông báo của tôi |
| **Mục đích** | Xóa một thông báo của tôi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **200** | Thành công | Đã xóa thông báo. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông báo. |

## 21.6. Xóa tất cả thông báo đã đọc

| **Endpoint** | **DELETE /api/v1/notifications** |
|---|---|
| **Chức năng** | Xóa tất cả thông báo đã đọc |
| **Mục đích** | Xóa tất cả thông báo đã đọc. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có thông báo đã đọc để xóa. |
| **200** | Thành công | Đã xóa {deleted} thông báo đã đọc. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 21.7. Cài đặt nhận thông báo

| **Endpoint** | **GET /api/v1/notifications/settings** |
|---|---|
| **Chức năng** | Cài đặt nhận thông báo |
| **Mục đích** | Cài đặt nhận thông báo: nhóm nào đang bật / tắt (BOOKING, WALLET, REPORT, SYSTEM luôn bật). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: NotificationSettingsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| types | List\<NotificationTypeSetting\> | Cấu trúc: xem Phụ lục NotificationTypeSetting |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản. |

## 21.8. Cập nhật cài đặt

| **Endpoint** | **PUT /api/v1/notifications/settings** |
|---|---|
| **Chức năng** | Cập nhật cài đặt |
| **Mục đích** | Cập nhật cài đặt: truyền danh sách nhóm muốn tắt (thay toàn bộ cài đặt cũ; gửi \[\] để bật lại tất cả). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — UpdateNotificationSettingsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| disabledTypes | List\<string\> | Không | Danh sách nhóm muốn TẮT (thay toàn bộ cài đặt cũ). Không tắt được BOOKING, WALLET, REPORT, SYSTEM |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: NotificationSettingsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| types | List\<NotificationTypeSetting\> | Cấu trúc: xem Phụ lục NotificationTypeSetting |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật cài đặt thông báo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nhóm thông báo không hợp lệ: {danh sách giá trị hợp lệ}. Hợp lệ: {danh sách giá trị hợp lệ}. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể tắt nhóm thông báo bắt buộc: {danh sách giá trị hợp lệ}. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản. |
