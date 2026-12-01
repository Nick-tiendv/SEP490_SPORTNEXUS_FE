# 37. Admin - Quản lý Fair Play

*Admin quản lý điểm Fair Play (thang 0-100 = trung bình sao x20 + điều chỉnh của Admin / phạt khiếu nại). Người dưới ngưỡng tối thiểu hoặc bị cấm sẽ không nhận được suất Flash Claim*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/fair-play/statistics | Thống kê Fair Play |
| GET | /api/v1/admin/fair-play/users | Danh sách người dùng theo điểm |
| GET | /api/v1/admin/fair-play/users/{userId} | Chi tiết điểm |
| POST | /api/v1/admin/fair-play/users/{userId}/adjust | Cộng (delta dương) / trừ (delta âm) điểm, bắt buộc lý do |
| PATCH | /api/v1/admin/fair-play/users/{userId}/claim-ban | Cấm nhận suất Flash Claim (days bỏ trống = vô thời hạn) |
| PATCH | /api/v1/admin/fair-play/users/{userId}/claim-unban | Gỡ cấm nhận suất Flash Claim cho người dùng |
| GET | /api/v1/admin/fair-play/ratings | Danh sách đánh giá để kiểm duyệt |
| PATCH | /api/v1/admin/fair-play/ratings/{ratingId}/hide | Ẩn đánh giá ác ý (không tính vào điểm), bắt buộc lý do |
| PATCH | /api/v1/admin/fair-play/ratings/{ratingId}/unhide | Hiện lại đánh giá Fair Play đã ẩn và tính lại điểm Fair Play của người được đánh giá |
| GET | /api/v1/admin/fair-play/settings | Ngưỡng điểm tối thiểu để nhận suất Flash Claim (mặc định 50) |
| PUT | /api/v1/admin/fair-play/settings | Cập nhật ngưỡng điểm Fair Play tối thiểu để được nhận suất Flash Claim (0-100, 0 = không chặn) |

## 37.1. Thống kê Fair Play

| **Endpoint** | **GET /api/v1/admin/fair-play/statistics** |
|---|---|
| **Chức năng** | Thống kê Fair Play |
| **Mục đích** | Thống kê Fair Play: điểm trung bình, số người dưới ngưỡng, số người bị cấm nhận suất, số đánh giá, phân bố điểm. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| minClaimScore | decimal | |
| averageScore | decimal | |
| totalUsers | int | |
| belowThresholdUsers | int | |
| claimBannedUsers | int | |
| totalRatings | int | |
| hiddenRatings | int | |
| ratingsLast30Days | int | |
| scoreDistribution | Dictionary\<string, int\> | Số người theo khoảng điểm: 0-49, 50-69, 70-89, 90-100 |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 37.2. Danh sách người dùng theo điểm

| **Endpoint** | **GET /api/v1/admin/fair-play/users** |
|---|---|
| **Chức năng** | Danh sách người dùng theo điểm |
| **Mục đích** | Danh sách người dùng theo điểm. sortBy: score_asc (mặc định) \| score_desc \| ratings_desc \| name; claimBlocked: true/false. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | |
| maxScore | Query | decimal? | Không | |
| claimBlocked | Query | bool? | Không | |
| sortBy | Query | string? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ FairPlayUserItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| userId | Guid (uuid) | |
| fullName | string | |
| username | string | |
| avatarUrl | string? | |
| role | string? | |
| fairPlayScore | decimal | |
| ratingCount | int | |
| lowRatingCount | int | |
| isClaimBlocked | bool | Đang không nhận được suất Flash Claim (điểm dưới ngưỡng hoặc bị cấm) |
| isClaimBanned | bool | |
| claimBanReason | string? | |
| claimBannedUntil | DateTimeOffset? | |
| isActive | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 37.3. Chi tiết điểm

| **Endpoint** | **GET /api/v1/admin/fair-play/users/{userId}** |
|---|---|
| **Chức năng** | Chi tiết điểm |
| **Mục đích** | Chi tiết điểm: các đánh giá nhận được (kể cả đã ẩn) và lịch sử điều chỉnh. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayUserDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| userId | Guid (uuid) | |
| fullName | string | |
| username | string | |
| avatarUrl | string? | |
| role | string? | |
| fairPlayScore | decimal | |
| ratingCount | int | |
| lowRatingCount | int | |
| isClaimBlocked | bool | Đang không nhận được suất Flash Claim (điểm dưới ngưỡng hoặc bị cấm) |
| isClaimBanned | bool | |
| claimBanReason | string? | |
| claimBannedUntil | DateTimeOffset? | |
| isActive | bool | |
| averageRating | decimal? | Trung bình sao (1-5) các đánh giá chưa bị ẩn |
| ratingScore | decimal | Phần điểm từ đánh giá (thang 100) |
| totalAdjustment | decimal | |
| minClaimScore | decimal | |
| ratingsGiven | int | |
| ratings | List\<FairPlayRatingItemResponse\> | Cấu trúc: xem Phụ lục FairPlayRatingItemResponse |
| adjustments | List\<FairPlayAdjustmentItemResponse\> | Cấu trúc: xem Phụ lục FairPlayAdjustmentItemResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 37.4. Cộng (delta dương) / trừ (delta âm) điểm, bắt buộc lý do

