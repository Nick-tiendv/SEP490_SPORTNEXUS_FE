# 16. Ghép kèo (LFG)

*LFG - Ghép kèo: chủ kèo đặt sân và tìm thêm người chơi; người chơi trả phần tiền của mình qua ví*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/lfgs | Danh sách kèo đang mở (còn suất, chưa tới giờ) |
| GET | /api/v1/lfgs/my-cards | Kèo tôi tạo |
| GET | /api/v1/lfgs/joined | Kèo tôi đã tham gia / xin tham gia |
| GET | /api/v1/lfgs/{cardId} | Chi tiết kèo |
| POST | /api/v1/lfgs | Tạo kèo |
| PUT | /api/v1/lfgs/{cardId} | Sửa kèo |
| POST | /api/v1/lfgs/{cardId}/cancel | Chủ kèo hủy kèo |
| POST | /api/v1/lfgs/{cardId}/participants/{userId}/approve | Duyệt người chơi đang chờ (kèo bật duyệt) |
| POST | /api/v1/lfgs/{cardId}/participants/{userId}/reject | Từ chối người chơi đang chờ duyệt |
| DELETE | /api/v1/lfgs/{cardId}/participants/{userId} | Chủ kèo loại người chơi đã vào kèo (hoàn 100% tiền, mở lại 1 suất) |
| POST | /api/v1/lfgs/{cardId}/claim | Nhận 1 suất trong kèo |
| POST | /api/v1/lfgs/{cardId}/leave | Rời kèo (hoàn 100% tiền) hoặc rút yêu cầu đang chờ duyệt |
| GET | /api/v1/lfgs/{cardId}/qr-ticket | Vé QR check-in của người tham gia kèo (chủ kèo dùng vé của đơn đặt sân) |

## 16.1. Danh sách kèo đang mở (còn suất, chưa tới giờ)

| **Endpoint** | **GET /api/v1/lfgs** |
|---|---|
| **Chức năng** | Danh sách kèo đang mở (còn suất, chưa tới giờ) |
| **Mục đích** | Danh sách kèo đang mở (còn suất, chưa tới giờ). Lọc: categoryId, keyword (tên sân / khu vực / mô tả), lat + lng + radiusKm (gần tôi), fromTime / toTime, skillLevelTag, maxPricePerPerson. sortBy: soonest (mặc định) \| nearest \| price_asc \| newest. Có phân trang. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| categoryId | Query | Guid (uuid)? | Không | Môn thể thao |
| keyword | Query | string? | Không | Tìm theo tên sân, địa chỉ (khu vực), mô tả kèo |
| lat | Query | double? | Không | Vị trí người dùng cho lọc "gần tôi" / sắp xếp theo khoảng cách |
| lng | Query | double? | Không | |
| radiusKm | Query | double? | Không | |
| fromTime | Query | DateTimeOffset? | Không | Lọc theo giờ bắt đầu chơi |
| toTime | Query | DateTimeOffset? | Không | |
| skillLevelTag | Query | string? | Không | Trình độ (khớp một phần, không phân biệt hoa thường) |
| maxPricePerPerson | Query | decimal? | Không | Giá tối đa mỗi người |
| sortBy | Query | string? | Không | soonest (mặc định) \| nearest \| price_asc \| newest |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ LfgCardSummaryResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Hiện chưa có kèo nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả lat và lng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tọa độ không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lọc theo bán kính cần truyền vị trí lat/lng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bán kính phải lớn hơn 0 và không quá 100 km. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá không được âm. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thời gian bắt đầu không được lớn hơn thời gian kết thúc. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: soonest, nearest, price_asc, newest. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sắp xếp theo khoảng cách cần truyền vị trí lat/lng. |

## 16.2. Kèo tôi tạo

| **Endpoint** | **GET /api/v1/lfgs/my-cards** |
|---|---|
| **Chức năng** | Kèo tôi tạo |
| **Mục đích** | Kèo tôi tạo. status: OPEN \| FILLED \| CANCELLED (bỏ trống = tất cả). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ LfgCardSummaryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa tạo kèo nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 16.3. Kèo tôi đã tham gia / xin tham gia

