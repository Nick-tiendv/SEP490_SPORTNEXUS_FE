# 23. Rút tiền

*Chủ sân lưu tài khoản ngân hàng và rút tiền từ ví (Admin duyệt thủ công)*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/wallet/bank-account | Xem tài khoản ngân hàng nhận tiền đã lưu |
| PUT | /api/v1/wallet/bank-account | Lưu tài khoản ngân hàng nhận tiền (số tài khoản 6-20 chữ số |
| POST | /api/v1/wallet/withdrawals | Gửi yêu cầu rút tiền về tài khoản đã lưu |
| GET | /api/v1/wallet/withdrawals | Lịch sử yêu cầu rút tiền của tôi (phân trang) |
| POST | /api/v1/wallet/withdrawals/{id}/cancel | Hủy yêu cầu rút tiền đang chờ xử lý (tiền trả lại ví) |

## 23.1. Xem tài khoản ngân hàng nhận tiền đã lưu

| **Endpoint** | **GET /api/v1/wallet/bank-account** |
|---|---|
| **Chức năng** | Xem tài khoản ngân hàng nhận tiền đã lưu |
| **Mục đích** | Xem tài khoản ngân hàng nhận tiền đã lưu. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BankAccountResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bankName | string? | |
| bankAccountNumber | string? | |
| bankAccountHolder | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa lưu tài khoản ngân hàng |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 23.2. Lưu tài khoản ngân hàng nhận tiền (số tài khoản 6-20 chữ số

| **Endpoint** | **PUT /api/v1/wallet/bank-account** |
|---|---|
| **Chức năng** | Lưu tài khoản ngân hàng nhận tiền (số tài khoản 6-20 chữ số |
| **Mục đích** | Lưu tài khoản ngân hàng nhận tiền (số tài khoản 6-20 chữ số; tên chủ tài khoản được viết hoa). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — BankAccountRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bankName | string | Không | |
| bankAccountNumber | string | Không | |
| bankAccountHolder | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BankAccountResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bankName | string? | |
| bankAccountNumber | string? | |
| bankAccountHolder | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã lưu tài khoản ngân hàng |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên ngân hàng (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số tài khoản chỉ gồm 6 đến 20 chữ số |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên chủ tài khoản (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 23.3. Gửi yêu cầu rút tiền về tài khoản đã lưu

| **Endpoint** | **POST /api/v1/wallet/withdrawals** |
|---|---|
| **Chức năng** | Gửi yêu cầu rút tiền về tài khoản đã lưu |
| **Mục đích** | Gửi yêu cầu rút tiền về tài khoản đã lưu: tối thiểu 50.000đ, không rút khi ví âm, mỗi lúc chỉ 1 yêu cầu chờ xử lý. Tiền bị giữ tạm ngay tới khi Admin xác nhận đã chuyển hoặc từ chối. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateWithdrawalRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| amount | decimal | Không | Số tiền rút (tối thiểu Wallet:MinWithdrawal, mặc định 50.000đ) |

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
| **201** | Tạo mới thành công | Đã gửi yêu cầu rút tiền, vui lòng chờ Quản trị viên xử lý |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số tiền rút phải là số nguyên, tối thiểu {MinWithdrawal}đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng lưu tài khoản ngân hàng trước khi rút tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đang có 1 yêu cầu rút tiền chờ xử lý |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ví đang âm (còn nợ do hoàn tiền cho khách), chưa thể rút tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư không đủ (hiện có {Balance}đ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 23.4. Lịch sử yêu cầu rút tiền của tôi (phân trang)

| **Endpoint** | **GET /api/v1/wallet/withdrawals** |
|---|---|
| **Chức năng** | Lịch sử yêu cầu rút tiền của tôi (phân trang) |
| **Mục đích** | Lịch sử yêu cầu rút tiền của tôi (phân trang). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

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
| **200** | Thành công | Chưa có yêu cầu rút tiền nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: PENDING, COMPLETED, REJECTED, CANCELLED |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 23.5. Hủy yêu cầu rút tiền đang chờ xử lý (tiền trả lại ví)

| **Endpoint** | **POST /api/v1/wallet/withdrawals/{id}/cancel** |
|---|---|
| **Chức năng** | Hủy yêu cầu rút tiền đang chờ xử lý (tiền trả lại ví) |
| **Mục đích** | Hủy yêu cầu rút tiền đang chờ xử lý (tiền trả lại ví). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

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
| **200** | Thành công | Đã hủy yêu cầu rút tiền, tiền đã trả lại ví |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hủy được yêu cầu đang chờ xử lý |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy yêu cầu rút tiền |
