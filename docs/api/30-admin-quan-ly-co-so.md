# 30. Admin - Quản lý cơ sở

*Admin quản lý cơ sở thể thao: xem toàn bộ, duyệt / từ chối cơ sở mới, khóa / mở khóa cơ sở vi phạm, thống kê*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/facilities | Danh sách toàn bộ cơ sở |
| GET | /api/v1/admin/facilities/statistics | Thống kê cơ sở |
| GET | /api/v1/admin/facilities/{facilityId} | Chi tiết cơ sở (kể cả đã xóa) |
| PATCH | /api/v1/admin/facilities/{facilityId}/approve | Duyệt cơ sở |
| PATCH | /api/v1/admin/facilities/{facilityId}/reject | Từ chối cơ sở đang chờ duyệt (bắt buộc lý do) |
| PATCH | /api/v1/admin/facilities/{facilityId}/lock | Khóa cơ sở vi phạm (bắt buộc lý do) |
| PATCH | /api/v1/admin/facilities/{facilityId}/unlock | Mở khóa cơ sở |

## 30.1. Danh sách toàn bộ cơ sở

| **Endpoint** | **GET /api/v1/admin/facilities** |
|---|---|
| **Chức năng** | Danh sách toàn bộ cơ sở |
| **Mục đích** | Danh sách toàn bộ cơ sở. Lọc: keyword (tên / địa chỉ cơ sở, tên / SĐT / email chủ sân), ownerId, status (ACTIVE \| INACTIVE), approvalStatus (PENDING \| APPROVED \| REJECTED), isLocked, isDeleted. sortBy: newest \| oldest \| name \| rating \| bookings. Có phân trang. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | Tìm theo tên / địa chỉ cơ sở, tên / SĐT / email chủ sân |
| ownerId | Query | Guid (uuid)? | Không | |
| status | Query | string? | Không | ACTIVE \| INACTIVE (trạng thái hoạt động do chủ sân đặt) |
| approvalStatus | Query | string? | Không | PENDING \| APPROVED \| REJECTED |
| isLocked | Query | bool? | Không | |
| isDeleted | Query | bool | Không | true: chỉ cơ sở đã bị chủ sân xóa / đóng; false (mặc định): chỉ cơ sở chưa xóa |
| sortBy | Query | string? | Không | newest (mặc định) \| oldest \| name \| rating \| bookings |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminFacilityListItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| address | string? | |
| thumbnailUrl | string? | |
| ownerId | Guid (uuid) | |
| ownerName | string | |
| ownerPhone | string? | |
| status | string | |
| approvalStatus | string | |
| isLocked | bool | |
| lockedReason | string? | |
| isDeleted | bool | |
| createAt | DateTimeOffset | |
| courtCount | int | |
| averageRating | double | |
| reviewCount | int | |
| totalBookings | int | |
| openReportCount | int | Khiếu nại về cơ sở chưa xử lý xong |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có cơ sở nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | approvalStatus chỉ nhận: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: newest, oldest, name, rating, bookings |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 30.2. Thống kê cơ sở

| **Endpoint** | **GET /api/v1/admin/facilities/statistics** |
|---|---|
| **Chức năng** | Thống kê cơ sở |
| **Mục đích** | Thống kê cơ sở: số lượng theo trạng thái / kiểm duyệt / khóa, cơ sở mới trong tháng, phân bố khu vực, top doanh thu, top đánh giá, bị khiếu nại nhiều nhất. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminFacilityStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalFacilities | int | |
| publicFacilities | int | Đang hiện công khai (hoạt động, đã duyệt, không khóa) |
| inactiveFacilities | int | |
| pendingApproval | int | |
| rejected | int | |
| locked | int | |
| deleted | int | Đã bị chủ sân xóa / đóng |
| newThisMonth | int | Cơ sở mới tạo trong tháng hiện tại (giờ Việt Nam) |
| totalCourts | int | |
| totalOwners | int | |
| byArea | List\<FacilityAreaStatItem\> | Phân bố theo khu vực (phần cuối của địa chỉ, thường là tỉnh / thành phố). Cấu trúc: xem Phụ lục FacilityAreaStatItem |
| topByRevenue | List\<FacilityRankItem\> | Cấu trúc: xem Phụ lục FacilityRankItem |
| topRated | List\<FacilityRankItem\> | Cấu trúc: xem Phụ lục FacilityRankItem |
| mostReported | List\<FacilityRankItem\> | Cấu trúc: xem Phụ lục FacilityRankItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 30.3. Chi tiết cơ sở (kể cả đã xóa)

