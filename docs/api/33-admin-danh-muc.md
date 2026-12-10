# 33. Admin - Danh mục

*Admin quản lý danh mục dùng chung: môn thể thao và tiện ích. Xóa là xóa mềm, có thể khôi phục*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/master-data/sports | Danh sách môn thể thao kèm số sân con / giải đấu đang dùng (includeDeleted = true để xem cả môn đã xóa) |
| POST | /api/v1/admin/master-data/sports | Thêm môn thể thao (tên không trùng) |
| PUT | /api/v1/admin/master-data/sports/{id} | Cập nhật tên / thông tin một môn thể thao |
| DELETE | /api/v1/admin/master-data/sports/{id} | Xóa môn thể thao |
| PATCH | /api/v1/admin/master-data/sports/{id}/restore | Khôi phục môn thể thao đã xóa |
| GET | /api/v1/admin/master-data/amenities | Danh sách tiện ích kèm số cơ sở đang gắn (includeDeleted = true để xem cả tiện ích đã xóa) |
| POST | /api/v1/admin/master-data/amenities | Thêm tiện ích mới (wifi, gửi xe, ...) dùng cho cơ sở |
| PUT | /api/v1/admin/master-data/amenities/{id} | Cập nhật một tiện ích |
| DELETE | /api/v1/admin/master-data/amenities/{id} | Xóa tiện ích và gỡ khỏi các cơ sở đang gắn |
| PATCH | /api/v1/admin/master-data/amenities/{id}/restore | Khôi phục tiện ích đã xóa |

## 33.1. Danh sách môn thể thao kèm số sân con / giải đấu đang dùng (includeDeleted = true để xem cả môn đã xóa)

| **Endpoint** | **GET /api/v1/admin/master-data/sports** |
|---|---|
| **Chức năng** | Danh sách môn thể thao kèm số sân con / giải đấu đang dùng (includeDeleted = true để xem cả môn đã xóa) |
| **Mục đích** | Danh sách môn thể thao kèm số sân con / giải đấu đang dùng (includeDeleted = true để xem cả môn đã xóa). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| includeDeleted | Query | bool | Không | Mặc định: false |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AdminSportCategoryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| rulesDescription | string? | |
| isDeleted | bool | |
| courtCount | int | Số sân con đang dùng môn này |
| tournamentCount | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có môn thể thao nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 33.2. Thêm môn thể thao (tên không trùng)

| **Endpoint** | **POST /api/v1/admin/master-data/sports** |
|---|---|
| **Chức năng** | Thêm môn thể thao (tên không trùng) |
| **Mục đích** | Thêm môn thể thao (tên không trùng). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SportCategoryRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Có | tối đa 100 ký tự |
| rulesDescription | string? | Không | tối đa 5000 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminSportCategoryResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| rulesDescription | string? | |
| isDeleted | bool | |
| courtCount | int | Số sân con đang dùng môn này |
| tournamentCount | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã thêm môn thể thao |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên môn thể thao |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **409** | Xung đột / trùng lặp | Môn "{name}" đã tồn tại |

## 33.3. Cập nhật tên / thông tin một môn thể thao

| **Endpoint** | **PUT /api/v1/admin/master-data/sports/{id}** |
|---|---|
| **Chức năng** | Cập nhật tên / thông tin một môn thể thao |
| **Mục đích** | Cập nhật tên / thông tin một môn thể thao. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — SportCategoryRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Có | tối đa 100 ký tự |
| rulesDescription | string? | Không | tối đa 5000 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminSportCategoryResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| rulesDescription | string? | |
| isDeleted | bool | |
| courtCount | int | Số sân con đang dùng môn này |
| tournamentCount | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật môn thể thao |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên môn thể thao |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy môn thể thao |
| **409** | Xung đột / trùng lặp | Môn "{name}" đã tồn tại |

## 33.4. Xóa môn thể thao

| **Endpoint** | **DELETE /api/v1/admin/master-data/sports/{id}** |
|---|---|
| **Chức năng** | Xóa môn thể thao |
| **Mục đích** | Xóa môn thể thao; bị chặn nếu còn sân con hoặc giải đấu chưa kết thúc đang dùng. Dành cho Admin. |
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
| **200** | Thành công | Đã xóa môn thể thao |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đang có {courts} sân con dùng môn này, không thể xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đang có {tournaments} giải đấu chưa kết thúc dùng môn này, không thể xóa |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy môn thể thao |

