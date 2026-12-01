# 32. Admin - Duyệt eKYC chủ sân

*Admin duyệt hồ sơ xác minh danh tính (eKYC) của chủ sân*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/owner-verifications | Danh sách hồ sơ (chờ duyệt lên trước |
| GET | /api/v1/admin/owner-verifications/{id} | Chi tiết hồ sơ kèm ảnh CCCD, ảnh chân dung |
| PATCH | /api/v1/admin/owner-verifications/{id}/approve | Duyệt hồ sơ eKYC của chủ sân |
| PATCH | /api/v1/admin/owner-verifications/{id}/reject | Từ chối kèm lý do |

## 32.1. Danh sách hồ sơ (chờ duyệt lên trước

| **Endpoint** | **GET /api/v1/admin/owner-verifications** |
|---|---|
| **Chức năng** | Danh sách hồ sơ (chờ duyệt lên trước |
| **Mục đích** | Danh sách hồ sơ (chờ duyệt lên trước; CCCD chỉ hiện 4 số cuối). Lọc: status, keyword. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |
| keyword | Query | string? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ OwnerVerificationResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| accountName | string? | Tên tài khoản (tên hiển thị trên app) |
| accountEmail | string? | |
| accountPhone | string? | |
| fullName | string | Họ tên trên CCCD |
| idNumber | string | Danh sách chỉ hiện 4 số cuối; xem chi tiết mới hiện đủ |
| dateOfBirth | DateTime | |
| address | string? | |
| idFrontImageUrl | string? | |
| idBackImageUrl | string? | |
| selfieImageUrl | string? | |
| businessLicenseUrl | string? | |
| status | string | PENDING \| APPROVED \| REJECTED |
| rejectReason | string? | |
| reviewedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có hồ sơ nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: PENDING, APPROVED, REJECTED |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 32.2. Chi tiết hồ sơ kèm ảnh CCCD, ảnh chân dung

| **Endpoint** | **GET /api/v1/admin/owner-verifications/{id}** |
|---|---|
| **Chức năng** | Chi tiết hồ sơ kèm ảnh CCCD, ảnh chân dung |
| **Mục đích** | Chi tiết hồ sơ kèm ảnh CCCD, ảnh chân dung. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerVerificationResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| accountName | string? | Tên tài khoản (tên hiển thị trên app) |
| accountEmail | string? | |
| accountPhone | string? | |
| fullName | string | Họ tên trên CCCD |
| idNumber | string | Danh sách chỉ hiện 4 số cuối; xem chi tiết mới hiện đủ |
| dateOfBirth | DateTime | |
| address | string? | |
| idFrontImageUrl | string? | |
| idBackImageUrl | string? | |
| selfieImageUrl | string? | |
| businessLicenseUrl | string? | |
| status | string | PENDING \| APPROVED \| REJECTED |
| rejectReason | string? | |
| reviewedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy hồ sơ xác minh |

## 32.3. Duyệt hồ sơ eKYC của chủ sân

| **Endpoint** | **PATCH /api/v1/admin/owner-verifications/{id}/approve** |
|---|---|
| **Chức năng** | Duyệt hồ sơ eKYC của chủ sân |
| **Mục đích** | Duyệt hồ sơ eKYC của chủ sân; sau khi duyệt chủ sân mới tạo được cơ sở. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerVerificationResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| accountName | string? | Tên tài khoản (tên hiển thị trên app) |
| accountEmail | string? | |
| accountPhone | string? | |
| fullName | string | Họ tên trên CCCD |
| idNumber | string | Danh sách chỉ hiện 4 số cuối; xem chi tiết mới hiện đủ |
| dateOfBirth | DateTime | |
| address | string? | |
| idFrontImageUrl | string? | |
| idBackImageUrl | string? | |
| selfieImageUrl | string? | |
| businessLicenseUrl | string? | |
| status | string | PENDING \| APPROVED \| REJECTED |
| rejectReason | string? | |
| reviewedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã duyệt hồ sơ |
| **200** | Thành công | Đã từ chối hồ sơ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do từ chối (tối đa 500 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hồ sơ đã được xử lý trước đó |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy hồ sơ xác minh |
| **409** | Xung đột / trùng lặp | Số CCCD này đã được dùng để xác minh tài khoản khác |

## 32.4. Từ chối kèm lý do

| **Endpoint** | **PATCH /api/v1/admin/owner-verifications/{id}/reject** |
|---|---|
| **Chức năng** | Từ chối kèm lý do |
| **Mục đích** | Từ chối kèm lý do; chủ sân sửa và gửi lại hồ sơ. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — RejectOwnerVerificationRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerVerificationResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| accountName | string? | Tên tài khoản (tên hiển thị trên app) |
| accountEmail | string? | |
| accountPhone | string? | |
| fullName | string | Họ tên trên CCCD |
| idNumber | string | Danh sách chỉ hiện 4 số cuối; xem chi tiết mới hiện đủ |
| dateOfBirth | DateTime | |
| address | string? | |
| idFrontImageUrl | string? | |
| idBackImageUrl | string? | |
| selfieImageUrl | string? | |
| businessLicenseUrl | string? | |
| status | string | PENDING \| APPROVED \| REJECTED |
| rejectReason | string? | |
| reviewedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã duyệt hồ sơ |
| **200** | Thành công | Đã từ chối hồ sơ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do từ chối (tối đa 500 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hồ sơ đã được xử lý trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy hồ sơ xác minh |
| **409** | Xung đột / trùng lặp | Số CCCD này đã được dùng để xác minh tài khoản khác |