| **Endpoint** | **GET /api/v1/lfgs/joined** |
|---|---|
| **Chức năng** | Kèo tôi đã tham gia / xin tham gia |
| **Mục đích** | Kèo tôi đã tham gia / xin tham gia. status: PENDING \| ACCEPTED \| REJECTED \| LEFT \| REMOVED \| CANCELLED. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ LfgJoinedCardResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |
| myStatus | string | |
| myPaymentStatus | string | PENDING \| HELD \| RELEASED \| REFUNDED |
| myAmountPaid | decimal | |
| mySettledAt | DateTimeOffset? | |
| myIsCheckedIn | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa tham gia kèo nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: PENDING, ACCEPTED, REJECTED, LEFT, REMOVED, CANCELLED. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 16.4. Chi tiết kèo

| **Endpoint** | **GET /api/v1/lfgs/{cardId}** |
|---|---|
| **Chức năng** | Chi tiết kèo |
| **Mục đích** | Chi tiết kèo: sân, giờ, chủ kèo, người tham gia, số suất còn lại, giá mỗi người. Chủ kèo thấy thêm người đang chờ duyệt / đã rời. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LfgCardDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |
| bookingTotalAmount | decimal | |
| acceptedCount | int | |
| pendingCount | int | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| isHost | bool | Người xem có phải chủ kèo không |
| myStatus | string? | Trạng thái của người xem trong kèo (null nếu chưa tham gia) |
| participants | List\<LfgParticipantResponse\> | Công khai: người đã vào kèo. Chủ kèo: tất cả (kể cả đang chờ duyệt / đã rời). Cấu trúc: xem Phụ lục LfgParticipantResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy kèo. |

## 16.5. Tạo kèo

| **Endpoint** | **POST /api/v1/lfgs** |
|---|---|
| **Chức năng** | Tạo kèo |
| **Mục đích** | Tạo kèo: hệ thống đặt ca sân (trừ 100% tiền sân từ ví chủ kèo) rồi mở kèo tìm người. pricePerPerson bỏ trống = chia đều tiền sân cho (slotsNeeded + chủ kèo). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateLfgRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtSlotId | Guid (uuid) | Có | Ca sân muốn đặt để ghép kèo (hệ thống tự đặt sân và trừ tiền ví chủ kèo) |
| slotsNeeded | int | Không | Số người chơi cần tìm (không tính chủ kèo); từ 1 đến 20 |
| pricePerPerson | decimal? | Không | Tiền mỗi người tham gia trả cho chủ kèo. Bỏ trống = chia đều tiền sân cho (số người cần + chủ kèo); từ 0 đến double.MaxValue |
| skillLevelTag | string? | Không | tối đa 100 ký tự |
| description | string? | Không | tối đa 1000 ký tự |
| requireApproval | bool | Không | true = người tham gia phải chờ chủ kèo duyệt |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LfgCardDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |
| bookingTotalAmount | decimal | |
| acceptedCount | int | |
| pendingCount | int | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| isHost | bool | Người xem có phải chủ kèo không |
| myStatus | string? | Trạng thái của người xem trong kèo (null nếu chưa tham gia) |
| participants | List\<LfgParticipantResponse\> | Công khai: người đã vào kèo. Chủ kèo: tất cả (kể cả đang chờ duyệt / đã rời). Cấu trúc: xem Phụ lục LfgParticipantResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số người cần tìm phải từ 1 đến 20. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo phải được tạo trước giờ chơi ít nhất 2 ngày để kịp gom người. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá mỗi người không được âm. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tổng tiền thu từ người tham gia ({price}đ) không được vượt quá tiền sân ({Price}đ). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy ca sân. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |

## 16.6. Sửa kèo

| **Endpoint** | **PUT /api/v1/lfgs/{cardId}** |
|---|---|
| **Chức năng** | Sửa kèo |
| **Mục đích** | Sửa kèo: tổng số người cần (không nhỏ hơn số người đã vào), trình độ, mô tả, bật/tắt duyệt. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateLfgRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| totalSlots | int? | Không | Tổng số người cần tìm (không nhỏ hơn số người đã vào kèo); từ 1 đến 20 |
| skillLevelTag | string? | Không | tối đa 100 ký tự |
| description | string? | Không | tối đa 1000 ký tự |
| requireApproval | bool? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LfgCardDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| bookingId | Guid (uuid) | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostAvatarUrl | string? | |
| hostFairPlayScore | decimal | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| latitude | double? | |
| longitude | double? | |
| distanceKm | double? | Khoảng cách tới người dùng (km), chỉ có khi truyền lat/lng |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| skillLevelTag | string? | |
| description | string? | |
| totalSlots | int | |
| remainingSlots | int | |
| pricePerPerson | decimal | |
| requireApproval | bool | |
| status | string | PENDING (đang mở) \| FILLED (đủ người) \| CANCELLED |
| isStarted | bool | Đã qua giờ bắt đầu chơi |
| createdAt | DateTimeOffset | |
| bookingTotalAmount | decimal | |
| acceptedCount | int | |
| pendingCount | int | |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| isHost | bool | Người xem có phải chủ kèo không |
| myStatus | string? | Trạng thái của người xem trong kèo (null nếu chưa tham gia) |
| participants | List\<LfgParticipantResponse\> | Công khai: người đã vào kèo. Chủ kèo: tất cả (kể cả đang chờ duyệt / đã rời). Cấu trúc: xem Phụ lục LfgParticipantResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã tới giờ chơi, không thể sửa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập thông tin cần sửa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã có {accepted} người tham gia, không thể giảm xuống {TotalSlots}. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tổng tiền thu từ người tham gia sẽ vượt quá tiền sân. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ chủ kèo mới có quyền sửa kèo. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |

## 16.7. Chủ kèo hủy kèo

| **Endpoint** | **POST /api/v1/lfgs/{cardId}/cancel** |
|---|---|
| **Chức năng** | Chủ kèo hủy kèo |
| **Mục đích** | Chủ kèo hủy kèo: hoàn 100% tiền cho người tham gia, hủy đặt sân theo chính sách đặt sân (hủy trước 24h hoàn tiền sân cho chủ kèo), gửi thông báo. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Body (JSON) — CancelLfgRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy kèo và hoàn {totalRefund}đ cho {refundedCount} người tham gia. {Message} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã tới giờ chơi hoặc đã check-in, không thể hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đã có người chơi check-in, không thể hủy kèo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ chủ kèo mới có quyền hủy kèo. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **500** | Lỗi hệ thống | Hủy kèo thất bại, vui lòng thử lại sau. |

## 16.8. Duyệt người chơi đang chờ (kèo bật duyệt)

| **Endpoint** | **POST /api/v1/lfgs/{cardId}/participants/{userId}/approve** |
|---|---|
| **Chức năng** | Duyệt người chơi đang chờ (kèo bật duyệt) |
| **Mục đích** | Duyệt người chơi đang chờ (kèo bật duyệt): trừ tiền người chơi và cấp vé QR. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã duyệt người chơi vào kèo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã đủ người. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã tới giờ chơi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể duyệt vì người chơi không đủ tiền. {…} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể duyệt vì người chơi không đủ tiền. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ chủ kèo mới có quyền duyệt. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **404** | Không tìm thấy | Không có yêu cầu tham gia đang chờ duyệt của người này. |
| **500** | Lỗi hệ thống | Duyệt thất bại, vui lòng thử lại sau. |

## 16.9. Từ chối người chơi đang chờ duyệt

| **Endpoint** | **POST /api/v1/lfgs/{cardId}/participants/{userId}/reject** |
|---|---|
| **Chức năng** | Từ chối người chơi đang chờ duyệt |
| **Mục đích** | Từ chối người chơi đang chờ duyệt. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã từ chối yêu cầu tham gia. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ chủ kèo mới có quyền từ chối. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **404** | Không tìm thấy | Không có yêu cầu tham gia đang chờ duyệt của người này. |

## 16.10. Chủ kèo loại người chơi đã vào kèo (hoàn 100% tiền, mở lại 1 suất)

| **Endpoint** | **DELETE /api/v1/lfgs/{cardId}/participants/{userId}** |
|---|---|
| **Chức năng** | Chủ kèo loại người chơi đã vào kèo (hoàn 100% tiền, mở lại 1 suất) |
| **Mục đích** | Chủ kèo loại người chơi đã vào kèo (hoàn 100% tiền, mở lại 1 suất). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã loại người chơi và hoàn {AmountPaid}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Người chơi đã check-in, không thể loại. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã tới giờ chơi, không thể loại người chơi. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ chủ kèo mới có quyền loại người chơi. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **404** | Không tìm thấy | Người này không có trong kèo. Với yêu cầu đang chờ, hãy dùng chức năng từ chối. |
| **500** | Lỗi hệ thống | Loại người chơi thất bại, vui lòng thử lại sau. |

## 16.11. Nhận 1 suất trong kèo

| **Endpoint** | **POST /api/v1/lfgs/{cardId}/claim** |
|---|---|
| **Chức năng** | Nhận 1 suất trong kèo |
| **Mục đích** | Nhận 1 suất trong kèo. Kèo không cần duyệt: trừ tiền ngay và có vé QR. Kèo cần duyệt: gửi yêu cầu, chỉ trừ tiền khi chủ kèo duyệt. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã gửi yêu cầu tham gia, vui lòng chờ chủ kèo duyệt. Tiền chỉ bị tạm giữ khi được duyệt. |
| **200** | Thành công | Tham gia kèo thành công. Đã tạm giữ {PricePerPerson}đ trong ví của bạn; tiền chỉ chuyển cho chủ kèo khi bạn check-in hoặc sau giờ chơi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn là chủ kèo, không thể tự nhận suất. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã đủ người. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đặt sân của kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã tới giờ chơi, không thể tham gia. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Tài khoản của bạn đang bị khóa. |
| **403** | Không có quyền | Không tìm thấy tài khoản. |
| **403** | Không có quyền | Bạn đang bị cấm nhận suất ghép kèo{until}. Lý do: {ClaimBanReason} |
| **403** | Không có quyền | Điểm Fair Play của bạn ({FairPlayScore}) thấp hơn mức tối thiểu {min} để nhận suất ghép kèo. |
| **403** | Không có quyền | Bạn đã bị chủ kèo loại khỏi kèo này. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **409** | Xung đột / trùng lặp | Bạn đã tham gia kèo này. |
| **409** | Xung đột / trùng lặp | Bạn đã gửi yêu cầu tham gia, vui lòng chờ chủ kèo duyệt. |
| **500** | Lỗi hệ thống | Tham gia kèo thất bại, vui lòng thử lại sau. |

## 16.12. Rời kèo (hoàn 100% tiền) hoặc rút yêu cầu đang chờ duyệt

| **Endpoint** | **POST /api/v1/lfgs/{cardId}/leave** |
|---|---|
| **Chức năng** | Rời kèo (hoàn 100% tiền) hoặc rút yêu cầu đang chờ duyệt |
| **Mục đích** | Rời kèo (hoàn 100% tiền) hoặc rút yêu cầu đang chờ duyệt. Không được rời trong vòng 2 tiếng trước giờ chơi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy yêu cầu tham gia kèo. |
| **200** | Thành công | Đã rời kèo và được hoàn {AmountPaid}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chủ kèo không thể rời kèo. Hãy hủy kèo nếu không chơi nữa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đã check-in, không thể rời kèo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể rời kèo trong vòng 2 tiếng trước giờ chơi. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **404** | Không tìm thấy | Bạn không tham gia kèo này. |
| **500** | Lỗi hệ thống | Rời kèo thất bại, vui lòng thử lại sau. |

## 16.13. Vé QR check-in của người tham gia kèo (chủ kèo dùng vé của đơn đặt sân)

| **Endpoint** | **GET /api/v1/lfgs/{cardId}/qr-ticket** |
|---|---|
| **Chức năng** | Vé QR check-in của người tham gia kèo (chủ kèo dùng vé của đơn đặt sân) |
| **Mục đích** | Vé QR check-in của người tham gia kèo (chủ kèo dùng vé của đơn đặt sân). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LfgQrTicketResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| lfgCardId | Guid (uuid) | |
| qrCode | string | |
| facilityName | string | |
| courtName | string | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| isCheckedIn | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chủ kèo dùng vé của đơn đặt sân: GET /api/v1/bookings/{BookingId}/qr-ticket |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chưa được vào kèo này nên chưa có vé. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