| **Endpoint** | **GET /api/v1/admin/facilities/{facilityId}** |
|---|---|
| **Chức năng** | Chi tiết cơ sở (kể cả đã xóa) |
| **Mục đích** | Chi tiết cơ sở (kể cả đã xóa): chủ sân, sân con, tiện ích, ảnh, thông tin duyệt / khóa, thống kê đơn đặt, doanh thu, khiếu nại, giải đấu. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminFacilityDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| ownerId | Guid (uuid) | |
| name | string | |
| address | string? | |
| latitude | double? | |
| longitude | double? | |
| description | string? | |
| phone | string? | |
| openTime | TimeSpan? | Giờ mở / đóng cửa (giờ Việt Nam) |
| closeTime | TimeSpan? | |
| status | string | |
| approvalStatus | string | PENDING \| APPROVED \| REJECTED (Admin duyệt) |
| rejectReason | string? | |
| isLocked | bool | Admin đã khóa cơ sở |
| lockedReason | string? | |
| createAt | DateTimeOffset | |
| images | List\<string\> | |
| imageItems | List\<FacilityImageResponse\> | Ảnh kèm Id (dùng để xóa / đặt ảnh đại diện); ảnh đại diện đứng đầu. Cấu trúc: xem Phụ lục FacilityImageResponse |
| amenities | List\<AmenityResponse\> | Cấu trúc: xem Phụ lục AmenityResponse |
| courts | List\<CourtResponse\> | Cấu trúc: xem Phụ lục CourtResponse |
| averageRating | double | |
| reviewCount | int | |
| isDeleted | bool | |
| modifiedAt | DateTimeOffset? | |
| ownerName | string | |
| ownerEmail | string? | |
| ownerPhone | string? | |
| ownerAvatarUrl | string? | |
| ownerIsActive | bool | |
| reviewedAt | DateTimeOffset? | |
| reviewedById | Guid (uuid)? | |
| reviewedByName | string? | |
| lockedAt | DateTimeOffset? | |
| lockedById | Guid (uuid)? | |
| lockedByName | string? | |
| stats | AdminFacilityStatsDto | Cấu trúc: xem Phụ lục AdminFacilityStatsDto |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 30.4. Duyệt cơ sở

| **Endpoint** | **PATCH /api/v1/admin/facilities/{facilityId}/approve** |
|---|---|
| **Chức năng** | Duyệt cơ sở |
| **Mục đích** | Duyệt cơ sở: cơ sở hiện công khai và nhận đặt sân; chủ sân nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã duyệt cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đã được duyệt trước đó |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 30.5. Từ chối cơ sở đang chờ duyệt (bắt buộc lý do)

| **Endpoint** | **PATCH /api/v1/admin/facilities/{facilityId}/reject** |
|---|---|
| **Chức năng** | Từ chối cơ sở đang chờ duyệt (bắt buộc lý do) |
| **Mục đích** | Từ chối cơ sở đang chờ duyệt (bắt buộc lý do). Chủ sân nhận thông báo; khi chủ sân sửa lại thông tin, cơ sở tự động về trạng thái chờ duyệt. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Body (JSON) — RejectFacilityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Có | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã từ chối cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do từ chối |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đã được duyệt, nếu vi phạm hãy dùng chức năng khóa cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đã bị từ chối trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 30.6. Khóa cơ sở vi phạm (bắt buộc lý do)

| **Endpoint** | **PATCH /api/v1/admin/facilities/{facilityId}/lock** |
|---|---|
| **Chức năng** | Khóa cơ sở vi phạm (bắt buộc lý do) |
| **Mục đích** | Khóa cơ sở vi phạm (bắt buộc lý do): ẩn khỏi tìm kiếm, chặn đặt mới, chủ sân không tự mở lại được. cancelUpcomingBookings = true: hủy và hoàn tiền 100% mọi đơn sắp tới. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Body (JSON) — LockFacilityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Có | tối đa 500 ký tự |
| cancelUpcomingBookings | bool | Không | true: hủy và hoàn tiền 100% mọi đơn đặt sắp tới của cơ sở |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã khóa cơ sở |
| **200** | Thành công | , hủy và hoàn tiền {cancelled} đơn sắp tới {…} |
| **200** | Thành công | ({failed} đơn hủy lỗi, vui lòng xử lý thủ công) |
| **200** | Thành công | . Còn {Count} đơn sắp tới vẫn giữ nguyên |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do khóa cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đang bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 30.7. Mở khóa cơ sở

| **Endpoint** | **PATCH /api/v1/admin/facilities/{facilityId}/unlock** |
|---|---|
| **Chức năng** | Mở khóa cơ sở |
| **Mục đích** | Mở khóa cơ sở; chủ sân nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã mở khóa cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở không bị khóa |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