## 33.5. Khôi phục môn thể thao đã xóa

| **Endpoint** | **PATCH /api/v1/admin/master-data/sports/{id}/restore** |
|---|---|
| **Chức năng** | Khôi phục môn thể thao đã xóa |
| **Mục đích** | Khôi phục môn thể thao đã xóa. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminSportCategoryResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| rulesDescription | string? | |
| isDeleted | bool | |
| courtCount | int | Số sân con đang dùng môn này |
| tournamentCount | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã khôi phục môn thể thao |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy môn thể thao đã xóa |
| **409** | Xung đột / trùng lặp | Đã có môn khác tên "{Name}", hãy đổi tên môn đó trước |

## 33.6. Danh sách tiện ích kèm số cơ sở đang gắn (includeDeleted = true để xem cả tiện ích đã xóa)

| **Endpoint** | **GET /api/v1/admin/master-data/amenities** |
|---|---|
| **Chức năng** | Danh sách tiện ích kèm số cơ sở đang gắn (includeDeleted = true để xem cả tiện ích đã xóa) |
| **Mục đích** | Danh sách tiện ích kèm số cơ sở đang gắn (includeDeleted = true để xem cả tiện ích đã xóa). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| includeDeleted | Query | bool | Không | Mặc định: false |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AdminAmenityResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |
| isDeleted | bool | |
| facilityCount | int | Số cơ sở đang gắn tiện ích này |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có tiện ích nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 33.7. Thêm tiện ích mới (wifi, gửi xe, ...) dùng cho cơ sở

| **Endpoint** | **POST /api/v1/admin/master-data/amenities** |
|---|---|
| **Chức năng** | Thêm tiện ích mới (wifi, gửi xe, ...) dùng cho cơ sở |
| **Mục đích** | Thêm tiện ích mới (wifi, gửi xe, ...) dùng cho cơ sở. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — AmenityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Có | tối đa 100 ký tự |
| iconCode | string? | Không | Mã icon để FE hiển thị (vd: wifi, parking, shower); tối đa 50 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminAmenityResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |
| isDeleted | bool | |
| facilityCount | int | Số cơ sở đang gắn tiện ích này |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã thêm tiện ích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên tiện ích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **409** | Xung đột / trùng lặp | Tiện ích "{name}" đã tồn tại |

## 33.8. Cập nhật một tiện ích

| **Endpoint** | **PUT /api/v1/admin/master-data/amenities/{id}** |
|---|---|
| **Chức năng** | Cập nhật một tiện ích |
| **Mục đích** | Cập nhật một tiện ích. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — AmenityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Có | tối đa 100 ký tự |
| iconCode | string? | Không | Mã icon để FE hiển thị (vd: wifi, parking, shower); tối đa 50 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminAmenityResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |
| isDeleted | bool | |
| facilityCount | int | Số cơ sở đang gắn tiện ích này |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật tiện ích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên tiện ích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tiện ích |
| **409** | Xung đột / trùng lặp | Tiện ích "{name}" đã tồn tại |

## 33.9. Xóa tiện ích và gỡ khỏi các cơ sở đang gắn

| **Endpoint** | **DELETE /api/v1/admin/master-data/amenities/{id}** |
|---|---|
| **Chức năng** | Xóa tiện ích và gỡ khỏi các cơ sở đang gắn |
| **Mục đích** | Xóa tiện ích và gỡ khỏi các cơ sở đang gắn. Dành cho Admin. |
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
| **200** | Thành công | Đã xóa tiện ích và gỡ khỏi {removed} cơ sở |
| **200** | Thành công | Đã xóa tiện ích |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tiện ích |

## 33.10. Khôi phục tiện ích đã xóa

| **Endpoint** | **PATCH /api/v1/admin/master-data/amenities/{id}/restore** |
|---|---|
| **Chức năng** | Khôi phục tiện ích đã xóa |
| **Mục đích** | Khôi phục tiện ích đã xóa. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminAmenityResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |
| isDeleted | bool | |
| facilityCount | int | Số cơ sở đang gắn tiện ích này |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã khôi phục tiện ích |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tiện ích đã xóa |
| **409** | Xung đột / trùng lặp | Đã có tiện ích khác tên "{Name}", hãy đổi tên tiện ích đó trước |
