# 14. Đánh giá cơ sở (người chơi)

*Đánh giá cơ sở thể thao (Player). Danh sách review công khai của 1 sân: GET /api/v1/facilities/{facilityId}/reviews*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/facility-reviews/eligibility/{facilityId} | Kiểm tra user hiện tại có được đánh giá sân không (đã check-in, chưa đánh giá, không phải chủ sân) |
| POST | /api/v1/facility-reviews | Tạo đánh giá sân (1-5 sao, nội dung tối đa 1000 ký tự) |
| GET | /api/v1/facility-reviews/my-reviews | Danh sách đánh giá của tôi (có phân trang) |
| GET | /api/v1/facility-reviews/{reviewId} | Xem chi tiết 1 đánh giá |
| PUT | /api/v1/facility-reviews/{reviewId} | Sửa đánh giá của chính mình (gửi field nào thì sửa field đó) |
| DELETE | /api/v1/facility-reviews/{reviewId} | Xóa đánh giá (chủ review hoặc Admin gỡ đánh giá vi phạm) |

## 14.1. Kiểm tra user hiện tại có được đánh giá sân không (đã check-in, chưa đánh giá, không phải chủ sân)

| **Endpoint** | **GET /api/v1/facility-reviews/eligibility/{facilityId}** |
|---|---|
| **Chức năng** | Kiểm tra user hiện tại có được đánh giá sân không (đã check-in, chưa đánh giá, không phải chủ sân) |
| **Mục đích** | Kiểm tra user hiện tại có được đánh giá sân không (đã check-in, chưa đánh giá, không phải chủ sân). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: FacilityReviewEligibilityResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| canReview | bool | |
| reason | string? | |
| existingReviewId | Guid (uuid)? | Review hiện có của user tại sân này (nếu đã đánh giá) để FE chuyển sang chế độ sửa |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 14.2. Tạo đánh giá sân (1-5 sao, nội dung tối đa 1000 ký tự)

| **Endpoint** | **POST /api/v1/facility-reviews** |
|---|---|
| **Chức năng** | Tạo đánh giá sân (1-5 sao, nội dung tối đa 1000 ký tự) |
| **Mục đích** | Tạo đánh giá sân (1-5 sao, nội dung tối đa 1000 ký tự). Mỗi user chỉ có 1 đánh giá cho mỗi sân. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateFacilityReviewRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Có | |
| rating | int | Không | từ 1 đến 5 |
| comment | string? | Không | tối đa 1000 ký tự |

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
| **201** | Tạo mới thành công | Cảm ơn bạn đã đánh giá sân! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao phải từ 1 đến 5. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung đánh giá tối đa 1.000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 14.3. Danh sách đánh giá của tôi (có phân trang)

| **Endpoint** | **GET /api/v1/facility-reviews/my-reviews** |
|---|---|
| **Chức năng** | Danh sách đánh giá của tôi (có phân trang) |
| **Mục đích** | Danh sách đánh giá của tôi (có phân trang). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 10 |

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
| **200** | Thành công | Bạn chưa đánh giá sân nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 14.4. Xem chi tiết 1 đánh giá

| **Endpoint** | **GET /api/v1/facility-reviews/{reviewId}** |
|---|---|
| **Chức năng** | Xem chi tiết 1 đánh giá |
| **Mục đích** | Xem chi tiết 1 đánh giá. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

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
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |

## 14.5. Sửa đánh giá của chính mình (gửi field nào thì sửa field đó)

| **Endpoint** | **PUT /api/v1/facility-reviews/{reviewId}** |
|---|---|
| **Chức năng** | Sửa đánh giá của chính mình (gửi field nào thì sửa field đó) |
| **Mục đích** | Sửa đánh giá của chính mình (gửi field nào thì sửa field đó). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reviewId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateFacilityReviewRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| rating | int? | Không | từ 1 đến 5 |
| comment | string? | Không | tối đa 1000 ký tự |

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
| **200** | Thành công | Cập nhật đánh giá thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập số sao hoặc nội dung cần sửa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số sao phải từ 1 đến 5. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung đánh giá tối đa 1.000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể sửa đánh giá của chính mình. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |

## 14.6. Xóa đánh giá (chủ review hoặc Admin gỡ đánh giá vi phạm)

| **Endpoint** | **DELETE /api/v1/facility-reviews/{reviewId}** |
|---|---|
| **Chức năng** | Xóa đánh giá (chủ review hoặc Admin gỡ đánh giá vi phạm) |
| **Mục đích** | Xóa đánh giá (chủ review hoặc Admin gỡ đánh giá vi phạm). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **200** | Thành công | Đã xóa đánh giá. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể xóa đánh giá của chính mình. |
| **404** | Không tìm thấy | Không tìm thấy đánh giá. |
