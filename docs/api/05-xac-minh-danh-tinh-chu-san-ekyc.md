# 5. Xác minh danh tính chủ sân (eKYC)

*Chủ sân gửi hồ sơ xác minh danh tính (eKYC): ảnh CCCD 2 mặt, ảnh chân dung cầm CCCD. Phải được Admin duyệt mới tạo được cơ sở*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/owner/verification | Hồ sơ xác minh gần nhất (null = chưa gửi) |
| POST | /api/v1/owner/verification/images | Tải 1 ảnh hồ sơ lên (multipart/form-data, field "file" |
| POST | /api/v1/owner/verification | Gửi hồ sơ xác minh (gửi lại được khi bị từ chối) |

## 5.1. Hồ sơ xác minh gần nhất (null = chưa gửi)

| **Endpoint** | **GET /api/v1/owner/verification** |
|---|---|
| **Chức năng** | Hồ sơ xác minh gần nhất (null = chưa gửi) |
| **Mục đích** | Hồ sơ xác minh gần nhất (null = chưa gửi). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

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
| **200** | Thành công | Bạn chưa gửi hồ sơ xác minh |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 5.2. Tải 1 ảnh hồ sơ lên (multipart/form-data, field "file"

| **Endpoint** | **POST /api/v1/owner/verification/images** |
|---|---|
| **Chức năng** | Tải 1 ảnh hồ sơ lên (multipart/form-data, field "file" |
| **Mục đích** | Tải 1 ảnh hồ sơ lên (multipart/form-data, field "file"; JPG/PNG/WEBP, tối đa 5MB), trả về url. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | multipart/form-data |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| file | Form | file | Có | Gửi dạng multipart/form-data |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UploadImageResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| url | string | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tải ảnh lên thành công |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ảnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ảnh không được vượt quá 5MB |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **500** | Lỗi hệ thống | Tải ảnh lên thất bại, vui lòng thử lại sau |

## 5.3. Gửi hồ sơ xác minh (gửi lại được khi bị từ chối)

| **Endpoint** | **POST /api/v1/owner/verification** |
|---|---|
| **Chức năng** | Gửi hồ sơ xác minh (gửi lại được khi bị từ chối) |
| **Mục đích** | Gửi hồ sơ xác minh (gửi lại được khi bị từ chối). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SubmitOwnerVerificationRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| fullName | string | Không | Họ tên đúng như trên CCCD |
| idNumber | string | Không | Số CCCD 12 chữ số |
| dateOfBirth | DateTime | Không | |
| address | string? | Không | |
| idFrontImageUrl | string | Không | Link ảnh lấy từ POST /api/v1/owner/verification/images |
| idBackImageUrl | string | Không | |
| selfieImageUrl | string | Không | Ảnh chân dung cầm CCCD |
| businessLicenseUrl | string? | Không | |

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
| **201** | Tạo mới thành công | Đã gửi hồ sơ xác minh, vui lòng chờ Quản trị viên duyệt |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập họ tên đúng như trên CCCD (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số CCCD phải gồm đúng 12 chữ số |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chủ sân phải từ 18 tuổi trở lên |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Địa chỉ tối đa 300 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng tải lên {label} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Link giấy phép kinh doanh không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hồ sơ của bạn đang chờ Quản trị viên duyệt |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản đã được xác minh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **409** | Xung đột / trùng lặp | Số CCCD này đã được dùng để xác minh tài khoản khác |
