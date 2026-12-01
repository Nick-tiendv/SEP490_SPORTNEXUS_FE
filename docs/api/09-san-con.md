# 9. Sân con

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/facilities/{facilityId}/courts | Danh sách sân con của một cơ sở |
| GET | /api/v1/facilities/{facilityId}/courts/{courtId} | Chi tiết 1 sân con |
| POST | /api/v1/facilities/{facilityId}/courts | Chủ sân thêm sân con cho cơ sở |
| PUT | /api/v1/facilities/{facilityId}/courts/{courtId} | Chủ sân cập nhật sân con (tên, môn, giá mặc định, trạng thái) |
| DELETE | /api/v1/facilities/{facilityId}/courts/{courtId} | Chủ sân xóa sân con (không xóa được khi còn đơn sắp tới) |

## 9.1. Danh sách sân con của một cơ sở

| **Endpoint** | **GET /api/v1/facilities/{facilityId}/courts** |
|---|---|
| **Chức năng** | Danh sách sân con của một cơ sở |
| **Mục đích** | Danh sách sân con của một cơ sở. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ CourtResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| facilityId | Guid (uuid) | |
| categoryId | Guid (uuid) | |
| categoryName | string | |
| name | string | |
| status | string | |
| defaultPrice | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Sân này hiện chưa có cụm sân con nào |
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 9.2. Chi tiết 1 sân con

| **Endpoint** | **GET /api/v1/facilities/{facilityId}/courts/{courtId}** |
|---|---|
| **Chức năng** | Chi tiết 1 sân con |
| **Mục đích** | Chi tiết 1 sân con: thông tin cơ sở, số ca trống 7 ngày tới, khoảng giá các ca sắp tới. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |
| courtId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CourtDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| facilityId | Guid (uuid) | |
| categoryId | Guid (uuid) | |
| categoryName | string | |
| name | string | |
| status | string | |
| defaultPrice | decimal | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityOpenTime | TimeSpan? | |
| facilityCloseTime | TimeSpan? | |
| availableSlotsNext7Days | int | Số ca còn trống trong 7 ngày tới |
| minUpcomingPrice | decimal? | Giá thấp / cao nhất của các ca sắp tới |
| maxUpcomingPrice | decimal? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy sân con trong cơ sở này |

## 9.3. Chủ sân thêm sân con cho cơ sở

| **Endpoint** | **POST /api/v1/facilities/{facilityId}/courts** |
|---|---|
| **Chức năng** | Chủ sân thêm sân con cho cơ sở |
| **Mục đích** | Chủ sân thêm sân con cho cơ sở. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Body (JSON) — CreateCourtRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| categoryId | Guid (uuid) | Không | |
| name | string | Không | |
| defaultPrice | decimal | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CourtResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| facilityId | Guid (uuid) | |
| categoryId | Guid (uuid) | |
| categoryName | string | |
| name | string | |
| status | string | |
| defaultPrice | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tạo sân con thành công |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền thêm sân con cho cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
| **409** | Xung đột / trùng lặp | Cơ sở đã có sân con tên "{name}" |

## 9.4. Chủ sân cập nhật sân con (tên, môn, giá mặc định, trạng thái)

| **Endpoint** | **PUT /api/v1/facilities/{facilityId}/courts/{courtId}** |
|---|---|
| **Chức năng** | Chủ sân cập nhật sân con (tên, môn, giá mặc định, trạng thái) |
| **Mục đích** | Chủ sân cập nhật sân con (tên, môn, giá mặc định, trạng thái). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |
| courtId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateCourtRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| categoryId | Guid (uuid)? | Không | |
| name | string? | Không | |
| status | string? | Không | |
| defaultPrice | decimal? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CourtResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| facilityId | Guid (uuid) | |
| categoryId | Guid (uuid) | |
| categoryName | string | |
| name | string | |
| status | string | |
| defaultPrice | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Cập nhật sân con thành công |
| **200** | Thành công | . Lưu ý: còn {upcoming} đơn đặt sắp tới vẫn giữ nguyên, hãy hủy và hoàn tiền nếu sân không phục vụ được |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền chỉnh sửa sân con này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy sân con trong cơ sở này |
| **409** | Xung đột / trùng lặp | Cơ sở đã có sân con tên "{name}" |

## 9.5. Chủ sân xóa sân con (không xóa được khi còn đơn sắp tới)

| **Endpoint** | **DELETE /api/v1/facilities/{facilityId}/courts/{courtId}** |
|---|---|
| **Chức năng** | Chủ sân xóa sân con (không xóa được khi còn đơn sắp tới) |
| **Mục đích** | Chủ sân xóa sân con (không xóa được khi còn đơn sắp tới). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |
| courtId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa sân con |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sân con đang có {upcoming} đơn đặt sắp tới. Vui lòng hủy và hoàn tiền các đơn này trước khi xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sân con đang được xếp lịch cho trận đấu giải sắp tới, không thể xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sân con đang được giữ khung giờ cho giải đấu sắp tới, không thể xóa |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xóa sân con này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy sân con trong cơ sở này |