| **Endpoint** | **POST /api/v1/admin/fair-play/users/{userId}/adjust** |
|---|---|
| **Chức năng** | Cộng (delta dương) / trừ (delta âm) điểm, bắt buộc lý do |
| **Mục đích** | Cộng (delta dương) / trừ (delta âm) điểm, bắt buộc lý do; người chơi nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdjustFairPlayRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| delta | decimal | Không | |
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayUserDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| userId | Guid (uuid) | |
| fullName | string | |
| username | string | |
| avatarUrl | string? | |
| role | string? | |
| fairPlayScore | decimal | |
| ratingCount | int | |
| lowRatingCount | int | |
| isClaimBlocked | bool | Đang không nhận được suất Flash Claim (điểm dưới ngưỡng hoặc bị cấm) |
| isClaimBanned | bool | |
| claimBanReason | string? | |
| claimBannedUntil | DateTimeOffset? | |
| isActive | bool | |
| averageRating | decimal? | Trung bình sao (1-5) các đánh giá chưa bị ẩn |
| ratingScore | decimal | Phần điểm từ đánh giá (thang 100) |
| totalAdjustment | decimal | |
| minClaimScore | decimal | |
| ratingsGiven | int | |
| ratings | List\<FairPlayRatingItemResponse\> | Cấu trúc: xem Phụ lục FairPlayRatingItemResponse |
| adjustments | List\<FairPlayAdjustmentItemResponse\> | Cấu trúc: xem Phụ lục FairPlayAdjustmentItemResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điểm điều chỉnh phải khác 0 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ điều chỉnh tối đa 100 điểm |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do điều chỉnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không áp dụng điểm Fair Play cho Quản trị viên |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 37.5. Cấm nhận suất Flash Claim (days bỏ trống = vô thời hạn)

| **Endpoint** | **PATCH /api/v1/admin/fair-play/users/{userId}/claim-ban** |
|---|---|
| **Chức năng** | Cấm nhận suất Flash Claim (days bỏ trống = vô thời hạn) |
| **Mục đích** | Cấm nhận suất Flash Claim (days bỏ trống = vô thời hạn). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Body (JSON) — ClaimBanRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |
| days | int? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayUserDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| userId | Guid (uuid) | |
| fullName | string | |
| username | string | |
| avatarUrl | string? | |
| role | string? | |
| fairPlayScore | decimal | |
| ratingCount | int | |
| lowRatingCount | int | |
| isClaimBlocked | bool | Đang không nhận được suất Flash Claim (điểm dưới ngưỡng hoặc bị cấm) |
| isClaimBanned | bool | |
| claimBanReason | string? | |
| claimBannedUntil | DateTimeOffset? | |
| isActive | bool | |
| averageRating | decimal? | Trung bình sao (1-5) các đánh giá chưa bị ẩn |
| ratingScore | decimal | Phần điểm từ đánh giá (thang 100) |
| totalAdjustment | decimal | |
| minClaimScore | decimal | |
| ratingsGiven | int | |
| ratings | List\<FairPlayRatingItemResponse\> | Cấu trúc: xem Phụ lục FairPlayRatingItemResponse |
| adjustments | List\<FairPlayAdjustmentItemResponse\> | Cấu trúc: xem Phụ lục FairPlayAdjustmentItemResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do cấm |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số ngày cấm từ 1 đến 365 (bỏ trống = vô thời hạn) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản không bị cấm nhận suất |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 37.6. Gỡ cấm nhận suất Flash Claim cho người dùng

| **Endpoint** | **PATCH /api/v1/admin/fair-play/users/{userId}/claim-unban** |
|---|---|
| **Chức năng** | Gỡ cấm nhận suất Flash Claim cho người dùng |
| **Mục đích** | Gỡ cấm nhận suất Flash Claim cho người dùng; người dùng nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayUserDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| userId | Guid (uuid) | |
| fullName | string | |
| username | string | |
| avatarUrl | string? | |
| role | string? | |
| fairPlayScore | decimal | |
| ratingCount | int | |
| lowRatingCount | int | |
| isClaimBlocked | bool | Đang không nhận được suất Flash Claim (điểm dưới ngưỡng hoặc bị cấm) |
| isClaimBanned | bool | |
| claimBanReason | string? | |
| claimBannedUntil | DateTimeOffset? | |
| isActive | bool | |
| averageRating | decimal? | Trung bình sao (1-5) các đánh giá chưa bị ẩn |
| ratingScore | decimal | Phần điểm từ đánh giá (thang 100) |
| totalAdjustment | decimal | |
| minClaimScore | decimal | |
| ratingsGiven | int | |
| ratings | List\<FairPlayRatingItemResponse\> | Cấu trúc: xem Phụ lục FairPlayRatingItemResponse |
| adjustments | List\<FairPlayAdjustmentItemResponse\> | Cấu trúc: xem Phụ lục FairPlayAdjustmentItemResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do cấm |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số ngày cấm từ 1 đến 365 (bỏ trống = vô thời hạn) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản không bị cấm nhận suất |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 37.7. Danh sách đánh giá để kiểm duyệt

