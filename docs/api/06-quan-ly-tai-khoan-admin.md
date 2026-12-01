# 6. Quản lý tài khoản (Admin)

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/accounts | Lấy danh sách toàn bộ tài khoản |
| GET | /api/accounts/{id} | Xem chi tiết tài khoản theo ID |
| GET | /api/accounts/admin/by-phone | Tra cứu đầy đủ thông tin tài khoản bằng SĐT (Chỉ Admin mới có quyền) |
| GET | /api/accounts/lookup | Tra cứu người dùng bằng SĐT để mời vào đội, chia tiền đặt sân (SĐT đã được che PhoneMasked để bảo mật) |
| POST | /api/accounts | Tạo tài khoản mới trực tiếp |
| PUT | /api/accounts/{id} | Cập nhật thông tin tài khoản (Vai trò, Số dư, Trạng thái hoạt động,...) |
| DELETE | /api/accounts/{id} | Xóa tài khoản |
| PATCH | /api/accounts/{id}/toggle-status | Khóa hoặc Mở khóa tài khoản (Khi khóa sẽ lập tức thu hồi mọi phiên đăng nhập) |

## 6.1. Lấy danh sách toàn bộ tài khoản

| **Endpoint** | **GET /api/accounts** |
|---|---|
| **Chức năng** | Lấy danh sách toàn bộ tài khoản |
| **Mục đích** | Admin: Lấy danh sách toàn bộ tài khoản. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AccountReponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 6.2. Xem chi tiết tài khoản theo ID

| **Endpoint** | **GET /api/accounts/{id}** |
|---|---|
| **Chức năng** | Xem chi tiết tài khoản theo ID |
| **Mục đích** | Admin: Xem chi tiết tài khoản theo ID. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AccountReponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Account not found |

## 6.3. Tra cứu đầy đủ thông tin tài khoản bằng SĐT (Chỉ Admin mới có quyền)

| **Endpoint** | **GET /api/accounts/admin/by-phone** |
|---|---|
| **Chức năng** | Tra cứu đầy đủ thông tin tài khoản bằng SĐT (Chỉ Admin mới có quyền) |
| **Mục đích** | Admin: Tra cứu đầy đủ thông tin tài khoản bằng SĐT (Chỉ Admin mới có quyền). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| phone | Query | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AccountReponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không tìm thấy tài khoản nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không được để trống |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 6.4. Tra cứu người dùng bằng SĐT để mời vào đội, chia tiền đặt sân (SĐT đã được che PhoneMasked để bảo mật)

| **Endpoint** | **GET /api/accounts/lookup** |
|---|---|
| **Chức năng** | Tra cứu người dùng bằng SĐT để mời vào đội, chia tiền đặt sân (SĐT đã được che PhoneMasked để bảo mật) |
| **Mục đích** | Người dùng / Khách: Tra cứu người dùng bằng SĐT để mời vào đội, chia tiền đặt sân (SĐT đã được che PhoneMasked để bảo mật). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| phone | Query | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AccountLookupResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| fullName | string | |
| avatarUrl | string? | |
| phoneMasked | string | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không được để trống |
| **404** | Không tìm thấy | Không tìm thấy người dùng phù hợp với số điện thoại này |

## 6.5. Tạo tài khoản mới trực tiếp

| **Endpoint** | **POST /api/accounts** |
|---|---|
| **Chức năng** | Tạo tài khoản mới trực tiếp |
| **Mục đích** | Admin: Tạo tài khoản mới trực tiếp. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateAccountRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| username | string | Không | |
| password | string? | Không | |
| fullName | string | Không | |
| phone | string | Không | |
| email | string | Không | |
| avatarUrl | string? | Không | |
| fairPlayScore | decimal | Không | |
| isActive | bool | Không | |
| roleId | Guid (uuid) | Không | |
| walletBalance | decimal | Không | Không còn dùng: số dư chỉ thay đổi qua ví (Admin điều chỉnh tại /api/v1/admin/wallets/{userId}/adjust) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AccountReponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Created |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Username already exists |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Invalid role |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 6.6. Cập nhật thông tin tài khoản (Vai trò, Số dư, Trạng thái hoạt động,...)

| **Endpoint** | **PUT /api/accounts/{id}** |
|---|---|
| **Chức năng** | Cập nhật thông tin tài khoản (Vai trò, Số dư, Trạng thái hoạt động,...) |
| **Mục đích** | Admin: Cập nhật thông tin tài khoản (Vai trò, Số dư, Trạng thái hoạt động,...). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateAccountRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| username | string? | Không | |
| password | string? | Không | |
| fullName | string? | Không | |
| phone | string? | Không | |
| email | string? | Không | |
| avatarUrl | string? | Không | |
| fairPlayScore | decimal? | Không | |
| isActive | bool? | Không | |
| roleId | Guid (uuid)? | Không | |
| walletBalance | decimal? | Không | Không còn dùng: số dư chỉ thay đổi qua ví (Admin điều chỉnh tại /api/v1/admin/wallets/{userId}/adjust) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AccountReponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Updated |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Username already in use |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Invalid role |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Account not found |

## 6.7. Xóa tài khoản

| **Endpoint** | **DELETE /api/accounts/{id}** |
|---|---|
| **Chức năng** | Xóa tài khoản |
| **Mục đích** | Admin: Xóa tài khoản. Dành cho Admin. |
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
| **200** | Thành công | Deleted |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Account not found |

## 6.8. Khóa hoặc Mở khóa tài khoản (Khi khóa sẽ lập tức thu hồi mọi phiên đăng nhập)

| **Endpoint** | **PATCH /api/accounts/{id}/toggle-status** |
|---|---|
| **Chức năng** | Khóa hoặc Mở khóa tài khoản (Khi khóa sẽ lập tức thu hồi mọi phiên đăng nhập) |
| **Mục đích** | Admin: Khóa hoặc Mở khóa tài khoản (Khi khóa sẽ lập tức thu hồi mọi phiên đăng nhập). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AccountReponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| isActive | bool | |
| roleId | Guid (uuid) | |
| roleName | string | |
| walletBalance | decimal | |
| createAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã kích hoạt tài khoản. |
| **200** | Thành công | Đã khóa tài khoản thành công và thu hồi phiên đăng nhập. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Account not found |
