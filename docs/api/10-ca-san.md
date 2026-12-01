# 10. Ca sân

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/courts/{courtId}/slots | Lưới ca của sân con trong 1 ngày (ngày theo giờ Việt Nam, mặc định hôm nay) |
| POST | /api/v1/courts/{courtId}/slots/generate | Sinh ca hàng loạt theo giờ Việt Nam |
| DELETE | /api/v1/slots/{slotId} | Xóa 1 ca chưa bắt đầu và chưa có người đặt |
| PUT | /api/v1/slots/{slotId}/status | Chủ sân đổi trạng thái một ca sân (trống / bảo trì / khóa) |

## 10.1. Lưới ca của sân con trong 1 ngày (ngày theo giờ Việt Nam, mặc định hôm nay)

| **Endpoint** | **GET /api/v1/courts/{courtId}/slots** |
|---|---|
| **Chức năng** | Lưới ca của sân con trong 1 ngày (ngày theo giờ Việt Nam, mặc định hôm nay) |
| **Mục đích** | Lưới ca của sân con trong 1 ngày (ngày theo giờ Việt Nam, mặc định hôm nay). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| courtId | Route | Guid (uuid) | Có | |
| date | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ CourtSlotResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| courtId | Guid (uuid) | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| price | decimal | |
| status | string | Available \| Booked \| Maintenance (khóa / bảo trì) \| Reserved (giữ cho trận đấu giải) |
| isPast | bool | Ca đã tới / qua giờ bắt đầu |
| isBookable | bool | Người chơi đặt được ngay: ca trống, chưa qua giờ, sân con và cơ sở đang nhận đặt |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ca nào trong ngày này |
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy sân con |

## 10.2. Sinh ca hàng loạt theo giờ Việt Nam

| **Endpoint** | **POST /api/v1/courts/{courtId}/slots/generate** |
|---|---|
| **Chức năng** | Sinh ca hàng loạt theo giờ Việt Nam |
| **Mục đích** | Sinh ca hàng loạt theo giờ Việt Nam. OpenTime / CloseTime bỏ trống = giờ mở cửa của cơ sở; Price bỏ trống = giá mặc định của sân con; priceRules = giá riêng theo khung giờ / thứ. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| courtId | Route | Guid (uuid) | Có | |

**Body (JSON) — GenerateCourtSlotsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| dateFrom | DateTime | Không | |
| dateTo | DateTime | Không | |
| openTime | TimeSpan? | Không | Giờ mở cửa (giờ Việt Nam), vd "06:00:00". Bỏ trống = giờ mở cửa của cơ sở |
| closeTime | TimeSpan? | Không | Giờ đóng cửa (giờ Việt Nam), vd "22:00:00". Bỏ trống = giờ đóng cửa của cơ sở |
| durationMinutes | int | Không | |
| price | decimal? | Không | Giá mỗi ca. Bỏ trống thì lấy giá mặc định của sân con |
| priceRules | List\<SlotPriceRule\>? | Không | Giá theo khung giờ / thứ (vd giờ vàng 17h-21h, cuối tuần). Ca khớp quy tắc đầu tiên dùng giá của quy tắc đó. Cấu trúc: xem Phụ lục SlotPriceRule |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền sinh ca cho sân con này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy sân con |
| **409** | Xung đột / trùng lặp | Đang có thao tác sinh ca khác cho sân này, vui lòng thử lại |

## 10.3. Xóa 1 ca chưa bắt đầu và chưa có người đặt

| **Endpoint** | **DELETE /api/v1/slots/{slotId}** |
|---|---|
| **Chức năng** | Xóa 1 ca chưa bắt đầu và chưa có người đặt |
| **Mục đích** | Xóa 1 ca chưa bắt đầu và chưa có người đặt. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| slotId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa ca sân |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xóa ca sân này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy ca sân |

## 10.4. Chủ sân đổi trạng thái một ca sân (trống / bảo trì / khóa)

| **Endpoint** | **PUT /api/v1/slots/{slotId}/status** |
|---|---|
| **Chức năng** | Chủ sân đổi trạng thái một ca sân (trống / bảo trì / khóa) |
| **Mục đích** | Chủ sân đổi trạng thái một ca sân (trống / bảo trì / khóa). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| slotId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateSlotStatusRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| status | CourtSlotStatus | Không | Available (mở) hoặc Maintenance (khóa / bảo trì) |
| price | decimal? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CourtSlotResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| courtId | Guid (uuid) | |
| startTime | DateTimeOffset | |
| endTime | DateTimeOffset | |
| price | decimal | |
| status | string | Available \| Booked \| Maintenance (khóa / bảo trì) \| Reserved (giữ cho trận đấu giải) |
| isPast | bool | Ca đã tới / qua giờ bắt đầu |
| isBookable | bool | Người chơi đặt được ngay: ca trống, chưa qua giờ, sân con và cơ sở đang nhận đặt |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Cập nhật ca sân thành công |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền chỉnh sửa ca sân này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy ca sân |
