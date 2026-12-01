# 11. Đặt sân

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/bookings | Đặt sân |
| POST | /api/v1/bookings/{bookingId}/pay-remaining | Người tạo đơn chia tiền trả nốt phần của những người chưa góp để xác nhận đơn ngay (những người chưa góp được bỏ khỏi… |
| POST | /api/v1/bookings/{bookingId}/join | Người được mời trả phần của mình cho đơn chia tiền (tiền tạm giữ trong ví của chính họ tới khi chơi xong) |
| POST | /api/v1/bookings/{bookingId}/participants | Chủ đơn mời thêm người chơi vào đơn đặt sân |
| GET | /api/v1/bookings/{bookingId}/qr-ticket | Lấy vé QR check-in của đơn đặt sân |
| GET | /api/v1/bookings/my-bookings | Danh sách đơn đặt sân của tôi (lọc theo trạng thái PENDING / PAID / CHECKED_IN / CANCELLED) |
| GET | /api/v1/bookings/upcoming | Các đơn đặt sân sắp tới của tôi |
| GET | /api/v1/bookings/{bookingId} | Chi tiết một đơn đặt sân của tôi |
| GET | /api/v1/bookings/cancellation-reasons | Danh sách lý do hủy đặt sân có sẵn để chọn |
| POST | /api/v1/bookings/{bookingId}/cancel | Người đặt hủy đơn |
| GET | /api/v1/bookings/owner | Chủ sân xem danh sách đơn đặt sân tại các cơ sở của mình (lọc, phân trang) |
| GET | /api/v1/bookings/owner/{bookingId} | Chủ sân xem chi tiết một đơn đặt sân |
| POST | /api/v1/bookings/owner/walk-in | Chủ sân tạo đơn khách vãng lai (thu tiền tại quầy) |
| POST | /api/v1/bookings/owner/{bookingId}/cancel | Chủ sân hủy đơn đặt sân (hoàn tiền cho người đặt) kèm lý do |
| POST | /api/v1/bookings/owner/{bookingId}/check-in | Chủ sân check-in thủ công cho đơn đặt sân |
| GET | /api/v1/bookings/admin | Admin xem toàn bộ đơn đặt sân (lọc, phân trang) |
| GET | /api/v1/bookings/admin/statistics | Admin thống kê đặt sân theo khoảng thời gian |
| GET | /api/v1/bookings/admin/{bookingId} | Admin xem chi tiết một đơn đặt sân |
| POST | /api/v1/bookings/admin/{bookingId}/cancel | Admin hủy đơn đặt sân kèm lý do (hoàn tiền cho người đặt) |

## 11.1. Đặt sân

| **Endpoint** | **POST /api/v1/bookings** |
|---|---|
| **Chức năng** | Đặt sân |
| **Mục đích** | Đặt sân: 1 hoặc nhiều ca liên tiếp, trả toàn bộ hoặc chia tiền với bạn bè (mỗi người góp trong 30 phút). Tiền bị tạm giữ trong ví người trả tới khi chơi xong. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateBookingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtSlotId | Guid (uuid)? | Không | ID của ca sân bắt đầu (dùng khi đặt 1 ca hoặc đặt N ca liên tiếp từ ca này). |
| numberOfSlots | int | Không | Số lượng ca liên tiếp muốn đặt (mỗi ca 1 tiếng). Mặc định = 1. Ví dụ: Chọn ca 17:00-18:00 và NumberOfSlots = 3 -\> hệ thống tự động đặt 3 ca liên tiếp (17:00-20:00). |
| courtSlotIds | List\<Guid (uuid)\>? | Không | Danh sách các CourtSlotId cụ thể (dùng khi chọn nhiều ca rời nhau trong ngày hoặc đặt nhiều ngày trong tuần). |
| totalAmount | decimal? | Không | \[Ignored for security\] Hệ thống tự tính tổng tiền từ giá gốc của CourtSlot trong DB để chống giả mạo giá. Giữ lại trường này (optional) để tương thích ngược với FE cũ. |
| isSplitPayment | bool | Không | |
| participantIds | List\<Guid (uuid)\>? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã giữ chỗ {slotText}. Bạn đã trả {hostTotal}đ; đơn được xác nhận khi {Count} người còn lại góp đủ trước {thời gian}. |
| **201** | Tạo mới thành công | Đặt sân thành công! Đã thanh toán {grandTotalAmount}đ. |
| **201** | Tạo mới thành công | Đặt thành công {Count} ca sân! Tổng thanh toán: {grandTotalAmount}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu đặt sân không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân ({slot} - {slot} ngày {slot}) đã qua giờ bắt đầu, không thể đặt |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân ({slot} - {slot} ngày {slot}) đã có người đặt hoặc đang bảo trì |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giá ca sân trong hệ thống không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Một hoặc nhiều người chơi được mời góp tiền không tồn tại hoặc tài khoản đang bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư không đủ để trả phần của bạn ({hostTotal}đ, số dư hiện tại {Balance}đ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư không đủ để thanh toán {Count} ca sân (Cần {grandTotalAmount}đ, số dư hiện tại {Balance}đ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ (cần {amount}đ, hiện có {Balance}đ) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số lượng ca liên tiếp tối đa trong 1 lần đặt là 24 ca |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 ca sân (courtSlotId hoặc courtSlotIds) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không đủ {effectiveSlots} ca liên tiếp từ khung giờ {thời gian} (chỉ còn {Count} ca được tạo trên sân này) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Các ca từ {thời gian} không liên tiếp nhau (bị ngắt quãng giữa {consecutiveSlots} và {consecutiveSlots}) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy ca sân ({slotId}) |
| **404** | Không tìm thấy | Không tìm thấy ca sân ({seedId}) |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |

## 11.2. Người tạo đơn chia tiền trả nốt phần của những người chưa góp để xác nhận đơn ngay (những người chưa góp được bỏ khỏi…

| **Endpoint** | **POST /api/v1/bookings/{bookingId}/pay-remaining** |
|---|---|
| **Chức năng** | Người tạo đơn chia tiền trả nốt phần của những người chưa góp để xác nhận đơn ngay (những người chưa góp được bỏ khỏi… |
| **Mục đích** | Người tạo đơn chia tiền trả nốt phần của những người chưa góp để xác nhận đơn ngay (những người chưa góp được bỏ khỏi đơn). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã trả thêm {amount}đ, đơn đặt sân đã được xác nhận |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn không ở trạng thái chờ góp tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ (cần {amount}đ, hiện có {Balance}đ) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ người tạo đơn mới được trả thay |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Thanh toán thất bại, vui lòng thử lại sau |

## 11.3. Người được mời trả phần của mình cho đơn chia tiền (tiền tạm giữ trong ví của chính họ tới khi chơi xong)

| **Endpoint** | **POST /api/v1/bookings/{bookingId}/join** |
|---|---|
| **Chức năng** | Người được mời trả phần của mình cho đơn chia tiền (tiền tạm giữ trong ví của chính họ tới khi chơi xong) |
| **Mục đích** | Người được mời trả phần của mình cho đơn chia tiền (tiền tạm giữ trong ví của chính họ tới khi chơi xong). Đủ người trả thì đơn được xác nhận; quá hạn 30 phút mà chưa đủ thì đơn tự hủy và hoàn tiền. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Góp tiền thành công. Mọi người đã góp đủ, đơn đặt sân đã được xác nhận |
| **200** | Thành công | Góp tiền thành công. Còn {remaining} người chưa góp |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân này đã bị hủy, không thể góp tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân đã được xác nhận, không cần góp thêm |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đã quá hạn góp tiền, đơn sẽ tự hủy |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không tìm thấy yêu cầu góp tiền hoặc bạn đã trả rồi |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ (cần {amount}đ, hiện có {Balance}đ) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Góp tiền thất bại, vui lòng thử lại sau |

## 11.4. Chủ đơn mời thêm người chơi vào đơn đặt sân

| **Endpoint** | **POST /api/v1/bookings/{bookingId}/participants** |
|---|---|
| **Chức năng** | Chủ đơn mời thêm người chơi vào đơn đặt sân |
| **Mục đích** | Chủ đơn mời thêm người chơi vào đơn đặt sân. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Body (JSON) — AddBookingParticipantsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| participantIds | List\<Guid (uuid)\> | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã thêm {Count} người bạn vào đơn và cập nhật mức chia tiền ({perFriend}đ/người) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 người bạn để mời vào đơn đặt sân |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ mời thêm người góp tiền khi đơn chia tiền đang chờ góp |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đã quá hạn góp tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể chia lại tiền vì đã có thành viên góp tiền |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tất cả người chơi được chọn đều đã có trong danh sách tham gia |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Một hoặc nhiều tài khoản được mời không tồn tại hoặc đã bị khóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ người tạo đơn (Host) mới có quyền mời thêm bạn bè |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Thêm người góp tiền thất bại, vui lòng thử lại sau |

## 11.5. Lấy vé QR check-in của đơn đặt sân

| **Endpoint** | **GET /api/v1/bookings/{bookingId}/qr-ticket** |
|---|---|
| **Chức năng** | Lấy vé QR check-in của đơn đặt sân |
| **Mục đích** | Lấy vé QR check-in của đơn đặt sân. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: string

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân đã bị hủy, không thể lấy vé QR |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn chia tiền chưa góp đủ, vé QR sẽ có khi mọi người trả đủ |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có tên trong danh sách tham gia đơn đặt sân này |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |

## 11.6. Danh sách đơn đặt sân của tôi (lọc theo trạng thái PENDING / PAID / CHECKED_IN / CANCELLED)

| **Endpoint** | **GET /api/v1/bookings/my-bookings** |
|---|---|
| **Chức năng** | Danh sách đơn đặt sân của tôi (lọc theo trạng thái PENDING / PAID / CHECKED_IN / CANCELLED) |
| **Mục đích** | Danh sách đơn đặt sân của tôi (lọc theo trạng thái PENDING / PAID / CHECKED_IN / CANCELLED). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ BookingSummaryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| myRole | string | "Host" nếu mình là người đặt, "Participant" nếu được bạn bè mời. |
| bookingStatus | string | |
| facilityName | string | |
| facilityAddress | string? | |
| courtName | string | |
| sportName | string? | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| myAmount | decimal | Số tiền phần của mình trong đơn. |
| myPaymentStatus | string | |
| participantCount | int | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa có đơn đặt sân nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái không hợp lệ. Hỗ trợ: PENDING, PAID, CHECKED_IN, CANCELLED |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 11.7. Các đơn đặt sân sắp tới của tôi

| **Endpoint** | **GET /api/v1/bookings/upcoming** |
|---|---|
| **Chức năng** | Các đơn đặt sân sắp tới của tôi |
| **Mục đích** | Các đơn đặt sân sắp tới của tôi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ BookingSummaryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| myRole | string | "Host" nếu mình là người đặt, "Participant" nếu được bạn bè mời. |
| bookingStatus | string | |
| facilityName | string | |
| facilityAddress | string? | |
| courtName | string | |
| sportName | string? | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| myAmount | decimal | Số tiền phần của mình trong đơn. |
| myPaymentStatus | string | |
| participantCount | int | |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn không có lịch đặt sân nào sắp tới |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 11.8. Chi tiết một đơn đặt sân của tôi

| **Endpoint** | **GET /api/v1/bookings/{bookingId}** |
|---|---|
| **Chức năng** | Chi tiết một đơn đặt sân của tôi |
| **Mục đích** | Chi tiết một đơn đặt sân của tôi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BookingDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| bookingStatus | string | |
| myRole | string | |
| isWalkIn | bool | |
| customerNote | string? | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostPhone | string? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportName | string? | |
| courtSlotId | Guid (uuid) | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| paidAmount | decimal | |
| pendingAmount | decimal | |
| createdAt | DateTimeOffset | |
| participants | List\<BookingParticipantResponse\> | Cấu trúc: xem Phụ lục BookingParticipantResponse |
| cancellation | BookingCancellationInfo? | Cấu trúc: xem Phụ lục BookingCancellationInfo |
| lfg | BookingLfgInfo? | Kèo LFG gắn với đơn đặt sân này (null nếu đơn không dùng để ghép kèo). Cấu trúc: xem Phụ lục BookingLfgInfo |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem đơn đặt sân này |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |

## 11.9. Danh sách lý do hủy đặt sân có sẵn để chọn

| **Endpoint** | **GET /api/v1/bookings/cancellation-reasons** |
|---|---|
| **Chức năng** | Danh sách lý do hủy đặt sân có sẵn để chọn |
| **Mục đích** | Danh sách lý do hủy đặt sân có sẵn để chọn. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |

## 11.10. Người đặt hủy đơn

| **Endpoint** | **POST /api/v1/bookings/{bookingId}/cancel** |
|---|---|
| **Chức năng** | Người đặt hủy đơn |
| **Mục đích** | Người đặt hủy đơn: hủy trước 24h hoàn 100%, dưới 24h không hoàn; đơn đang gắn kèo LFG phải hủy kèo trước. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Body (JSON) — CancelBookingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reasonCode | int? | Không | |
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy đơn đặt sân vãng lai và mở lại ca sân. |
| **200** | Thành công | Hủy đơn thành công (trước 24h). Hoàn tiền 100%: {refundAmount}đ. |
| **200** | Thành công | Hủy đơn thành công (dưới 24h trước giờ chơi nên không được hoàn tiền). Phí phạt: {penaltyAmount}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân này đã được hủy trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân đã check-in, không thể hủy |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân đang dùng cho kèo LFG. Vui lòng hủy kèo (POST /api/v1/lfgs/{activeLfgId}/cancel) để hoàn tiền cho người tham gia. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ người tạo đơn (Host) mới có quyền hủy đặt sân |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |

## 11.11. Chủ sân xem danh sách đơn đặt sân tại các cơ sở của mình (lọc, phân trang)

| **Endpoint** | **GET /api/v1/bookings/owner** |
|---|---|
| **Chức năng** | Chủ sân xem danh sách đơn đặt sân tại các cơ sở của mình (lọc, phân trang) |
| **Mục đích** | Chủ sân xem danh sách đơn đặt sân tại các cơ sở của mình (lọc, phân trang). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| courtId | Query | Guid (uuid)? | Không | |
| date | Query | DateTime? | Không | |
| dateFrom | Query | DateTime? | Không | |
| dateTo | Query | DateTime? | Không | |
| status | Query | string? | Không | |
| search | Query | string? | Không | |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerBookingListResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalCount | int | |
| page | int | |
| pageSize | int | |
| totalPages | int | |
| totalActiveRevenue | decimal | |
| paidCount | int | |
| checkedInCount | int | |
| cancelledCount | int | |
| items | List\<OwnerBookingSummaryResponse\> | Cấu trúc: xem Phụ lục OwnerBookingSummaryResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không tìm thấy đơn đặt sân nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái lọc không hợp lệ (PENDING, PAID, CHECKED_IN, CANCELLED) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem đơn đặt sân của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |

## 11.12. Chủ sân xem chi tiết một đơn đặt sân

| **Endpoint** | **GET /api/v1/bookings/owner/{bookingId}** |
|---|---|
| **Chức năng** | Chủ sân xem chi tiết một đơn đặt sân |
| **Mục đích** | Chủ sân xem chi tiết một đơn đặt sân. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BookingDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| bookingStatus | string | |
| myRole | string | |
| isWalkIn | bool | |
| customerNote | string? | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostPhone | string? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportName | string? | |
| courtSlotId | Guid (uuid) | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| paidAmount | decimal | |
| pendingAmount | decimal | |
| createdAt | DateTimeOffset | |
| participants | List\<BookingParticipantResponse\> | Cấu trúc: xem Phụ lục BookingParticipantResponse |
| cancellation | BookingCancellationInfo? | Cấu trúc: xem Phụ lục BookingCancellationInfo |
| lfg | BookingLfgInfo? | Kèo LFG gắn với đơn đặt sân này (null nếu đơn không dùng để ghép kèo). Cấu trúc: xem Phụ lục BookingLfgInfo |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem đơn đặt sân này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |

## 11.13. Chủ sân tạo đơn khách vãng lai (thu tiền tại quầy)

| **Endpoint** | **POST /api/v1/bookings/owner/walk-in** |
|---|---|
| **Chức năng** | Chủ sân tạo đơn khách vãng lai (thu tiền tại quầy) |
| **Mục đích** | Chủ sân tạo đơn khách vãng lai (thu tiền tại quầy). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateWalkInBookingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtSlotId | Guid (uuid)? | Không | ID của ca sân bắt đầu (dùng khi đặt 1 ca hoặc đặt N ca liên tiếp từ ca này). |
| numberOfSlots | int | Không | Số lượng ca liên tiếp muốn đặt (mỗi ca 1 tiếng). Mặc định = 1. |
| courtSlotIds | List\<Guid (uuid)\>? | Không | Danh sách các CourtSlotId cụ thể (dùng khi chọn nhiều ca rời nhau hoặc đặt nhiều ngày trong tuần). |
| customerAccountId | Guid (uuid)? | Không | ID tài khoản khách hàng (nếu khách đã có tài khoản trên App). |
| customerName | string? | Không | Tên khách vãng lai (VD: "Anh Nam - Khách vãng lai"). |
| customerPhone | string? | Không | Số điện thoại khách hàng (nếu trùng với tài khoản có sẵn, hệ thống tự động gắn đơn vào tài khoản đó). |
| note | string? | Không | Ghi chú tại quầy (VD: "Đã thu tiền mặt 100%", "Khách đặt qua điện thoại"). |
| autoCheckIn | bool | Không | Nếu = true, đơn đặt sân chuyển thẳng sang CHECKED_IN ngay khi tạo. |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tạo đơn đặt sân vãng lai (Walk-in) thành công cho {Count} ca sân! Tổng tiền tại quầy: {grandTotalAmount}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu đặt sân vãng lai không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân ({slot} - {slot} ngày {slot}) đã có người đặt hoặc đang bảo trì |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số lượng ca liên tiếp tối đa trong 1 lần đặt là 24 ca |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 ca sân (courtSlotId hoặc courtSlotIds) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không đủ {effectiveSlots} ca liên tiếp từ khung giờ {thời gian} (chỉ còn {Count} ca được tạo trên sân này) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Các ca từ {thời gian} không liên tiếp nhau (bị ngắt quãng giữa {consecutiveSlots} và {consecutiveSlots}) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có quyền tạo đơn đặt sân vãng lai (Walk-in) trên các sân thuộc cơ sở của mình |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy ca sân ({slotId}) |
| **404** | Không tìm thấy | Không tìm thấy tài khoản khách hàng được chỉ định |
| **404** | Không tìm thấy | Không tìm thấy ca sân ({seedId}) |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |

## 11.14. Chủ sân hủy đơn đặt sân (hoàn tiền cho người đặt) kèm lý do

| **Endpoint** | **POST /api/v1/bookings/owner/{bookingId}/cancel** |
|---|---|
| **Chức năng** | Chủ sân hủy đơn đặt sân (hoàn tiền cho người đặt) kèm lý do |
| **Mục đích** | Chủ sân hủy đơn đặt sân (hoàn tiền cho người đặt) kèm lý do. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Body (JSON) — OwnerCancelBookingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reasonCode | int? | Không | |
| reason | string? | Không | |
| lockSlotAfterCancel | bool | Không | Nếu = true, sau khi hủy đơn ca sân sẽ chuyển sang trạng thái Locked (Bảo trì) thay vì Available. |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy đơn khách vãng lai tại quầy. {slotStateMsg} |
| **200** | Thành công | Chủ sân hủy đơn thành công. Đã hoàn 100% ({refundAmount}đ) về ví của khách hàng. {slotStateMsg} {…} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân này đã được hủy trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền hủy đơn đặt sân của cơ sở khác |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |

## 11.15. Chủ sân check-in thủ công cho đơn đặt sân

| **Endpoint** | **POST /api/v1/bookings/owner/{bookingId}/check-in** |
|---|---|
| **Chức năng** | Chủ sân check-in thủ công cho đơn đặt sân |
| **Mục đích** | Chủ sân check-in thủ công cho đơn đặt sân. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Body (JSON) — OwnerManualCheckInRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| participantUserId | Guid (uuid)? | Không | Nếu truyền UserId cụ thể thì check-in cho thành viên đó; nếu null và CheckInAllParticipants = true thì check-in toàn bộ thành viên trong đơn. |
| checkInAllParticipants | bool | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Điểm danh thủ công thành công cho {newlyCheckedIn} người chơi! |
| **200** | Thành công | Tất cả người chơi được chọn đã được điểm danh trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân đã bị hủy, không thể điểm danh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn chia tiền chưa góp đủ, chưa thể check-in |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền điểm danh đơn đặt sân của cơ sở khác |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **404** | Không tìm thấy | Người chơi này không nằm trong danh sách tham gia đơn đặt sân |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |

## 11.16. Admin xem toàn bộ đơn đặt sân (lọc, phân trang)

| **Endpoint** | **GET /api/v1/bookings/admin** |
|---|---|
| **Chức năng** | Admin xem toàn bộ đơn đặt sân (lọc, phân trang) |
| **Mục đích** | Admin xem toàn bộ đơn đặt sân (lọc, phân trang). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| ownerId | Query | Guid (uuid)? | Không | |
| courtId | Query | Guid (uuid)? | Không | |
| hostId | Query | Guid (uuid)? | Không | |
| isWalkIn | Query | bool? | Không | |
| date | Query | DateTime? | Không | |
| dateFrom | Query | DateTime? | Không | |
| dateTo | Query | DateTime? | Không | |
| status | Query | string? | Không | |
| search | Query | string? | Không | |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminBookingListResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalCount | int | |
| page | int | |
| pageSize | int | |
| totalPages | int | |
| totalActiveRevenue | decimal | |
| paidCount | int | |
| checkedInCount | int | |
| cancelledCount | int | |
| items | List\<AdminBookingSummaryResponse\> | Cấu trúc: xem Phụ lục AdminBookingSummaryResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không tìm thấy đơn đặt sân nào trên hệ thống |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái lọc không hợp lệ (PENDING, PAID, CHECKED_IN, CANCELLED) |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 11.17. Admin thống kê đặt sân theo khoảng thời gian

| **Endpoint** | **GET /api/v1/bookings/admin/statistics** |
|---|---|
| **Chức năng** | Admin thống kê đặt sân theo khoảng thời gian |
| **Mục đích** | Admin thống kê đặt sân theo khoảng thời gian. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| ownerId | Query | Guid (uuid)? | Không | |
| dateFrom | Query | DateTime? | Không | |
| dateTo | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminBookingStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalBookings | int | |
| onlineBookingsCount | int | |
| walkInBookingsCount | int | |
| paidBookingsCount | int | |
| checkedInBookingsCount | int | |
| cancelledBookingsCount | int | |
| cancellationRatePercent | decimal | |
| checkInRatePercent | decimal | |
| grossBookingVolume | decimal | |
| activeRevenue | decimal | |
| onlineAppRevenue | decimal | |
| walkInCounterRevenue | decimal | |
| totalRefundedAmount | decimal | |
| totalPenaltyRetainedAmount | decimal | |
| topFacilities | List\<AdminFacilityBookingRankDto\> | Cấu trúc: xem Phụ lục AdminFacilityBookingRankDto |
| cancellationBreakdown | List\<AdminCancellationReasonBreakdownDto\> | Cấu trúc: xem Phụ lục AdminCancellationReasonBreakdownDto |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 11.18. Admin xem chi tiết một đơn đặt sân

| **Endpoint** | **GET /api/v1/bookings/admin/{bookingId}** |
|---|---|
| **Chức năng** | Admin xem chi tiết một đơn đặt sân |
| **Mục đích** | Admin xem chi tiết một đơn đặt sân. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: BookingDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingId | Guid (uuid) | |
| bookingStatus | string | |
| myRole | string | |
| isWalkIn | bool | |
| customerNote | string? | |
| hostId | Guid (uuid) | |
| hostName | string | |
| hostPhone | string? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| facilityAddress | string? | |
| courtId | Guid (uuid) | |
| courtName | string | |
| sportName | string? | |
| courtSlotId | Guid (uuid) | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| totalAmount | decimal | |
| paidAmount | decimal | |
| pendingAmount | decimal | |
| createdAt | DateTimeOffset | |
| participants | List\<BookingParticipantResponse\> | Cấu trúc: xem Phụ lục BookingParticipantResponse |
| cancellation | BookingCancellationInfo? | Cấu trúc: xem Phụ lục BookingCancellationInfo |
| lfg | BookingLfgInfo? | Kèo LFG gắn với đơn đặt sân này (null nếu đơn không dùng để ghép kèo). Cấu trúc: xem Phụ lục BookingLfgInfo |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |

## 11.19. Admin hủy đơn đặt sân kèm lý do (hoàn tiền cho người đặt)

| **Endpoint** | **POST /api/v1/bookings/admin/{bookingId}/cancel** |
|---|---|
| **Chức năng** | Admin hủy đơn đặt sân kèm lý do (hoàn tiền cho người đặt) |
| **Mục đích** | Admin hủy đơn đặt sân kèm lý do (hoàn tiền cho người đặt). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| bookingId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdminCancelBookingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | Lý do Admin can thiệp hủy đơn / giải quyết khiếu nại. |
| refundPercentage | decimal | Không | Tỷ lệ hoàn tiền do Admin quyết định (từ 0 đến 100%). Mặc định = 100% (hoàn toàn bộ). Ví dụ: 100 = hoàn 100%, 50 = hoàn 50%, 0 = không hoàn tiền. |
| lockSlotAfterCancel | bool | Không | Nếu = true, ca sân sẽ chuyển sang trạng thái Maintenance (Bảo trì) sau khi hủy. |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Admin đã hủy đơn đặt sân vãng lai thành công. |
| **200** | Thành công | Admin đã hủy đơn đặt sân thành công (Hoàn {refundPctInput}% = {refundAmount}đ về ví khách hàng). {…} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tỷ lệ hoàn tiền (RefundPercentage) phải nằm trong khoảng từ 0 đến 100 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đơn đặt sân này đã được hủy trước đó |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy đơn đặt sân |
| **500** | Lỗi hệ thống | Lỗi hệ thống: {…} |
