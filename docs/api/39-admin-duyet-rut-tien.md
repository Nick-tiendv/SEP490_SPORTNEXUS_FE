# 39. Admin - Duyệt rút tiền

*Admin xử lý yêu cầu rút tiền: chuyển khoản thủ công rồi xác nhận, hoặc từ chối kèm lý do*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/withdrawals | Danh sách yêu cầu rút (đang chờ lên trước) |
| PATCH | /api/v1/admin/withdrawals/{id}/complete | Xác nhận đã chuyển khoản (bắt buộc mã giao dịch ngân hàng) |
| PATCH | /api/v1/admin/withdrawals/{id}/reject | Từ chối kèm lý do, tiền trả lại ví người rút |

## 39.1. Danh sách yêu cầu rút (đang chờ lên trước)

| **Endpoint** | **GET /api/v1/admin/withdrawals** |
|---|---|
| **Chức năng** | Danh sách yêu cầu rút (đang chờ lên trước) |
| **Mục đích** | Danh sách yêu cầu rút (đang chờ lên trước). Lọc: status, keyword, userId. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | PENDING \| COMPLETED \| REJECTED \| CANCELLED |
| keyword | Query | string? | Không | Tên / email người rút, số tài khoản |
| userId | Query | Guid (uuid)? | Không | |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ WithdrawalResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string? | |
| email | string? | |
| phone | string? | |
| amount | decimal | |
| bankName | string | |
| bankAccountNumber | string | |
| bankAccountHolder | string | |
| status | string | PENDING \| COMPLETED \| REJECTED \| CANCELLED |
| rejectReason | string? | |
| bankTransactionRef | string? | |
| processedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 39.2. Xác nhận đã chuyển khoản (bắt buộc mã giao dịch ngân hàng)

| **Endpoint** | **PATCH /api/v1/admin/withdrawals/{id}/complete** |
|---|---|
| **Chức năng** | Xác nhận đã chuyển khoản (bắt buộc mã giao dịch ngân hàng) |
| **Mục đích** | Xác nhận đã chuyển khoản (bắt buộc mã giao dịch ngân hàng). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — CompleteWithdrawalRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bankTransactionRef | string | Không | Mã giao dịch ngân hàng khi Admin đã chuyển khoản |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: WithdrawalResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string? | |
| email | string? | |
| phone | string? | |
| amount | decimal | |
| bankName | string | |
| bankAccountNumber | string | |
| bankAccountHolder | string | |
| status | string | PENDING \| COMPLETED \| REJECTED \| CANCELLED |
| rejectReason | string? | |
| bankTransactionRef | string? | |
| processedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xác nhận chuyển tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập mã giao dịch ngân hàng (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Yêu cầu đã được xử lý trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy yêu cầu rút tiền |

## 39.3. Từ chối kèm lý do, tiền trả lại ví người rút

| **Endpoint** | **PATCH /api/v1/admin/withdrawals/{id}/reject** |
|---|---|
| **Chức năng** | Từ chối kèm lý do, tiền trả lại ví người rút |
| **Mục đích** | Từ chối kèm lý do, tiền trả lại ví người rút. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — RejectWithdrawalRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: WithdrawalResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string? | |
| email | string? | |
| phone | string? | |
| amount | decimal | |
| bankName | string | |
| bankAccountNumber | string | |
| bankAccountHolder | string | |
| status | string | PENDING \| COMPLETED \| REJECTED \| CANCELLED |
| rejectReason | string? | |
| bankTransactionRef | string? | |
| processedAt | DateTimeOffset? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã từ chối yêu cầu, tiền đã trả lại ví |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do từ chối (tối đa 500 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Yêu cầu đã được xử lý trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy yêu cầu rút tiền |