| **Endpoint** | **GET /api/v1/admin/fair-play/ratings** |
|---|---|
| **Chức năng** | Danh sách đánh giá để kiểm duyệt |
| **Mục đích** | Danh sách đánh giá để kiểm duyệt. userId: người đánh giá hoặc được đánh giá; maxStars: lọc đánh giá thấp. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Query | Guid (uuid)? | Không | |
| maxStars | Query | int? | Không | |
| hidden | Query | bool? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ FairPlayRatingItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reviewerId | Guid (uuid) | |
| reviewerName | string? | |
| revieweeId | Guid (uuid) | |
| revieweeName | string? | |
| contextId | Guid (uuid) | |
| score | int | |
| comment | string? | |
| isHidden | bool | |
| hiddenReason | string? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 37.8. Ẩn đánh giá ác ý (không tính vào điểm), bắt buộc lý do

| **Endpoint** | **PATCH /api/v1/admin/fair-play/ratings/{ratingId}/hide** |
|---|---|
| **Chức năng** | Ẩn đánh giá ác ý (không tính vào điểm), bắt buộc lý do |
| **Mục đích** | Ẩn đánh giá ác ý (không tính vào điểm), bắt buộc lý do. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| ratingId | Route | Guid (uuid) | Có | |

**Body (JSON) — ReasonRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayRatingItemResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reviewerId | Guid (uuid) | |
| reviewerName | string? | |
| revieweeId | Guid (uuid) | |
| revieweeName | string? | |
| contextId | Guid (uuid) | |
| score | int | |
| comment | string? | |
| isHidden | bool | |
| hiddenReason | string? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã ẩn đánh giá và tính lại điểm Fair Play |
| **200** | Thành công | Đã hiện lại đánh giá và tính lại điểm Fair Play |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do ẩn đánh giá |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đánh giá đã bị ẩn |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đánh giá đang hiển thị |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá |

## 37.9. Hiện lại đánh giá Fair Play đã ẩn và tính lại điểm Fair Play của người được đánh giá

| **Endpoint** | **PATCH /api/v1/admin/fair-play/ratings/{ratingId}/unhide** |
|---|---|
| **Chức năng** | Hiện lại đánh giá Fair Play đã ẩn và tính lại điểm Fair Play của người được đánh giá |
| **Mục đích** | Hiện lại đánh giá Fair Play đã ẩn và tính lại điểm Fair Play của người được đánh giá. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| ratingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlayRatingItemResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reviewerId | Guid (uuid) | |
| reviewerName | string? | |
| revieweeId | Guid (uuid) | |
| revieweeName | string? | |
| contextId | Guid (uuid) | |
| score | int | |
| comment | string? | |
| isHidden | bool | |
| hiddenReason | string? | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã ẩn đánh giá và tính lại điểm Fair Play |
| **200** | Thành công | Đã hiện lại đánh giá và tính lại điểm Fair Play |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do ẩn đánh giá |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đánh giá đã bị ẩn |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đánh giá đang hiển thị |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá |

## 37.10. Ngưỡng điểm tối thiểu để nhận suất Flash Claim (mặc định 50)

| **Endpoint** | **GET /api/v1/admin/fair-play/settings** |
|---|---|
| **Chức năng** | Ngưỡng điểm tối thiểu để nhận suất Flash Claim (mặc định 50) |
| **Mục đích** | Ngưỡng điểm tối thiểu để nhận suất Flash Claim (mặc định 50). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlaySettingsRequest

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| minClaimScore | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 37.11. Cập nhật ngưỡng điểm Fair Play tối thiểu để được nhận suất Flash Claim (0-100, 0 = không chặn)

| **Endpoint** | **PUT /api/v1/admin/fair-play/settings** |
|---|---|
| **Chức năng** | Cập nhật ngưỡng điểm Fair Play tối thiểu để được nhận suất Flash Claim (0-100, 0 = không chặn) |
| **Mục đích** | Cập nhật ngưỡng điểm Fair Play tối thiểu để được nhận suất Flash Claim (0-100, 0 = không chặn). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — FairPlaySettingsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| minClaimScore | decimal | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FairPlaySettingsRequest

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| minClaimScore | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật ngưỡng điểm Fair Play để nhận suất |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Điểm tối thiểu phải từ 0 đến 100 (0 = không chặn) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
