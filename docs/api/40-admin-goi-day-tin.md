# 40. Admin - Gói đẩy tin

*Admin quản lý gói đẩy tin và xem các lượt đã bán*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/promotions/packages | Danh sách gói đẩy tin (lọc theo loại đối tượng FACILITY / TOURNAMENT) |
| POST | /api/v1/admin/promotions/packages | Tạo gói đẩy tin mới (tên, loại đối tượng, số ngày, giá) |
| PUT | /api/v1/admin/promotions/packages/{id} | Cập nhật gói đẩy tin |
| DELETE | /api/v1/admin/promotions/packages/{id} | Xóa (ngừng bán) gói đẩy tin |
| GET | /api/v1/admin/promotions | Các lượt đẩy tin đã bán (lọc targetType, activeOnly) |

## 40.1. Danh sách gói đẩy tin (lọc theo loại đối tượng FACILITY / TOURNAMENT)

| **Endpoint** | **GET /api/v1/admin/promotions/packages** |
|---|---|
| **Chức năng** | Danh sách gói đẩy tin (lọc theo loại đối tượng FACILITY / TOURNAMENT) |
| **Mục đích** | Danh sách gói đẩy tin (lọc theo loại đối tượng FACILITY / TOURNAMENT). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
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
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 40.2. Tạo gói đẩy tin mới (tên, loại đối tượng, số ngày, giá)

| **Endpoint** | **POST /api/v1/admin/promotions/packages** |
|---|---|
| **Chức năng** | Tạo gói đẩy tin mới (tên, loại đối tượng, số ngày, giá) |
| **Mục đích** | Tạo gói đẩy tin mới (tên, loại đối tượng, số ngày, giá). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — PromotionPackageRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Không | |
| description | string? | Không | |
| targetType | string | Không | FACILITY (đẩy cơ sở lên đầu tìm kiếm) \| TOURNAMENT (đẩy giải lên đầu danh sách giải) |
| durationDays | int | Không | |
| price | decimal | Không | |
| isActive | bool? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PromotionPackageResponse

| **Trường** | **Kiểu** | **Mô tả** |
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
| **201** | Tạo mới thành công | Đã tạo gói đẩy tin |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên gói (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | targetType chỉ nhận: FACILITY, TOURNAMENT |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thời hạn gói phải từ 1 đến 365 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá gói phải lớn hơn 0 và không vượt quá 100.000.000đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mô tả tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 40.3. Cập nhật gói đẩy tin

| **Endpoint** | **PUT /api/v1/admin/promotions/packages/{id}** |
|---|---|
| **Chức năng** | Cập nhật gói đẩy tin |
| **Mục đích** | Cập nhật gói đẩy tin. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — PromotionPackageRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Không | |
| description | string? | Không | |
| targetType | string | Không | FACILITY (đẩy cơ sở lên đầu tìm kiếm) \| TOURNAMENT (đẩy giải lên đầu danh sách giải) |
| durationDays | int | Không | |
| price | decimal | Không | |
| isActive | bool? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PromotionPackageResponse

| **Trường** | **Kiểu** | **Mô tả** |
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
| **200** | Thành công | Đã cập nhật gói (lượt đã mua giữ nguyên giá và thời hạn cũ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên gói (tối đa 100 ký tự) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | targetType chỉ nhận: FACILITY, TOURNAMENT |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thời hạn gói phải từ 1 đến 365 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá gói phải lớn hơn 0 và không vượt quá 100.000.000đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mô tả tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy gói đẩy tin |

## 40.4. Xóa (ngừng bán) gói đẩy tin

| **Endpoint** | **DELETE /api/v1/admin/promotions/packages/{id}** |
|---|---|
| **Chức năng** | Xóa (ngừng bán) gói đẩy tin |
| **Mục đích** | Xóa (ngừng bán) gói đẩy tin. Dành cho Admin. |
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
| **200** | Thành công | Đã xóa gói đẩy tin (lượt đang chạy vẫn hiệu lực tới khi hết hạn) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy gói đẩy tin |

## 40.5. Các lượt đẩy tin đã bán (lọc targetType, activeOnly)

| **Endpoint** | **GET /api/v1/admin/promotions** |
|---|---|
| **Chức năng** | Các lượt đẩy tin đã bán (lọc targetType, activeOnly) |
| **Mục đích** | Các lượt đẩy tin đã bán (lọc targetType, activeOnly). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| targetType | Query | string? | Không | |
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
