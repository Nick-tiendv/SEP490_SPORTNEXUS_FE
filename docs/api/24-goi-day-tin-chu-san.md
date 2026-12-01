# 24. Gói đẩy tin (chủ sân)

*Chủ sân mua gói đẩy cơ sở / giải đấu lên đầu danh sách (trả bằng ví)*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/promotions/packages | Các gói đang bán (targetType |
| POST | /api/v1/promotions | Mua gói cho 1 cơ sở / giải đấu của mình |
| GET | /api/v1/promotions/mine | Các lượt đẩy tin đã mua |

## 24.1. Các gói đang bán (targetType

| **Endpoint** | **GET /api/v1/promotions/packages** |
|---|---|
| **Chức năng** | Các gói đang bán (targetType |
| **Mục đích** | Các gói đang bán (targetType: FACILITY \| TOURNAMENT). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| targetType | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ PromotionPackageResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| targetType | string | |
| durationDays | int | |
| price | decimal | |
| isActive | bool | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có gói đẩy tin nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | targetType chỉ nhận: FACILITY, TOURNAMENT |

## 24.2. Mua gói cho 1 cơ sở / giải đấu của mình

| **Endpoint** | **POST /api/v1/promotions** |
|---|---|
| **Chức năng** | Mua gói cho 1 cơ sở / giải đấu của mình |
| **Mục đích** | Mua gói cho 1 cơ sở / giải đấu của mình; đang có lượt chạy thì nối thêm thời hạn. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — PurchasePromotionRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| packageId | Guid (uuid) | Không | |
| targetId | Guid (uuid) | Không | Id cơ sở (gói FACILITY) hoặc giải đấu mẹ (gói TOURNAMENT) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PromotionResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| packageId | Guid (uuid) | |
| packageName | string | |
| ownerId | Guid (uuid) | |
| ownerName | string? | |
| targetType | string | |
| targetId | Guid (uuid) | |
| targetName | string | |
| price | decimal | |
| startAt | DateTimeOffset | |
| endAt | DateTimeOffset | |
| status | string | SCHEDULED (chờ tới lượt) \| ACTIVE \| EXPIRED |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã mua gói "{Name}" cho {targetName}, hiệu lực tới {thời gian} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn gói và cơ sở / giải đấu cần đẩy tin |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở chưa được duyệt hoặc đang bị khóa, không thể đẩy tin |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã kết thúc hoặc bị hủy, không thể đẩy tin |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ (cần {Price}đ, hiện có {Balance}đ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ đẩy tin được cơ sở của mình |
| **403** | Không có quyền | Bạn chỉ đẩy tin được giải đấu của mình |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Gói đẩy tin không tồn tại hoặc đã ngừng bán |
| **404** | Không tìm thấy | Không tìm thấy cơ sở |
| **404** | Không tìm thấy | Không tìm thấy giải đấu |

## 24.3. Các lượt đẩy tin đã mua

| **Endpoint** | **GET /api/v1/promotions/mine** |
|---|---|
| **Chức năng** | Các lượt đẩy tin đã mua |
| **Mục đích** | Các lượt đẩy tin đã mua. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| activeOnly | Query | bool | Không | Mặc định: false |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ PromotionResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| packageId | Guid (uuid) | |
| packageName | string | |
| ownerId | Guid (uuid) | |
| ownerName | string? | |
| targetType | string | |
| targetId | Guid (uuid) | |
| targetName | string | |
| price | decimal | |
| startAt | DateTimeOffset | |
| endAt | DateTimeOffset | |
| status | string | SCHEDULED (chờ tới lượt) \| ACTIVE \| EXPIRED |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có lượt đẩy tin nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
