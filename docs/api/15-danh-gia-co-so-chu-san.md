# 15. Đánh giá cơ sở (chủ sân)

*Chủ sân quản lý đánh giá các cơ sở của mình: xem, thống kê, phản hồi*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/owner/facility-reviews | Danh sách đánh giá của các cơ sở tôi sở hữu |
| GET | /api/v1/owner/facility-reviews/statistics | Thống kê đánh giá |
| POST | /api/v1/owner/facility-reviews/{reviewId}/reply | Phản hồi một đánh giá (mỗi đánh giá chỉ có 1 phản hồi) |
| PUT | /api/v1/owner/facility-reviews/{reviewId}/reply | Sửa phản hồi đã gửi |
| DELETE | /api/v1/owner/facility-reviews/{reviewId}/reply | Xóa phản hồi (không xóa được đánh giá của khách) |

## 15.1. Danh sách đánh giá của các cơ sở tôi sở hữu

| **Endpoint** | **GET /api/v1/owner/facility-reviews** |
|---|---|
| **Chức năng** | Danh sách đánh giá của các cơ sở tôi sở hữu |
| **Mục đích** | Danh sách đánh giá của các cơ sở tôi sở hữu. Lọc: facilityId, rating (1-5), replied (true/false); có phân trang. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | Lọc theo 1 cơ sở của tôi (bỏ trống = tất cả cơ sở) |
| rating | Query | int? | Không | Lọc theo số sao 1-5 |
| replied | Query | bool? | Không | true = đã phản hồi, false = chưa phản hồi |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ MyFacilityReviewResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| userFullName | string | |
| userAvatarUrl | string? | |
| rating | int | |
| comment | string? | |
| createdAt | DateTimeOffset | |
| ownerReply | string? | |
| repliedAt | DateTimeOffset? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có đánh giá nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao lọc phải từ 1 đến 5. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao. |

## 15.2. Thống kê đánh giá

| **Endpoint** | **GET /api/v1/owner/facility-reviews/statistics** |
|---|---|
| **Chức năng** | Thống kê đánh giá |
| **Mục đích** | Thống kê đánh giá: điểm trung bình, phân bố số sao, tỷ lệ đã phản hồi, review mới 30 ngày, chi tiết từng cơ sở. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerReviewStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalReviews | int | |
| averageRating | double | |
| repliedCount | int | |
| unrepliedCount | int | |
| replyRate | double | Tỷ lệ đã phản hồi (%) |
| newReviewsLast30Days | int | |
| ratingDistribution | Dictionary\<int, int\> | |
| facilities | List\<FacilityReviewStatisticsItem\> | Cấu trúc: xem Phụ lục FacilityReviewStatisticsItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao. |

## 15.3. Phản hồi một đánh giá (mỗi đánh giá chỉ có 1 phản hồi)

| **Endpoint** | **POST /api/v1/owner/facility-reviews/{reviewId}/reply** |
|---|---|
| **Chức năng** | Phản hồi một đánh giá (mỗi đánh giá chỉ có 1 phản hồi) |
| **Mục đích** | Phản hồi một đánh giá (mỗi đánh giá chỉ có 1 phản hồi). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Body (JSON) — ReplyFacilityReviewRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reply | string | Có | tối đa 1000 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: MyFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| userFullName | string | |
| userAvatarUrl | string? | |
| rating | int | |
| comment | string? | |
| createdAt | DateTimeOffset | |
| ownerReply | string? | |
| repliedAt | DateTimeOffset? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã phản hồi đánh giá. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập nội dung phản hồi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung phản hồi tối đa 1.000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể phản hồi đánh giá thuộc cơ sở của mình. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |
| **409** | Xung đột / trùng lặp | Bạn đã phản hồi đánh giá này. Vui lòng dùng chức năng sửa phản hồi. |

## 15.4. Sửa phản hồi đã gửi

| **Endpoint** | **PUT /api/v1/owner/facility-reviews/{reviewId}/reply** |
|---|---|
| **Chức năng** | Sửa phản hồi đã gửi |
| **Mục đích** | Sửa phản hồi đã gửi. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Body (JSON) — ReplyFacilityReviewRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reply | string | Có | tối đa 1000 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: MyFacilityReviewResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| userId | Guid (uuid) | |
| userFullName | string | |
| userAvatarUrl | string? | |
| rating | int | |
| comment | string? | |
| createdAt | DateTimeOffset | |
| ownerReply | string? | |
| repliedAt | DateTimeOffset? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| facilityThumbnailUrl | string? | |
| isHidden | bool | Đánh giá đã bị Admin ẩn (chỉ người viết và Admin thấy) |
| hiddenReason | string? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật phản hồi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập nội dung phản hồi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung phản hồi tối đa 1.000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể phản hồi đánh giá thuộc cơ sở của mình. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đánh giá này chưa có phản hồi để sửa. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |

## 15.5. Xóa phản hồi (không xóa được đánh giá của khách)

| **Endpoint** | **DELETE /api/v1/owner/facility-reviews/{reviewId}/reply** |
|---|---|
| **Chức năng** | Xóa phản hồi (không xóa được đánh giá của khách) |
| **Mục đích** | Xóa phản hồi (không xóa được đánh giá của khách). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa phản hồi. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể phản hồi đánh giá thuộc cơ sở của mình. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đánh giá này chưa có phản hồi để xóa. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |
