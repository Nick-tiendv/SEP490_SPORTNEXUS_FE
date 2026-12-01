# 36. Admin - Quản lý giải đấu

*Admin quản lý giải đấu toàn hệ thống (xem chi tiết / bracket dùng API công khai /tournaments/{id})*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/tournaments | Danh sách giải tổng (kể cả giải bị khóa / đã hủy) |
| GET | /api/v1/admin/tournaments/statistics | Thống kê giải đấu toàn hệ thống |
| PATCH | /api/v1/admin/tournaments/{id}/lock | Khóa giải vi phạm |
| PATCH | /api/v1/admin/tournaments/{id}/unlock | Mở khóa giải đấu |
| PATCH | /api/v1/admin/tournaments/{id}/cancel | Admin hủy giải |

## 36.1. Danh sách giải tổng (kể cả giải bị khóa / đã hủy)

| **Endpoint** | **GET /api/v1/admin/tournaments** |
|---|---|
| **Chức năng** | Danh sách giải tổng (kể cả giải bị khóa / đã hủy) |
| **Mục đích** | Danh sách giải tổng (kể cả giải bị khóa / đã hủy). Lọc: keyword, status, facilityId, ownerId, isLocked. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | |
| status | Query | string? | Không | |
| facilityId | Query | Guid (uuid)? | Không | |
| ownerId | Query | Guid (uuid)? | Không | |
| isLocked | Query | bool? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminTournamentItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| status | string | |
| format | string | |
| categoryType | string | |
| facilityId | Guid (uuid) | |
| facilityName | string? | |
| ownerId | Guid (uuid) | |
| ownerName | string? | |
| categoryId | Guid (uuid) | |
| categoryName | string? | |
| subTournamentCount | int | |
| participantCount | int | |
| prizeFundAmount | decimal | |
| prizePaidAmount | decimal | |
| isLocked | bool | |
| lockReason | string? | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| settledAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: OPEN, IN_PROGRESS, FINISHED, CANCELLED |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 36.2. Thống kê giải đấu toàn hệ thống

| **Endpoint** | **GET /api/v1/admin/tournaments/statistics** |
|---|---|
| **Chức năng** | Thống kê giải đấu toàn hệ thống |
| **Mục đích** | Thống kê giải đấu toàn hệ thống: số giải theo trạng thái, giải bị khóa, người tham gia, phí tham gia, quỹ thưởng, cơ sở tổ chức nhiều giải nhất. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTournamentStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalTournaments | int | |
| open | int | |
| inProgress | int | |
| finished | int | |
| cancelled | int | |
| locked | int | |
| subTournaments | int | |
| totalParticipants | int | |
| entryFeesToOwners | decimal | |
| entryFeesRefunded | decimal | |
| prizeFundsHeld | decimal | |
| prizesPaid | decimal | |
| topFacilities | List\<AdminTournamentTopFacility\> | Cấu trúc: xem Phụ lục AdminTournamentTopFacility |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 36.3. Khóa giải vi phạm

| **Endpoint** | **PATCH /api/v1/admin/tournaments/{id}/lock** |
|---|---|
| **Chức năng** | Khóa giải vi phạm |
| **Mục đích** | Khóa giải vi phạm: ẩn khỏi danh sách công khai, ngừng nhận đăng ký, chủ sân không thao tác được. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — ReasonRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTournamentItemResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| status | string | |
| format | string | |
| categoryType | string | |
| facilityId | Guid (uuid) | |
| facilityName | string? | |
| ownerId | Guid (uuid) | |
| ownerName | string? | |
| categoryId | Guid (uuid) | |
| categoryName | string? | |
| subTournamentCount | int | |
| participantCount | int | |
| prizeFundAmount | decimal | |
| prizePaidAmount | decimal | |
| isLocked | bool | |
| lockReason | string? | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| settledAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã khóa giải đấu |
| **200** | Thành công | Đã mở khóa giải đấu |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ khóa được giải tổng (giải mẹ); các bảng con bị khóa theo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đã bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do khóa giải |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải không bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại |

## 36.4. Mở khóa giải đấu

| **Endpoint** | **PATCH /api/v1/admin/tournaments/{id}/unlock** |
|---|---|
| **Chức năng** | Mở khóa giải đấu |
| **Mục đích** | Mở khóa giải đấu; giải hiển thị và nhận đăng ký trở lại, chủ sân nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTournamentItemResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| status | string | |
| format | string | |
| categoryType | string | |
| facilityId | Guid (uuid) | |
| facilityName | string? | |
| ownerId | Guid (uuid) | |
| ownerName | string? | |
| categoryId | Guid (uuid) | |
| categoryName | string? | |
| subTournamentCount | int | |
| participantCount | int | |
| prizeFundAmount | decimal | |
| prizePaidAmount | decimal | |
| isLocked | bool | |
| lockReason | string? | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| settledAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã khóa giải đấu |
| **200** | Thành công | Đã mở khóa giải đấu |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ khóa được giải tổng (giải mẹ); các bảng con bị khóa theo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đã bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do khóa giải |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải không bị khóa |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại |

## 36.5. Admin hủy giải

| **Endpoint** | **PATCH /api/v1/admin/tournaments/{id}/cancel** |
|---|---|
| **Chức năng** | Admin hủy giải |
| **Mục đích** | Admin hủy giải: hoàn lệ phí, trả quỹ thưởng chưa dùng cho chủ sân, thông báo mọi người. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — ReasonRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy giải đấu, hoàn lệ phí cho người tham gia và trả lại quỹ thưởng chưa dùng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do hủy giải. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã bị hủy trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã kết thúc, không thể hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mọi bảng đấu đã kết thúc, không còn gì để hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |
