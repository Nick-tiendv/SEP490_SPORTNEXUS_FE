# 34. Admin - Quản lý ghép kèo

*Admin quản lý kèo LFG: xem toàn bộ, chi tiết (người tham gia, booking, giao dịch), thống kê, hủy kèo vi phạm*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/lfgs | Danh sách toàn bộ kèo |
| GET | /api/v1/admin/lfgs/statistics | Thống kê kèo |
| GET | /api/v1/admin/lfgs/{cardId} | Chi tiết kèo |
| POST | /api/v1/admin/lfgs/{cardId}/cancel | Hủy kèo vi phạm (bắt buộc lý do) |

## 34.1. Danh sách toàn bộ kèo

| **Endpoint** | **GET /api/v1/admin/lfgs** |
|---|---|
| **Chức năng** | Danh sách toàn bộ kèo |
| **Mục đích** | Danh sách toàn bộ kèo. Lọc: status (all \| open \| filled \| cancelled \| expired), hostId, facilityId, categoryId, fromDate / toDate (giờ chơi), keyword (tên / SĐT chủ kèo, tên cơ sở, mô tả); có phân trang. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | all (mặc định) \| open (đang mở, chưa tới giờ) \| filled \| cancelled \| expired (quá giờ mà chưa đủ người) |
| hostId | Query | Guid (uuid)? | Không | |
| facilityId | Query | Guid (uuid)? | Không | |
| categoryId | Query | Guid (uuid)? | Không | |
| fromDate | Query | DateTimeOffset? | Không | Lọc theo giờ chơi |
| toDate | Query | DateTimeOffset? | Không | |
| keyword | Query | string? | Không | Tìm theo tên / SĐT chủ kèo, tên cơ sở, mô tả kèo |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminLfgListItemResponse \] }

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
| hostPhone | string? | |
| acceptedCount | int | |
| pendingCount | int | |
| totalCollected | decimal | Tổng tiền thu từ người tham gia chưa hoàn = HeldAmount + ReleasedAmount |
| heldAmount | decimal | Tiền đang tạm giữ trong ví người chơi, chưa chuyển cho chủ kèo |
| releasedAmount | decimal | Tiền đã chuyển cho chủ kèo |
| bookingStatus | string | |
| isExpired | bool | Đang mở nhưng đã qua giờ chơi mà chưa đủ người |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có kèo nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: all, open, filled, cancelled, expired. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được lớn hơn ngày kết thúc. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 34.2. Thống kê kèo

| **Endpoint** | **GET /api/v1/admin/lfgs/statistics** |
|---|---|
| **Chức năng** | Thống kê kèo |
| **Mục đích** | Thống kê kèo: tổng / đang mở / đủ người / bị hủy / quá hạn, tỷ lệ lấp đầy, tiền đang giữ, môn được ghép nhiều nhất. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminLfgStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalCards | int | |
| openCards | int | |
| filledCards | int | |
| cancelledCards | int | |
| expiredCards | int | |
| fillRate | double | % kèo đủ người trên số kèo không bị hủy |
| slotFillRate | double | % suất đã có người trên tổng suất của các kèo không bị hủy |
| activeParticipants | int | |
| totalCollected | decimal | Tổng tiền thu từ người tham gia chưa hoàn = TotalHeld + TotalReleased |
| totalHeld | decimal | Tiền đang tạm giữ trong ví người chơi, chưa chuyển cho chủ kèo |
| totalReleased | decimal | Tiền đã chuyển cho chủ kèo |
| newCardsThisMonth | int | Kèo tạo trong tháng hiện tại (giờ Việt Nam) |
| topSports | List\<LfgSportStatisticsItem\> | Cấu trúc: xem Phụ lục LfgSportStatisticsItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 34.3. Chi tiết kèo

| **Endpoint** | **GET /api/v1/admin/lfgs/{cardId}** |
|---|---|
| **Chức năng** | Chi tiết kèo |
| **Mục đích** | Chi tiết kèo: chủ kèo, người tham gia (mọi trạng thái), đơn đặt sân và toàn bộ giao dịch liên quan. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminLfgDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| hostPhone | string? | |
| acceptedCount | int | |
| pendingCount | int | |
| totalCollected | decimal | Tổng tiền thu từ người tham gia chưa hoàn = HeldAmount + ReleasedAmount |
| heldAmount | decimal | Tiền đang tạm giữ trong ví người chơi, chưa chuyển cho chủ kèo |
| releasedAmount | decimal | Tiền đã chuyển cho chủ kèo |
| bookingStatus | string | |
| isExpired | bool | Đang mở nhưng đã qua giờ chơi mà chưa đủ người |
| cancelledAt | DateTimeOffset? | |
| cancelReason | string? | |
| hostEmail | string? | |
| bookingTotalAmount | decimal | |
| participants | List\<LfgParticipantResponse\> | Cấu trúc: xem Phụ lục LfgParticipantResponse |
| transactions | List\<AdminLfgTransactionResponse\> | Cấu trúc: xem Phụ lục AdminLfgTransactionResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |

## 34.4. Hủy kèo vi phạm (bắt buộc lý do)

| **Endpoint** | **POST /api/v1/admin/lfgs/{cardId}/cancel** |
|---|---|
| **Chức năng** | Hủy kèo vi phạm (bắt buộc lý do) |
| **Mục đích** | Hủy kèo vi phạm (bắt buộc lý do): người tham gia được hoàn 100%, mọi người nhận thông báo. cancelBooking = true để hủy luôn đơn đặt sân của chủ kèo (hoàn tiền sân theo bookingRefundPercentage). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| cardId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdminCancelLfgRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Có | tối đa 500 ký tự |
| cancelBooking | bool | Không | true = hủy luôn đơn đặt sân của chủ kèo (mặc định false: chỉ hủy kèo, chủ kèo vẫn giữ sân) |
| bookingRefundPercentage | decimal | Không | Tỷ lệ hoàn tiền sân cho chủ kèo khi CancelBooking = true (0-100, mặc định 100). Người tham gia luôn được hoàn 100%; từ 0 đến 100 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy kèo và đơn đặt sân. {…} |
| **200** | Thành công | Đã hủy kèo, hoàn {TotalRefunded}đ cho {RefundedCount} người tham gia. Đơn đặt sân của chủ kèo được giữ nguyên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do hủy kèo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tỷ lệ hoàn tiền phải từ 0 đến 100. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Kèo đã bị hủy trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy kèo. |
| **500** | Lỗi hệ thống | Hủy kèo thất bại, vui lòng thử lại sau. |
