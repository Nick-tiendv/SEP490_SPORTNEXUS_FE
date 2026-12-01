# 31. Admin - Quản lý đánh giá cơ sở

*Admin kiểm duyệt đánh giá cơ sở: xem toàn bộ, thống kê, ẩn/hiện đánh giá vi phạm. Xóa hẳn đánh giá: DELETE /api/v1/facility-reviews/{reviewId}*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/facility-reviews | Danh sách toàn bộ đánh giá |
| GET | /api/v1/admin/facility-reviews/statistics | Thống kê đánh giá toàn hệ thống |
| GET | /api/v1/admin/facility-reviews/{reviewId} | Xem chi tiết 1 đánh giá (kể cả đã ẩn), kèm thông tin người viết, chủ sân và người ẩn |
| PATCH | /api/v1/admin/facility-reviews/{reviewId}/hide | Ẩn đánh giá vi phạm (bắt buộc nhập lý do) |
| PATCH | /api/v1/admin/facility-reviews/{reviewId}/unhide | Hiển thị lại đánh giá đã ẩn (khi xử lý nhầm hoặc khiếu nại được chấp nhận) |

## 31.1. Danh sách toàn bộ đánh giá

| **Endpoint** | **GET /api/v1/admin/facility-reviews** |
|---|---|
| **Chức năng** | Danh sách toàn bộ đánh giá |
| **Mục đích** | Danh sách toàn bộ đánh giá. Lọc: facilityId, userId, rating, keyword, fromDate, toDate, status (all \| visible \| hidden), replied (true/false); có phân trang. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| userId | Query | Guid (uuid)? | Không | |
| rating | Query | int? | Không | Lọc theo số sao 1-5 |
| keyword | Query | string? | Không | Tìm trong nội dung đánh giá, tên người viết hoặc tên cơ sở |
| fromDate | Query | DateTimeOffset? | Không | |
| toDate | Query | DateTimeOffset? | Không | |
| status | Query | string? | Không | visible \| hidden \| all (mặc định: all) |
| replied | Query | bool? | Không | true = chủ sân đã phản hồi, false = chưa phản hồi |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminFacilityReviewResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |
| userEmail | string? | |
| facilityOwnerId | Guid (uuid) | |
| facilityOwnerName | string | |
| hiddenAt | DateTimeOffset? | |
| hiddenById | Guid (uuid)? | |
| hiddenByName | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có đánh giá nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao lọc phải từ 1 đến 5. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được lớn hơn ngày kết thúc. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: all, visible, hidden. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 31.2. Thống kê đánh giá toàn hệ thống

| **Endpoint** | **GET /api/v1/admin/facility-reviews/statistics** |
|---|---|
| **Chức năng** | Thống kê đánh giá toàn hệ thống |
| **Mục đích** | Thống kê đánh giá toàn hệ thống: tổng / đang hiện / đã ẩn, điểm trung bình, phân bố số sao, tỷ lệ chủ sân phản hồi, review mới 30 ngày, top 5 cơ sở điểm cao nhất / thấp nhất. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminReviewStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalReviews | int | |
| visibleReviews | int | |
| hiddenReviews | int | |
| averageRating | double | Điểm trung bình toàn hệ thống (chỉ tính review đang hiển thị) |
| newReviewsLast30Days | int | |
| ownerReplyRate | double | Tỷ lệ review đang hiển thị đã được chủ sân phản hồi (%) |
| ratingDistribution | Dictionary\<int, int\> | |
| topRatedFacilities | List\<FacilityReviewStatisticsItem\> | Cấu trúc: xem Phụ lục FacilityReviewStatisticsItem |
| lowestRatedFacilities | List\<FacilityReviewStatisticsItem\> | Cấu trúc: xem Phụ lục FacilityReviewStatisticsItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 31.3. Xem chi tiết 1 đánh giá (kể cả đã ẩn), kèm thông tin người viết, chủ sân và người ẩn

| **Endpoint** | **GET /api/v1/admin/facility-reviews/{reviewId}** |
|---|---|
| **Chức năng** | Xem chi tiết 1 đánh giá (kể cả đã ẩn), kèm thông tin người viết, chủ sân và người ẩn |
| **Mục đích** | Xem chi tiết 1 đánh giá (kể cả đã ẩn), kèm thông tin người viết, chủ sân và người ẩn. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |
| userEmail | string? | |
| facilityOwnerId | Guid (uuid) | |
| facilityOwnerName | string | |
| hiddenAt | DateTimeOffset? | |
| hiddenById | Guid (uuid)? | |
| hiddenByName | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |

## 31.4. Ẩn đánh giá vi phạm (bắt buộc nhập lý do)

| **Endpoint** | **PATCH /api/v1/admin/facility-reviews/{reviewId}/hide** |
|---|---|
| **Chức năng** | Ẩn đánh giá vi phạm (bắt buộc nhập lý do) |
| **Mục đích** | Ẩn đánh giá vi phạm (bắt buộc nhập lý do). Đánh giá bị ẩn không hiển thị công khai, không tính vào điểm trung bình và người viết sẽ nhận được thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Body (JSON) — HideFacilityReviewRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Có | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |
| userEmail | string? | |
| facilityOwnerId | Guid (uuid) | |
| facilityOwnerName | string | |
| hiddenAt | DateTimeOffset? | |
| hiddenById | Guid (uuid)? | |
| hiddenByName | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do ẩn đánh giá. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |
| **409** | Xung đột / trùng lặp | Đánh giá này đã bị ẩn trước đó. |

## 31.5. Hiển thị lại đánh giá đã ẩn (khi xử lý nhầm hoặc khiếu nại được chấp nhận)

| **Endpoint** | **PATCH /api/v1/admin/facility-reviews/{reviewId}/unhide** |
|---|---|
| **Chức năng** | Hiển thị lại đánh giá đã ẩn (khi xử lý nhầm hoặc khiếu nại được chấp nhận) |
| **Mục đích** | Hiển thị lại đánh giá đã ẩn (khi xử lý nhầm hoặc khiếu nại được chấp nhận). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |
| userEmail | string? | |
| facilityOwnerId | Guid (uuid) | |
| facilityOwnerName | string | |
| hiddenAt | DateTimeOffset? | |
| hiddenById | Guid (uuid)? | |
| hiddenByName | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |
| **409** | Xung đột / trùng lặp | Đánh giá này đang hiển thị. |
