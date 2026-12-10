# 25. Khiếu nại / báo cáo

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/reports/reasons | Lấy danh sách các lý do báo cáo / khiếu nại mẫu (có thể lọc theo targetType |
| POST | /api/v1/reports | Người chơi gửi đơn báo cáo / khiếu nại mới (đơn đặt sân, cụm sân, người chơi khác hoặc bài viết cộng đồng) |
| GET | /api/v1/reports/my-reports | Xem danh sách các đơn báo cáo / khiếu nại do chính mình đã gửi |
| GET | /api/v1/reports/{reportId} | Xem chi tiết một đơn báo cáo / khiếu nại (bao gồm tiến độ xử lý, giải trình của chủ sân và kết luận của Admin) |
| PUT | /api/v1/reports/{reportId} | Cập nhật nội dung mô tả, hình ảnh bằng chứng hoặc mức hoàn tiền mong muốn (chỉ khi đơn đang ở trạng thái PENDING) |
| POST | /api/v1/reports/{reportId}/withdraw | Người chơi chủ động rút lại đơn khiếu nại (khi đã tự thương lượng / giải quyết xong với chủ sân) |
| GET | /api/v1/reports/owner | \[CourtOwner\] Xem danh sách các đơn khiếu nại / báo cáo của khách tại các cụm sân thuộc sở hữu của mình (hỗ trợ lọc th… |
| GET | /api/v1/reports/owner/{reportId} | \[CourtOwner\] Xem chi tiết một đơn khiếu nại gửi tới cụm sân của mình |
| POST | /api/v1/reports/owner/{reportId}/respond | \[CourtOwner\] Chủ sân gửi nội dung giải trình và đính kèm hình ảnh bằng chứng đối với khiếu nại của khách (chuyển trạn… |
| POST | /api/v1/reports/owner/{reportId}/accept-refund | \[CourtOwner\] Chủ sân chủ động đồng ý giải quyết khiếu nại và hoàn tiền ngay cho khách (không cần chờ Admin phân xử) |
| GET | /api/v1/reports/admin | \[Admin\] Xem và tra cứu toàn bộ đơn khiếu nại / báo cáo trên toàn hệ thống (hỗ trợ lọc theo FacilityId, OwnerId, Repor… |
| GET | /api/v1/reports/admin/statistics | \[Admin\] Thống kê tổng quan khiếu nại toàn sàn (tỷ lệ giải quyết, tổng tiền hoàn trả do tranh chấp, thống kê theo lý d… |
| GET | /api/v1/reports/admin/{reportId} | \[Admin\] Xem chi tiết đầy đủ một đơn khiếu nại bất kỳ trên hệ thống |
| POST | /api/v1/reports/admin/{reportId}/resolve | \[Admin\] Ra phán quyết giải quyết khiếu nại/báo cáo (REFUND |

## 25.1. Lấy danh sách các lý do báo cáo / khiếu nại mẫu (có thể lọc theo targetType

| **Endpoint** | **GET /api/v1/reports/reasons** |
|---|---|
| **Chức năng** | Lấy danh sách các lý do báo cáo / khiếu nại mẫu (có thể lọc theo targetType |
| **Mục đích** | Lấy danh sách các lý do báo cáo / khiếu nại mẫu (có thể lọc theo targetType: BOOKING, FACILITY, USER, COMMUNITY_POST). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| targetType | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Report reasons retrieved successfully. |

## 25.2. Người chơi gửi đơn báo cáo / khiếu nại mới (đơn đặt sân, cụm sân, người chơi khác hoặc bài viết cộng đồng)

| **Endpoint** | **POST /api/v1/reports** |
|---|---|
| **Chức năng** | Người chơi gửi đơn báo cáo / khiếu nại mới (đơn đặt sân, cụm sân, người chơi khác hoặc bài viết cộng đồng) |
| **Mục đích** | Người chơi gửi đơn báo cáo / khiếu nại mới (đơn đặt sân, cụm sân, người chơi khác hoặc bài viết cộng đồng). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| targetType | string | Không | Loại đối tượng bị báo cáo/khiếu nại: BOOKING, FACILITY, USER, COMMUNITY_POST. Mặc định là BOOKING. |
| bookingId | Guid (uuid)? | Không | ID đơn đặt sân (Bắt buộc nếu TargetType = BOOKING). |
| facilityId | Guid (uuid)? | Không | ID cụm sân (Tự động suy ra từ BookingId nếu TargetType = BOOKING, hoặc truyền trực tiếp nếu TargetType = FACILITY). |
| targetUserId | Guid (uuid)? | Không | ID người dùng bị báo cáo (Bắt buộc nếu TargetType = USER). |
| targetObjectId | Guid (uuid)? | Không | ID đối tượng khác (ví dụ CommunityPostId nếu TargetType = COMMUNITY_POST). |
| reason | string | Không | Mã lý do hoặc tiêu đề lý do báo cáo (VD: FACILITY_CLOSED, DOUBLE_BOOKING_OFFLINE, POOR_COURT_CONDITION, WRONG_DESCRIPTION, OWNER_BAD_ATTITUDE, NO_SHOW, TOXIC_BEHAVIOR, SPAM_CONTENT, OTHER). |
| description | string | Không | Mô tả chi tiết sự việc từ phía người báo cáo. |
| evidenceImageUrls | List\<string\>? | Không | Danh sách link ảnh/bằng chứng đính kèm (nếu có). |
| requestedRefundPercentage | int? | Không | Mức phần trăm hoàn tiền mong muốn (0 - 100), áp dụng khi khiếu nại đơn đặt sân (TargetType = BOOKING). |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Report detail retrieved successfully. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn hoặc nhập lý do báo cáo (Reason). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập mô tả chi tiết sự việc (Description). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | TargetType không hợp lệ. Các giá trị hỗ trợ: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | BookingId là bắt buộc khi khiếu nại đơn đặt sân (TargetType = BOOKING). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đã có một đơn khiếu nại đang chờ xử lý cho đơn đặt sân này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | RequestedRefundPercentage phải nằm trong khoảng từ 0 đến 100. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | FacilityId là bắt buộc khi báo cáo cụm sân (TargetType = FACILITY). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | TargetUserId là bắt buộc khi báo cáo người chơi (TargetType = USER). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn không thể tự báo cáo chính mình. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | TargetObjectId (CommunityPostId) là bắt buộc khi báo cáo bài viết cộng đồng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể khiếu nại đơn đặt sân mà bạn là người đặt (Host) hoặc thành viên tham gia (Participant). |
| **403** | Không có quyền | Bạn không có quyền xem chi tiết đơn khiếu nại này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân (Booking not found). |
| **404** | Không tìm thấy | Không tìm thấy cụm sân (Facility not found). |
| **404** | Không tìm thấy | Không tìm thấy người dùng bị báo cáo (Target user not found). |
| **404** | Không tìm thấy | Không tìm thấy bài viết cộng đồng (Community post not found). |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại (Report not found). |

## 25.3. Xem danh sách các đơn báo cáo / khiếu nại do chính mình đã gửi

| **Endpoint** | **GET /api/v1/reports/my-reports** |
|---|---|
| **Chức năng** | Xem danh sách các đơn báo cáo / khiếu nại do chính mình đã gửi |
| **Mục đích** | Xem danh sách các đơn báo cáo / khiếu nại do chính mình đã gửi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |
| targetType | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ ReportSummaryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | My reports retrieved successfully. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 25.4. Xem chi tiết một đơn báo cáo / khiếu nại (bao gồm tiến độ xử lý, giải trình của chủ sân và kết luận của Admin)

| **Endpoint** | **GET /api/v1/reports/{reportId}** |
|---|---|
| **Chức năng** | Xem chi tiết một đơn báo cáo / khiếu nại (bao gồm tiến độ xử lý, giải trình của chủ sân và kết luận của Admin) |
| **Mục đích** | Xem chi tiết một đơn báo cáo / khiếu nại (bao gồm tiến độ xử lý, giải trình của chủ sân và kết luận của Admin). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Report detail retrieved successfully. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem chi tiết đơn khiếu nại này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại (Report not found). |

## 25.5. Cập nhật nội dung mô tả, hình ảnh bằng chứng hoặc mức hoàn tiền mong muốn (chỉ khi đơn đang ở trạng thái PENDING)

| **Endpoint** | **PUT /api/v1/reports/{reportId}** |
|---|---|
| **Chức năng** | Cập nhật nội dung mô tả, hình ảnh bằng chứng hoặc mức hoàn tiền mong muốn (chỉ khi đơn đang ở trạng thái PENDING) |
| **Mục đích** | Cập nhật nội dung mô tả, hình ảnh bằng chứng hoặc mức hoàn tiền mong muốn (chỉ khi đơn đang ở trạng thái PENDING). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |
| description | string? | Không | |
| evidenceImageUrls | List\<string\>? | Không | |
| requestedRefundPercentage | int? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Report detail retrieved successfully. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ có thể chỉnh sửa đơn báo cáo khi đang ở trạng thái PENDING (Trạng thái hiện tại: {Status}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | RequestedRefundPercentage phải nằm trong khoảng từ 0 đến 100. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể chỉnh sửa đơn báo cáo do chính mình tạo. |
| **403** | Không có quyền | Bạn không có quyền xem chi tiết đơn khiếu nại này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại (Report not found). |

## 25.6. Người chơi chủ động rút lại đơn khiếu nại (khi đã tự thương lượng / giải quyết xong với chủ sân)

| **Endpoint** | **POST /api/v1/reports/{reportId}/withdraw** |
|---|---|
| **Chức năng** | Người chơi chủ động rút lại đơn khiếu nại (khi đã tự thương lượng / giải quyết xong với chủ sân) |
| **Mục đích** | Người chơi chủ động rút lại đơn khiếu nại (khi đã tự thương lượng / giải quyết xong với chủ sân). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Body (JSON) — WithdrawReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| note | string? | Không | Ghi chú lý do rút đơn khiếu nại (VD: Đã tự thỏa thuận đền bù với chủ sân). |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã rút đơn khiếu nại thành công (WITHDRAWN). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể rút đơn khiếu nại ở trạng thái {Status}. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể rút đơn báo cáo do chính mình tạo. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |

## 25.7. \[CourtOwner\] Xem danh sách các đơn khiếu nại / báo cáo của khách tại các cụm sân thuộc sở hữu của mình (hỗ trợ lọc th…

| **Endpoint** | **GET /api/v1/reports/owner** |
|---|---|
| **Chức năng** | \[CourtOwner\] Xem danh sách các đơn khiếu nại / báo cáo của khách tại các cụm sân thuộc sở hữu của mình (hỗ trợ lọc th… |
| **Mục đích** | \[CourtOwner\] Xem danh sách các đơn khiếu nại / báo cáo của khách tại các cụm sân thuộc sở hữu của mình (hỗ trợ lọc theo FacilityId, CourtId, Status, TargetType, Từ khóa). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | Lọc theo một cụm sân cụ thể của chủ sân (nếu để trống sẽ lấy toàn bộ cụm sân thuộc sở hữu của chủ sân). |
| courtId | Query | Guid (uuid)? | Không | Lọc theo một sân cụ thể (CourtId). |
| status | Query | string? | Không | Lọc theo trạng thái đơn khiếu nại (PENDING, OWNER_RESPONDED, RESOLVED_REFUNDED, RESOLVED_NO_REFUND, REJECTED, WITHDRAWN). |
| targetType | Query | string? | Không | Lọc theo loại khiếu nại (BOOKING, FACILITY). |
| fromDate | Query | DateTimeOffset? | Không | Lọc từ ngày tạo khiếu nại. |
| toDate | Query | DateTimeOffset? | Không | Lọc đến ngày tạo khiếu nại. |
| searchKeyword | Query | string? | Không | Tìm kiếm theo tên/SĐT/Email người gửi, mã lý do hoặc nội dung mô tả khiếu nại. |
| pageIndex | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerReportListResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalCount | int | |
| pendingCount | int | |
| ownerRespondedCount | int | |
| resolvedRefundedCount | int | |
| resolvedNoRefundCount | int | |
| rejectedOrWithdrawnCount | int | |
| pageIndex | int | |
| pageSize | int | |
| items | List\<ReportDetailResponse\> | Cấu trúc: xem Phụ lục ReportDetailResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Danh sách khiếu nại/báo cáo tại cụm sân của bạn đã được tải thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái lọc không hợp lệ. Hỗ trợ: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | TargetType không hợp lệ. Hỗ trợ: {danh sách giá trị hợp lệ} |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 25.8. \[CourtOwner\] Xem chi tiết một đơn khiếu nại gửi tới cụm sân của mình

| **Endpoint** | **GET /api/v1/reports/owner/{reportId}** |
|---|---|
| **Chức năng** | \[CourtOwner\] Xem chi tiết một đơn khiếu nại gửi tới cụm sân của mình |
| **Mục đích** | \[CourtOwner\] Xem chi tiết một đơn khiếu nại gửi tới cụm sân của mình. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chi tiết đơn khiếu nại đã được tải thành công. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Đơn khiếu nại này không thuộc cụm sân do bạn quản lý. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |

## 25.9. \[CourtOwner\] Chủ sân gửi nội dung giải trình và đính kèm hình ảnh bằng chứng đối với khiếu nại của khách (chuyển trạn…

| **Endpoint** | **POST /api/v1/reports/owner/{reportId}/respond** |
|---|---|
| **Chức năng** | \[CourtOwner\] Chủ sân gửi nội dung giải trình và đính kèm hình ảnh bằng chứng đối với khiếu nại của khách (chuyển trạn… |
| **Mục đích** | \[CourtOwner\] Chủ sân gửi nội dung giải trình và đính kèm hình ảnh bằng chứng đối với khiếu nại của khách (chuyển trạng thái sang OWNER_RESPONDED để Admin xem xét). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Body (JSON) — OwnerRespondReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| ownerResponse | string | Không | Nội dung giải trình / phản hồi của chủ sân đối với khiếu nại của khách. |
| ownerEvidenceUrls | List\<string\>? | Không | Danh sách link hình ảnh / bằng chứng từ phía chủ sân (VD: ảnh camera sân mở cửa, biên nhận,...). |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chi tiết đơn khiếu nại đã được tải thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập nội dung phản hồi / giải trình của chủ sân (OwnerResponse). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ có thể gửi hoặc cập nhật giải trình khi đơn đang ở trạng thái PENDING hoặc OWNER_RESPONDED (Trạng thái hiện tại: {Status}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền gửi giải trình cho đơn khiếu nại không thuộc cụm sân của mình. |
| **403** | Không có quyền | Đơn khiếu nại này không thuộc cụm sân do bạn quản lý. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |

## 25.10. \[CourtOwner\] Chủ sân chủ động đồng ý giải quyết khiếu nại và hoàn tiền ngay cho khách (không cần chờ Admin phân xử)

| **Endpoint** | **POST /api/v1/reports/owner/{reportId}/accept-refund** |
|---|---|
| **Chức năng** | \[CourtOwner\] Chủ sân chủ động đồng ý giải quyết khiếu nại và hoàn tiền ngay cho khách (không cần chờ Admin phân xử) |
| **Mục đích** | \[CourtOwner\] Chủ sân chủ động đồng ý giải quyết khiếu nại và hoàn tiền ngay cho khách (không cần chờ Admin phân xử). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Body (JSON) — OwnerAcceptRefundReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| ownerResponse | string? | Không | Lời nhắn / phản hồi giải trình của chủ sân gửi cho khách khi đồng ý hoàn tiền. |
| ownerEvidenceUrls | List\<string\>? | Không | Danh sách link ảnh minh chứng đính kèm (nếu có). |
| refundPercentage | int? | Không | Mức phần trăm hoàn tiền chủ sân đồng ý hoàn trả (1 - 100). Nếu để trống, mặc định hoàn theo mức khách yêu cầu (RequestedRefundPercentage) hoặc 100%. |
| lockSlotForMaintenance | bool | Không | Nếu true và ca sân bị sự cố kỹ thuật (hỏng đèn, ngập sân...), khóa luôn ca sân đó sang trạng thái Maintenance. |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã chấp thuận khiếu nại và hoàn {refundPct}% ({refundedAmount}đ) về ví khách hàng thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn khiếu nại này đã được giải quyết hoặc đóng (Trạng thái hiện tại: {Status}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chức năng đồng ý hoàn tiền chỉ áp dụng cho khiếu nại gắn với đơn đặt sân (TargetType = BOOKING). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mức phần trăm hoàn tiền (RefundPercentage) phải nằm trong khoảng từ 1 đến 100. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xử lý đơn khiếu nại không thuộc cụm sân của mình. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống khi xử lý hoàn tiền khiếu nại: {…} |

## 25.11. \[Admin\] Xem và tra cứu toàn bộ đơn khiếu nại / báo cáo trên toàn hệ thống (hỗ trợ lọc theo FacilityId, OwnerId, Repor…

| **Endpoint** | **GET /api/v1/reports/admin** |
|---|---|
| **Chức năng** | \[Admin\] Xem và tra cứu toàn bộ đơn khiếu nại / báo cáo trên toàn hệ thống (hỗ trợ lọc theo FacilityId, OwnerId, Repor… |
| **Mục đích** | \[Admin\] Xem và tra cứu toàn bộ đơn khiếu nại / báo cáo trên toàn hệ thống (hỗ trợ lọc theo FacilityId, OwnerId, ReporterId, TargetUserId, Status, TargetType, HasOwnerResponded, Từ khóa). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| ownerId | Query | Guid (uuid)? | Không | |
| reporterId | Query | Guid (uuid)? | Không | |
| targetUserId | Query | Guid (uuid)? | Không | |
| status | Query | string? | Không | |
| targetType | Query | string? | Không | |
| hasOwnerResponded | Query | bool? | Không | |
| fromDate | Query | DateTimeOffset? | Không | |
| toDate | Query | DateTimeOffset? | Không | |
| searchKeyword | Query | string? | Không | |
| pageIndex | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminReportListResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalCount | int | |
| pendingCount | int | |
| ownerRespondedCount | int | |
| resolvedRefundedCount | int | |
| resolvedNoRefundCount | int | |
| rejectedCount | int | |
| withdrawnCount | int | |
| totalRefundedAmount | decimal | |
| pageIndex | int | |
| pageSize | int | |
| items | List\<ReportDetailResponse\> | Cấu trúc: xem Phụ lục ReportDetailResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Danh sách toàn bộ đơn khiếu nại/báo cáo hệ thống đã được tải thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái lọc không hợp lệ. Hỗ trợ: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | TargetType không hợp lệ. Hỗ trợ: {danh sách giá trị hợp lệ} |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 25.12. \[Admin\] Thống kê tổng quan khiếu nại toàn sàn (tỷ lệ giải quyết, tổng tiền hoàn trả do tranh chấp, thống kê theo lý d…

| **Endpoint** | **GET /api/v1/reports/admin/statistics** |
|---|---|
| **Chức năng** | \[Admin\] Thống kê tổng quan khiếu nại toàn sàn (tỷ lệ giải quyết, tổng tiền hoàn trả do tranh chấp, thống kê theo lý d… |
| **Mục đích** | \[Admin\] Thống kê tổng quan khiếu nại toàn sàn (tỷ lệ giải quyết, tổng tiền hoàn trả do tranh chấp, thống kê theo lý do & Top cụm sân bị khiếu nại nhiều nhất). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| fromDate | Query | DateTimeOffset? | Không | |
| toDate | Query | DateTimeOffset? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminReportStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalReports | int | |
| pendingReports | int | |
| ownerRespondedReports | int | |
| resolvedRefundedReports | int | |
| resolvedNoRefundReports | int | |
| rejectedReports | int | |
| withdrawnReports | int | |
| resolutionRatePercent | decimal | |
| totalDisputeRefundAmount | decimal | |
| byTargetType | List\<ReportTargetTypeCountDto\> | Cấu trúc: xem Phụ lục ReportTargetTypeCountDto |
| byReason | List\<ReportReasonCountDto\> | Cấu trúc: xem Phụ lục ReportReasonCountDto |
| topReportedFacilities | List\<TopReportedFacilityDto\> | Cấu trúc: xem Phụ lục TopReportedFacilityDto |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Thống kê khiếu nại/báo cáo toàn hệ thống đã được tải thành công. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 25.13. \[Admin\] Xem chi tiết đầy đủ một đơn khiếu nại bất kỳ trên hệ thống

| **Endpoint** | **GET /api/v1/reports/admin/{reportId}** |
|---|---|
| **Chức năng** | \[Admin\] Xem chi tiết đầy đủ một đơn khiếu nại bất kỳ trên hệ thống |
| **Mục đích** | \[Admin\] Xem chi tiết đầy đủ một đơn khiếu nại bất kỳ trên hệ thống. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: ReportDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| reporterId | Guid (uuid) | |
| reporterName | string | |
| targetType | string | |
| bookingId | Guid (uuid)? | |
| facilityId | Guid (uuid)? | |
| facilityName | string? | |
| courtName | string? | |
| bookingStartTime | DateTimeOffset? | |
| bookingEndTime | DateTimeOffset? | |
| bookingTotalAmount | decimal? | |
| targetUserId | Guid (uuid)? | |
| targetUserName | string? | |
| targetObjectId | Guid (uuid)? | |
| reason | string | |
| description | string | |
| evidenceImageUrls | List\<string\> | |
| requestedRefundPercentage | int? | |
| status | string | |
| hasOwnerResponded | bool | |
| appliedRefundPercentage | int? | |
| refundedAmount | decimal? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| reporterEmail | string? | |
| reporterPhone | string? | |
| bookingStatus | string? | |
| facilityAddress | string? | |
| ownerResponse | string? | |
| ownerEvidenceUrls | List\<string\> | |
| ownerRespondedAt | DateTimeOffset? | |
| adminNote | string? | |
| resolvedByAdminId | Guid (uuid)? | |
| resolvedByAdminName | string? | |
| resolvedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chi tiết đơn khiếu nại đã được tải thành công. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |

## 25.14. \[Admin\] Ra phán quyết giải quyết khiếu nại/báo cáo (REFUND

| **Endpoint** | **POST /api/v1/reports/admin/{reportId}/resolve** |
|---|---|
| **Chức năng** | \[Admin\] Ra phán quyết giải quyết khiếu nại/báo cáo (REFUND |
| **Mục đích** | \[Admin\] Ra phán quyết giải quyết khiếu nại/báo cáo (REFUND: Hoàn tiền tự động về ví khách theo %, RESOLVE_NO_REFUND: Xử lý vi phạm / trừ điểm FairPlay / xóa bài viết không hoàn tiền, REJECT: Bác bỏ khiếu nại). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| reportId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdminResolveReportRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| decision | string | Không | Phán quyết của Admin: "REFUND" (Chấp thuận hoàn tiền cho đơn đặt sân), "RESOLVE_NO_REFUND" (Chấp thuận báo cáo & xử lý vi phạm nhưng không hoàn tiền), hoặc "REJECT" (Bác bỏ khiếu nại). |
| adminNote | string | Không | Ghi chú / Kết luận phân xử của Admin. |
| refundPercentage | int? | Không | Phần trăm hoàn tiền (0 - 100) khi Decision = "REFUND". Nếu để trống sẽ lấy theo mức RequestedRefundPercentage hoặc 100%. |
| lockSlotForMaintenance | bool | Không | Nếu true (khi xử lý khiếu nại BOOKING), khóa ca sân sang trạng thái Maintenance. |
| deductTargetUserFairPlayPoints | decimal? | Không | Số điểm FairPlay muốn trừ của người bị báo cáo (VD: trừ 5 hoặc 10 điểm khi bùng kèo / hành vi xấu, áp dụng khi có TargetUserId). |
| deleteCommunityPost | bool | Không | Nếu true và TargetType = COMMUNITY_POST, tự động xóa mềm (IsDeleted = true) bài viết cộng đồng vi phạm. |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Admin đã phân xử đơn khiếu nại thành công (Trạng thái: {Status}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập kết luận / ghi chú phân xử của Admin (AdminNote). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Decision không hợp lệ. Chỉ hỗ trợ: REFUND, RESOLVE_NO_REFUND, REJECT. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn khiếu nại này đã được giải quyết hoặc đã đóng trước đó (Trạng thái hiện tại: {Status}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Phán quyết REFUND (hoàn tiền) chỉ áp dụng cho khiếu nại gắn với đơn đặt sân (TargetType = BOOKING). Với các báo cáo khác vui lòng chọn RESOLVE_NO_REFUND hoặc REJECT. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | RefundPercentage phải nằm trong khoảng từ 1 đến 100 khi chọn Decision = REFUND. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn báo cáo/khiếu nại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống khi Admin xử lý khiếu nại: {…} |
