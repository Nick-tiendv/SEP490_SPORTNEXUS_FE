# 8. Cơ sở thể thao

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/facilities | Tìm cơ sở theo vị trí (lat, lng, bán kính), môn, tiện ích, trạng thái |
| GET | /api/v1/facilities/search | Tìm kiếm / lọc sân |
| GET | /api/v1/facilities/{facilityId}/reviews | Xem danh sách đánh giá của sân (kèm điểm trung bình và phân bố số sao) |
| GET | /api/v1/facilities/my-facilities | Chủ sân xem danh sách cơ sở của mình |
| GET | /api/v1/facilities/{id} | Chi tiết cơ sở |
| GET | /api/v1/facilities/{facilityId}/bookings | Chủ sân xem đơn đặt sân của một cơ sở theo ngày / trạng thái |
| POST | /api/v1/facilities | Chủ sân tạo cơ sở mới (cần eKYC đã duyệt) |
| PUT | /api/v1/facilities/{id} | Chủ sân cập nhật thông tin cơ sở |
| DELETE | /api/v1/facilities/{id} | Chủ sân đóng (xóa mềm) cơ sở |
| POST | /api/v1/facilities/{id}/images | Tải ảnh cơ sở lên (multipart/form-data, field "files", nhiều ảnh |
| DELETE | /api/v1/facilities/{id}/images/{imageId} | Xóa 1 ảnh của cơ sở (xóa ảnh đại diện thì ảnh kế tiếp được chọn làm ảnh đại diện) |
| PATCH | /api/v1/facilities/{id}/images/{imageId}/thumbnail | Đặt ảnh đại diện cho cơ sở |
| PUT | /api/v1/facilities/{id}/amenities | Cập nhật danh sách tiện ích của cơ sở (thay thế toàn bộ) |
| GET | /api/v1/facilities/{id}/slots | Lịch trong ngày của toàn bộ sân con thuộc cơ sở (ngày theo giờ Việt Nam, mặc định hôm nay), kèm thông tin đơn / khách… |
| GET | /api/v1/facilities/{id}/slots/range | Lịch nhiều ngày (dạng tuần) của cơ sở |
| GET | /api/v1/facilities/{id}/availability | Lịch trống của mọi sân con trong cơ sở theo ngày (giờ Việt Nam, mặc định hôm nay) để người chơi chọn sân |
| POST | /api/v1/facilities/{id}/slots/generate | Sinh ca cho nhiều sân con cùng lúc (courtIds bỏ trống = mọi sân con đang dùng) |
| PUT | /api/v1/facilities/{id}/slots/bulk | Thao tác hàng loạt trên ca chưa bắt đầu |
| POST | /api/v1/facilities/{id}/slots/bulk-delete | Xóa hàng loạt các ca chưa bắt đầu và chưa có người đặt (vd sinh nhầm) |

## 8.1. Tìm cơ sở theo vị trí (lat, lng, bán kính), môn, tiện ích, trạng thái

| **Endpoint** | **GET /api/v1/facilities** |
|---|---|
| **Chức năng** | Tìm cơ sở theo vị trí (lat, lng, bán kính), môn, tiện ích, trạng thái |
| **Mục đích** | Tìm cơ sở theo vị trí (lat, lng, bán kính), môn, tiện ích, trạng thái. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| lat | Query | double? | Không | |
| lng | Query | double? | Không | |
| radius | Query | double? | Không | |
| categoryId | Query | Guid (uuid)? | Không | |
| amenityId | Query | Guid (uuid)? | Không | |
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |

## 8.2. Tìm kiếm / lọc sân

| **Endpoint** | **GET /api/v1/facilities/search** |
|---|---|
| **Chức năng** | Tìm kiếm / lọc sân |
| **Mục đích** | Tìm kiếm / lọc sân: từ khóa (tên, khu vực), môn, tiện ích, khoảng giá, điểm đánh giá, "gần tôi" (lat/lng + radiusKm). sortBy: distance \| price_asc \| price_desc \| rating \| newest. Có phân trang. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | Từ khóa tìm theo tên hoặc địa chỉ (khu vực: quận, phường, thành phố...) |
| lat | Query | double? | Không | Vĩ độ vị trí người dùng (dùng cho "gần tôi" và sắp xếp theo khoảng cách) |
| lng | Query | double? | Không | |
| radiusKm | Query | double? | Không | Bán kính tìm kiếm (km). Chỉ áp dụng khi có Lat/Lng |
| categoryId | Query | Guid (uuid)? | Không | Môn thể thao (SportCategory) |
| amenityIds | Query | List\<Guid (uuid)\>? | Không | Tiện ích bắt buộc phải có (có thể truyền nhiều: amenityIds=..&amp;amenityIds=..) |
| minPrice | Query | decimal? | Không | Lọc theo giá sân (DefaultPrice của sân con đang hoạt động) |
| maxPrice | Query | decimal? | Không | |
| minRating | Query | double? | Không | Điểm đánh giá trung bình tối thiểu (1-5) |
| sortBy | Query | string? | Không | distance \| price_asc \| price_desc \| rating \| newest (mặc định: distance nếu có lat/lng, ngược lại newest) |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ FacilitySearchItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| address | string? | |
| latitude | double? | |
| longitude | double? | |
| status | string | |
| thumbnailUrl | string? | |
| isPromoted | bool | Cơ sở đang được đẩy tin (hiển thị nhãn "Nổi bật") |
| openTime | TimeSpan? | |
| closeTime | TimeSpan? | |
| distanceKm | double? | Khoảng cách tới vị trí người dùng (km), chỉ có khi truyền lat/lng |
| minPrice | decimal? | |
| maxPrice | decimal? | |
| averageRating | double | |
| reviewCount | int | |
| courtCount | int | |
| sports | List\<SportCategoryResponse\> | Cấu trúc: xem Phụ lục SportCategoryResponse |
| amenities | List\<AmenityResponse\> | Cấu trúc: xem Phụ lục AmenityResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không tìm thấy sân phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả lat và lng |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | lat phải nằm trong khoảng -90 đến 90 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | lng phải nằm trong khoảng -180 đến 180 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lọc theo bán kính cần truyền vị trí lat/lng |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bán kính phải lớn hơn 0 và không quá 100 km |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá không được âm |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | minPrice không được lớn hơn maxPrice |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | minRating phải từ 1 đến 5 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: distance, price_asc, price_desc, rating, newest |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sắp xếp theo khoảng cách cần truyền vị trí lat/lng |

## 8.3. Xem danh sách đánh giá của sân (kèm điểm trung bình và phân bố số sao)

| **Endpoint** | **GET /api/v1/facilities/{facilityId}/reviews** |
|---|---|
| **Chức năng** | Xem danh sách đánh giá của sân (kèm điểm trung bình và phân bố số sao) |
| **Mục đích** | Xem danh sách đánh giá của sân (kèm điểm trung bình và phân bố số sao). Lọc theo số sao bằng ?rating=1..5. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |
| rating | Query | int? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 10 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityReviewPageResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| averageRating | double | |
| totalReviews | int | |
| ratingDistribution | Dictionary\<int, int\> | Số lượng đánh giá theo từng mức sao: key 1..5 |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Sân này chưa có đánh giá nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao lọc phải từ 1 đến 5 |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.4. Chủ sân xem danh sách cơ sở của mình

| **Endpoint** | **GET /api/v1/facilities/my-facilities** |
|---|---|
| **Chức năng** | Chủ sân xem danh sách cơ sở của mình |
| **Mục đích** | Chủ sân xem danh sách cơ sở của mình. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa có cơ sở nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 8.5. Chi tiết cơ sở

| **Endpoint** | **GET /api/v1/facilities/{id}** |
|---|---|
| **Chức năng** | Chi tiết cơ sở |
| **Mục đích** | Chi tiết cơ sở: thông tin, ảnh, tiện ích, sân con, đánh giá. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityResponse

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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.6. Chủ sân xem đơn đặt sân của một cơ sở theo ngày / trạng thái

| **Endpoint** | **GET /api/v1/facilities/{facilityId}/bookings** |
|---|---|
| **Chức năng** | Chủ sân xem đơn đặt sân của một cơ sở theo ngày / trạng thái |
| **Mục đích** | Chủ sân xem đơn đặt sân của một cơ sở theo ngày / trạng thái. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |
| date | Query | DateTime? | Không | |
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityBookingResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportName | string? | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| status | string | |
| isWalkIn | bool | |
| customerNote | string? | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostPhone | string? | |
| participantCount | int | |
| participants | List\<FacilityBookingParticipantDto\> | Cấu trúc: xem Phụ lục FacilityBookingParticipantDto |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có lượt đặt sân nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái đơn chỉ nhận: {danh sách giá trị hợp lệ} |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.7. Chủ sân tạo cơ sở mới (cần eKYC đã duyệt)

| **Endpoint** | **POST /api/v1/facilities** |
|---|---|
| **Chức năng** | Chủ sân tạo cơ sở mới (cần eKYC đã duyệt) |
| **Mục đích** | Chủ sân tạo cơ sở mới (cần eKYC đã duyệt); cơ sở ở trạng thái chờ Admin duyệt. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateFacilityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Không | |
| address | string? | Không | |
| latitude | double? | Không | |
| longitude | double? | Không | |
| description | string? | Không | Giới thiệu cơ sở (tối đa 2000 ký tự) |
| phone | string? | Không | SĐT liên hệ của cơ sở |
| openTime | TimeSpan? | Không | Giờ mở cửa (giờ Việt Nam), vd "06:00:00". Truyền cùng CloseTime |
| closeTime | TimeSpan? | Không | Giờ đóng cửa (giờ Việt Nam), vd "22:00:00"; "1.00:00:00" = 24:00 |
| amenityIds | List\<Guid (uuid)\> | Không | |
| imageUrls | List\<string\> | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityResponse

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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu cơ sở không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên cơ sở phải từ 2 đến 200 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Hồ sơ xác minh của bạn đang chờ duyệt, chưa thể tạo cơ sở |
| **403** | Không có quyền | Vui lòng gửi hồ sơ xác minh danh tính (eKYC) và chờ Quản trị viên duyệt trước khi tạo cơ sở |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
| **409** | Xung đột / trùng lặp | Bạn đã có cơ sở tên "{name}" |
| **500** | Lỗi hệ thống | Không thể tạo cơ sở, vui lòng thử lại sau |

## 8.8. Chủ sân cập nhật thông tin cơ sở

| **Endpoint** | **PUT /api/v1/facilities/{id}** |
|---|---|
| **Chức năng** | Chủ sân cập nhật thông tin cơ sở |
| **Mục đích** | Chủ sân cập nhật thông tin cơ sở. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateFacilityRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string? | Không | |
| address | string? | Không | |
| latitude | double? | Không | |
| longitude | double? | Không | |
| description | string? | Không | Giới thiệu cơ sở (tối đa 2000 ký tự). Chuỗi rỗng = xóa |
| phone | string? | Không | SĐT liên hệ của cơ sở. Chuỗi rỗng = xóa |
| openTime | TimeSpan? | Không | Giờ mở cửa (giờ Việt Nam), vd "06:00:00". Truyền cùng CloseTime |
| closeTime | TimeSpan? | Không | Giờ đóng cửa (giờ Việt Nam), vd "22:00:00"; "1.00:00:00" = 24:00 |
| status | string? | Không | ACTIVE \| INACTIVE |
| amenityIds | List\<Guid (uuid)\>? | Không | |
| imageUrls | List\<string\>? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityResponse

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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu cập nhật không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập tên cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên cơ sở phải từ 2 đến 200 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập địa chỉ cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Địa chỉ không được vượt quá 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả latitude và longitude |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | latitude phải nằm trong khoảng -90 đến 90 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | longitude phải nằm trong khoảng -180 đến 180 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả giờ mở cửa và giờ đóng cửa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giờ mở / đóng cửa phải nằm trong khoảng 00:00 - 24:00 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giờ mở cửa phải trước giờ đóng cửa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái cơ sở chỉ nhận: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi cơ sở tối đa 10 ảnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Link ảnh không hợp lệ: {url} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền chỉnh sửa cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
| **409** | Xung đột / trùng lặp | Chủ sân đã có cơ sở khác tên "{name}" |

## 8.9. Chủ sân đóng (xóa mềm) cơ sở

| **Endpoint** | **DELETE /api/v1/facilities/{id}** |
|---|---|
| **Chức năng** | Chủ sân đóng (xóa mềm) cơ sở |
| **Mục đích** | Chủ sân đóng (xóa mềm) cơ sở. Bị chặn khi còn đơn đặt sắp tới hoặc giải đấu chưa kết thúc. Sân con và các ca tương lai chưa đặt bị xóa theo; lịch sử đặt sân, đánh giá được giữ lại. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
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
| **200** | Thành công | Đã đóng cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đang có {upcoming} đơn đặt sắp tới. Vui lòng hủy và hoàn tiền các đơn này trước khi đóng cơ sở |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đang có {tournaments} giải đấu chưa kết thúc, không thể đóng |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.10. Tải ảnh cơ sở lên (multipart/form-data, field "files", nhiều ảnh

| **Endpoint** | **POST /api/v1/facilities/{id}/images** |
|---|---|
| **Chức năng** | Tải ảnh cơ sở lên (multipart/form-data, field "files", nhiều ảnh |
| **Mục đích** | Tải ảnh cơ sở lên (multipart/form-data, field "files", nhiều ảnh; JPG/PNG/WEBP, mỗi ảnh tối đa 5MB, tối đa 10 ảnh / cơ sở). Cơ sở chưa có ảnh đại diện thì ảnh đầu tiên được chọn làm ảnh đại diện. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | multipart/form-data |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| files | Form | List\<IFormFile\> | Có | Gửi dạng multipart/form-data |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityImageResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| url | string | |
| isThumbnail | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã tải lên {Count} ảnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 ảnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ảnh "{FileName}" bị rỗng |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ảnh "{FileName}" vượt quá 5MB |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi cơ sở tối đa 10 ảnh (hiện có {current} ảnh) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
| **500** | Lỗi hệ thống | Tải ảnh lên thất bại, vui lòng thử lại sau |

## 8.11. Xóa 1 ảnh của cơ sở (xóa ảnh đại diện thì ảnh kế tiếp được chọn làm ảnh đại diện)

| **Endpoint** | **DELETE /api/v1/facilities/{id}/images/{imageId}** |
|---|---|
| **Chức năng** | Xóa 1 ảnh của cơ sở (xóa ảnh đại diện thì ảnh kế tiếp được chọn làm ảnh đại diện) |
| **Mục đích** | Xóa 1 ảnh của cơ sở (xóa ảnh đại diện thì ảnh kế tiếp được chọn làm ảnh đại diện). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| imageId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityImageResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| url | string | |
| isThumbnail | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa ảnh |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy ảnh của cơ sở |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.12. Đặt ảnh đại diện cho cơ sở

| **Endpoint** | **PATCH /api/v1/facilities/{id}/images/{imageId}/thumbnail** |
|---|---|
| **Chức năng** | Đặt ảnh đại diện cho cơ sở |
| **Mục đích** | Đặt ảnh đại diện cho cơ sở. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| imageId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityImageResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| url | string | |
| isThumbnail | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã đặt ảnh đại diện |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy ảnh của cơ sở |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.13. Cập nhật danh sách tiện ích của cơ sở (thay thế toàn bộ)

| **Endpoint** | **PUT /api/v1/facilities/{id}/amenities** |
|---|---|
| **Chức năng** | Cập nhật danh sách tiện ích của cơ sở (thay thế toàn bộ) |
| **Mục đích** | Cập nhật danh sách tiện ích của cơ sở (thay thế toàn bộ). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateFacilityAmenitiesRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| amenityIds | List\<Guid (uuid)\> | Không | Danh sách tiện ích mới của cơ sở (thay thế toàn bộ); mảng rỗng = bỏ hết |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AmenityResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| iconCode | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật tiện ích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.14. Lịch trong ngày của toàn bộ sân con thuộc cơ sở (ngày theo giờ Việt Nam, mặc định hôm nay), kèm thông tin đơn / khách…

| **Endpoint** | **GET /api/v1/facilities/{id}/slots** |
|---|---|
| **Chức năng** | Lịch trong ngày của toàn bộ sân con thuộc cơ sở (ngày theo giờ Việt Nam, mặc định hôm nay), kèm thông tin đơn / khách… |
| **Mục đích** | Lịch trong ngày của toàn bộ sân con thuộc cơ sở (ngày theo giờ Việt Nam, mặc định hôm nay), kèm thông tin đơn / khách của từng ca đã đặt. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| date | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityCalendarResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| date | DateTime | |
| totalSlots | int | |
| bookedSlots | int | |
| availableSlots | int | |
| lockedSlots | int | |
| reservedSlots | int | Ca đang giữ cho trận đấu giải |
| courts | List\<CalendarCourtDto\> | Cấu trúc: xem Phụ lục CalendarCourtDto |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được sau ngày kết thúc |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ xem được tối đa 31 ngày mỗi lần |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem lịch của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.15. Lịch nhiều ngày (dạng tuần) của cơ sở

| **Endpoint** | **GET /api/v1/facilities/{id}/slots/range** |
|---|---|
| **Chức năng** | Lịch nhiều ngày (dạng tuần) của cơ sở |
| **Mục đích** | Lịch nhiều ngày (dạng tuần) của cơ sở: from / to theo giờ Việt Nam, mặc định 7 ngày từ hôm nay, tối đa 31 ngày. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| from | Query | DateTime? | Không | |
| to | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityCalendarRangeResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| from | DateTime | |
| to | DateTime | |
| totalSlots | int | |
| bookedSlots | int | |
| availableSlots | int | |
| lockedSlots | int | |
| reservedSlots | int | |
| days | List\<FacilityCalendarResponse\> | Cấu trúc: xem Phụ lục FacilityCalendarResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được sau ngày kết thúc |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ xem được tối đa 31 ngày mỗi lần |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem lịch của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.16. Lịch trống của mọi sân con trong cơ sở theo ngày (giờ Việt Nam, mặc định hôm nay) để người chơi chọn sân

| **Endpoint** | **GET /api/v1/facilities/{id}/availability** |
|---|---|
| **Chức năng** | Lịch trống của mọi sân con trong cơ sở theo ngày (giờ Việt Nam, mặc định hôm nay) để người chơi chọn sân |
| **Mục đích** | Lịch trống của mọi sân con trong cơ sở theo ngày (giờ Việt Nam, mặc định hôm nay) để người chơi chọn sân. Lọc môn bằng categoryId. Mỗi ca có isBookable = đặt được ngay. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| date | Query | DateTime? | Không | |
| categoryId | Query | Guid (uuid)? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityAvailabilityResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| date | DateTime | |
| openTime | TimeSpan? | |
| closeTime | TimeSpan? | |
| availableSlots | int | Tổng số ca đặt được trong ngày |
| courts | List\<AvailabilityCourtDto\> | Cấu trúc: xem Phụ lục AvailabilityCourtDto |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không còn ca trống trong ngày này |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không xem được lịch trống của ngày đã qua |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.17. Sinh ca cho nhiều sân con cùng lúc (courtIds bỏ trống = mọi sân con đang dùng)

| **Endpoint** | **POST /api/v1/facilities/{id}/slots/generate** |
|---|---|
| **Chức năng** | Sinh ca cho nhiều sân con cùng lúc (courtIds bỏ trống = mọi sân con đang dùng) |
| **Mục đích** | Sinh ca cho nhiều sân con cùng lúc (courtIds bỏ trống = mọi sân con đang dùng). Tham số giống sinh ca 1 sân; Price bỏ trống = giá mặc định của từng sân con. Trả kết quả theo từng sân con. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — GenerateFacilitySlotsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| dateFrom | DateTime | Không | |
| dateTo | DateTime | Không | |
| openTime | TimeSpan? | Không | Giờ mở cửa (giờ Việt Nam), vd "06:00:00". Bỏ trống = giờ mở cửa của cơ sở |
| closeTime | TimeSpan? | Không | Giờ đóng cửa (giờ Việt Nam), vd "22:00:00". Bỏ trống = giờ đóng cửa của cơ sở |
| durationMinutes | int | Không | |
| price | decimal? | Không | Giá mỗi ca. Bỏ trống thì lấy giá mặc định của sân con |
| priceRules | List\<SlotPriceRule\>? | Không | Giá theo khung giờ / thứ (vd giờ vàng 17h-21h, cuối tuần). Ca khớp quy tắc đầu tiên dùng giá của quy tắc đó. Cấu trúc: xem Phụ lục SlotPriceRule |
| courtIds | List\<Guid (uuid)\>? | Không | Các sân con cần sinh ca; bỏ trống = mọi sân con đang dùng (không tính sân ngưng sử dụng) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ FacilityGenerateResultItem \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| courtId | Guid (uuid) | |
| courtName | string | |
| success | bool | |
| message | string | |
| createdSlots | int | |
| updatedSlots | int | |
| skippedSlots | int | |
| pastSlots | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu sinh ca không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Có sân con không thuộc cơ sở này hoặc đã bị xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở chưa có sân con nào để sinh ca |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sinh ca thành công: tạo mới {createdCount}, cập nhật giá {updatedCount}, bỏ qua {skippedCount} ca trùng/đã đặt |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn khoảng ngày (DateFrom, DateTo) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | DateFrom không được lớn hơn DateTo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể sinh ca cho ngày đã qua |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khoảng ngày đã qua, không còn ca nào để thao tác |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ được thao tác tối đa 366 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền sinh ca cho cơ sở này |
| **403** | Không có quyền | Bạn không có quyền sinh ca cho sân con này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
| **404** | Không tìm thấy | Không tìm thấy sân con |
| **409** | Xung đột / trùng lặp | Đang có thao tác sinh ca khác cho sân này, vui lòng thử lại |

## 8.18. Thao tác hàng loạt trên ca chưa bắt đầu

| **Endpoint** | **PUT /api/v1/facilities/{id}/slots/bulk** |
|---|---|
| **Chức năng** | Thao tác hàng loạt trên ca chưa bắt đầu |
| **Mục đích** | Thao tác hàng loạt trên ca chưa bắt đầu: action = LOCK (khóa ca trống, vd nghỉ lễ / bảo trì), UNLOCK (mở lại ca đã khóa), SET_PRICE (đổi giá ca chưa đặt, vd giờ vàng / cuối tuần). Lọc theo courtIds (bỏ trống = mọi sân con), khoảng ngày, khung giờ, thứ. Ca đã có khách đặt luôn được giữ nguyên. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — BulkUpdateSlotsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtIds | List\<Guid (uuid)\>? | Không | Các sân con cần áp dụng; bỏ trống = mọi sân con của cơ sở |
| dateFrom | DateTime | Không | |
| dateTo | DateTime | Không | |
| startTime | TimeSpan? | Không | Chỉ lấy ca bắt đầu trong \[StartTime, EndTime); bỏ trống = cả ngày |
| endTime | TimeSpan? | Không | |
| daysOfWeek | List\<DayOfWeek\>? | Không | 0 = Chủ nhật ... 6 = Thứ 7; bỏ trống = mọi ngày |
| action | string | Không | LOCK: khóa ca trống (nghỉ lễ, bảo trì). UNLOCK: mở lại ca đã khóa. SET_PRICE: đổi giá các ca chưa có người đặt |
| price | decimal? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BulkSlotResultResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| matchedSlots | int | Số ca khớp điều kiện lọc (chưa bắt đầu) |
| affectedSlots | int | |
| skippedSlots | int | Ca bị bỏ qua vì đã có người đặt hoặc không đúng trạng thái |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ca nào khớp điều kiện |
| **200** | Thành công | {verb} {affected}/{Count} ca |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | action chỉ nhận: LOCK, UNLOCK, SET_PRICE |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập giá mới lớn hơn 0 và không vượt quá 100.000.000đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn khoảng ngày (DateFrom, DateTo) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | DateFrom không được lớn hơn DateTo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể sinh ca cho ngày đã qua |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khoảng ngày đã qua, không còn ca nào để thao tác |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ được thao tác tối đa 366 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả StartTime và EndTime |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khung giờ không hợp lệ (StartTime phải trước EndTime, trong khoảng 00:00 - 24:00) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thứ chỉ nhận 0 (Chủ nhật) đến 6 (Thứ 7) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Có sân con không thuộc cơ sở này hoặc đã bị xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý ca của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 8.19. Xóa hàng loạt các ca chưa bắt đầu và chưa có người đặt (vd sinh nhầm)

| **Endpoint** | **POST /api/v1/facilities/{id}/slots/bulk-delete** |
|---|---|
| **Chức năng** | Xóa hàng loạt các ca chưa bắt đầu và chưa có người đặt (vd sinh nhầm) |
| **Mục đích** | Xóa hàng loạt các ca chưa bắt đầu và chưa có người đặt (vd sinh nhầm). Bộ lọc giống bulk. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — BulkSlotFilterRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtIds | List\<Guid (uuid)\>? | Không | Các sân con cần áp dụng; bỏ trống = mọi sân con của cơ sở |
| dateFrom | DateTime | Không | |
| dateTo | DateTime | Không | |
| startTime | TimeSpan? | Không | Chỉ lấy ca bắt đầu trong \[StartTime, EndTime); bỏ trống = cả ngày |
| endTime | TimeSpan? | Không | |
| daysOfWeek | List\<DayOfWeek\>? | Không | 0 = Chủ nhật ... 6 = Thứ 7; bỏ trống = mọi ngày |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BulkSlotResultResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| matchedSlots | int | Số ca khớp điều kiện lọc (chưa bắt đầu) |
| affectedSlots | int | |
| skippedSlots | int | Ca bị bỏ qua vì đã có người đặt hoặc không đúng trạng thái |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ca nào khớp điều kiện |
| **200** | Thành công | Đã xóa {affected}/{Count} ca (ca đã có người đặt được giữ lại) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn khoảng ngày (DateFrom, DateTo) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | DateFrom không được lớn hơn DateTo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể sinh ca cho ngày đã qua |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khoảng ngày đã qua, không còn ca nào để thao tác |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ được thao tác tối đa 366 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả StartTime và EndTime |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khung giờ không hợp lệ (StartTime phải trước EndTime, trong khoảng 00:00 - 24:00) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thứ chỉ nhận 0 (Chủ nhật) đến 6 (Thứ 7) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Có sân con không thuộc cơ sở này hoặc đã bị xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý ca của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
