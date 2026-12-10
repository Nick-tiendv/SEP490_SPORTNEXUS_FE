# 18. Giải đấu

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/tournaments | Tạo giải đấu mới (Giải mẹ kèm các bảng đấu con và cơ cấu giải thưởng) |
| POST | /api/v1/tournaments/{id}/court-blocks | Lấy danh sách các giải đấu do CourtOwner đang đăng nhập tổ chức |
| POST | /api/v1/tournaments/{id}/court-blocks/release | Bỏ giữ khung giờ sân của giải (trả ca cho khách đặt) |
| GET | /api/v1/tournaments/{id}/court-schedule | Lịch sân của giải |
| GET | /api/v1/tournaments/my-tournaments | Chủ sân xem các giải đấu tại cơ sở của mình |
| GET | /api/v1/facilities/{facilityId}/tournaments | Lấy danh sách giải đấu theo cơ sở thể thao |
| POST | /api/v1/tournaments/{id}/execute-random-pairing | Bốc thăm ghép cặp ngẫu nhiên cho bảng đấu RANDOM_DOUBLES |
| POST | /api/v1/tournaments/{id}/generate-bracket | Chốt danh sách VĐV, sinh sơ đồ nhánh đấu loại trực tiếp và chuyển giải sang IN_PROGRESS |
| POST | /api/v1/tournaments/{id}/participants | Ban tổ chức / Chủ sân thêm VĐV hoặc Đội vào danh sách bảng đấu thủ công |
| DELETE | /api/v1/tournaments/{id}/participants/{participantId} | Ban tổ chức / Chủ sân xóa VĐV hoặc Đội khỏi danh sách bảng đấu (khi giải còn OPEN) |
| POST | /api/v1/tournaments/{id}/check-in | Điểm danh VĐV / Đội vào ngày thi đấu (quét QR code hoặc nhập participantId) |
| GET | /api/v1/tournaments | Lấy danh sách giải đấu công khai (hỗ trợ lọc theo facilityId, categoryId, status) |
| GET | /api/v1/tournaments/my-registrations | Lấy danh sách các giải đấu mà Player đang đăng nhập đã đăng ký tham gia |
| GET | /api/v1/tournaments/{id} | Xem chi tiết giải đấu (giải mẹ & các bảng con hoặc bảng con cụ thể) |
| GET | /api/v1/tournaments/{id}/participants | Xem danh sách VĐV đã đăng ký tham gia giải đấu |
| GET | /api/v1/tournaments/{id}/qr-ticket | Lấy mã QR vé tham dự của VĐV để quét điểm danh tại cơ sở thi đấu |
| POST | /api/v1/tournaments/{id}/join | Đăng ký tham gia bảng đấu (khấu trừ lệ phí và đóng băng vào ví) |
| POST | /api/v1/tournaments/{id}/cancel | Hủy đăng ký / Rút lui khỏi giải đấu và hoàn lại lệ phí về ví (khi giải còn OPEN) |
| PATCH | /api/v1/tournaments/{id}/cancel-tournament | Chủ sân / Admin hủy giải (giải mẹ thì hủy mọi bảng con chưa kết thúc) |
| DELETE | /api/v1/tournaments/{id} | Xóa giải (kèm bảng con) khi chưa có ai đăng ký hoặc giải đã bị hủy |
| GET | /api/v1/tournaments/{id}/bracket | Xem sơ đồ nhánh đấu trực tiếp |

## 18.1. Tạo giải đấu mới (Giải mẹ kèm các bảng đấu con và cơ cấu giải thưởng)

| **Endpoint** | **POST /api/v1/tournaments** |
|---|---|
| **Chức năng** | Tạo giải đấu mới (Giải mẹ kèm các bảng đấu con và cơ cấu giải thưởng) |
| **Mục đích** | Tạo giải đấu mới (Giải mẹ kèm các bảng đấu con và cơ cấu giải thưởng). Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateTournamentRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| categoryId | Guid (uuid) | Không | |
| name | string | Không | |
| children | List\<TournamentChildDto\> | Không | Cấu trúc: xem Phụ lục TournamentChildDto |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tạo Giải đấu thành công. Đã giữ {totalPrizeFund}đ trong ví làm quỹ giải thưởng. |
| **201** | Tạo mới thành công | Tạo Giải đấu thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở đang bị khóa, không thể tạo giải đấu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cơ sở chưa được Quản trị viên duyệt, không thể tạo giải đấu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu cần ít nhất một bảng đấu con (hạng mục thi đấu). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu '{Name}' phải có số lượng người/đội tham gia tối đa từ 2 trở lên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Phí tham gia của bảng đấu '{Name}' không được âm. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tiền thưởng của bảng đấu '{Name}' không được âm. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ để đặt quỹ giải thưởng. Cần {totalPrizeFund}đ, số dư hiện tại {Balance}đ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền tạo giải đấu cho cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Cơ sở thể thao không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.2. Lấy danh sách các giải đấu do CourtOwner đang đăng nhập tổ chức

| **Endpoint** | **POST /api/v1/tournaments/{id}/court-blocks** |
|---|---|
| **Chức năng** | Lấy danh sách các giải đấu do CourtOwner đang đăng nhập tổ chức |
| **Mục đích** | Lấy danh sách các giải đấu do CourtOwner đang đăng nhập tổ chức. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — TournamentCourtBlockRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtIds | List\<Guid (uuid)\>? | Không | Các sân con; khi bỏ giữ có thể bỏ trống = mọi sân con |
| dateFrom | DateTime? | Không | Ngày bắt đầu; khi bỏ giữ có thể bỏ trống = mọi ca chưa tới giờ đang giữ cho giải |
| dateTo | DateTime? | Không | Ngày kết thúc, bỏ trống = bằng DateFrom (tối đa 14 ngày) |
| startTime | TimeSpan? | Không | |
| endTime | TimeSpan? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TournamentCourtBlockResultResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| matchedSlots | int | Số ca nằm trong khung giờ đã chọn (chưa tới giờ) |
| blockedSlots | int | Giữ sân: số ca vừa giữ cho giải. Bỏ giữ: số ca đã trả cho khách đặt |
| alreadyBlockedSlots | int | Giữ sân: số ca đã giữ cho giải từ trước. Bỏ giữ: số ca vẫn giữ vì đã xếp trận đấu |
| conflicts | List\<TournamentCourtConflictItem\> | Ca không giữ được (đã có khách đặt / giải khác giữ). Cấu trúc: xem Phụ lục TournamentCourtConflictItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ca nào trong khung giờ này. Hãy sinh ca cho sân con trước (khách cũng chưa đặt được khung giờ này) |
| **200** | Thành công | Đã giữ {BlockedSlots} ca cho giải |
| **200** | Thành công | , {AlreadyBlockedSlots} ca đã giữ từ trước |
| **200** | Thành công | . {Count} ca không giữ được (đã có khách đặt / giải khác giữ), xem danh sách conflicts |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Dữ liệu không hợp lệ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ít nhất 1 sân con |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ngày (DateFrom) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | DateFrom không được lớn hơn DateTo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể giữ sân cho ngày đã qua |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ được chọn tối đa 14 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả StartTime và EndTime |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khung giờ không hợp lệ (StartTime phải trước EndTime, trong khoảng 00:00 - 24:00) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã kết thúc, không thể giữ sân |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Có sân con không thuộc cơ sở tổ chức giải hoặc đã bị xóa |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý sân của giải đấu này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại |

## 18.3. Bỏ giữ khung giờ sân của giải (trả ca cho khách đặt)

| **Endpoint** | **POST /api/v1/tournaments/{id}/court-blocks/release** |
|---|---|
| **Chức năng** | Bỏ giữ khung giờ sân của giải (trả ca cho khách đặt) |
| **Mục đích** | Bỏ giữ khung giờ sân của giải (trả ca cho khách đặt). Bỏ trống bộ lọc = mọi ca chưa tới giờ đang giữ cho giải. Ca đã xếp cho trận chưa đá vẫn giữ cho trận đó. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — TournamentCourtReleaseRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtIds | List\<Guid (uuid)\>? | Không | Các sân con; khi bỏ giữ có thể bỏ trống = mọi sân con |
| dateFrom | DateTime? | Không | Ngày bắt đầu; khi bỏ giữ có thể bỏ trống = mọi ca chưa tới giờ đang giữ cho giải |
| dateTo | DateTime? | Không | Ngày kết thúc, bỏ trống = bằng DateFrom (tối đa 14 ngày) |
| startTime | TimeSpan? | Không | |
| endTime | TimeSpan? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TournamentCourtBlockResultResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| matchedSlots | int | Số ca nằm trong khung giờ đã chọn (chưa tới giờ) |
| blockedSlots | int | Giữ sân: số ca vừa giữ cho giải. Bỏ giữ: số ca đã trả cho khách đặt |
| alreadyBlockedSlots | int | Giữ sân: số ca đã giữ cho giải từ trước. Bỏ giữ: số ca vẫn giữ vì đã xếp trận đấu |
| conflicts | List\<TournamentCourtConflictItem\> | Ca không giữ được (đã có khách đặt / giải khác giữ). Cấu trúc: xem Phụ lục TournamentCourtConflictItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ca nào đang giữ cho giải trong khung giờ này |
| **200** | Thành công | Đã trả {BlockedSlots} ca cho khách đặt |
| **200** | Thành công | , {AlreadyBlockedSlots} ca vẫn giữ vì đã xếp trận đấu |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ngày (DateFrom) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | DateFrom không được lớn hơn DateTo |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể giữ sân cho ngày đã qua |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi lần chỉ được chọn tối đa 14 ngày |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng truyền đủ cả StartTime và EndTime |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khung giờ không hợp lệ (StartTime phải trước EndTime, trong khoảng 00:00 - 24:00) |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý sân của giải đấu này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại |

## 18.4. Lịch sân của giải

| **Endpoint** | **GET /api/v1/tournaments/{id}/court-schedule** |
|---|---|
| **Chức năng** | Lịch sân của giải |
| **Mục đích** | Lịch sân của giải: các khung giờ đã giữ (gộp theo sân con) và các trận đã xếp sân. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TournamentCourtScheduleResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| tournamentId | Guid (uuid) | |
| tournamentName | string | |
| blocks | List\<TournamentCourtBlockItem\> | Cấu trúc: xem Phụ lục TournamentCourtBlockItem |
| matches | List\<TournamentMatchCourtItem\> | Cấu trúc: xem Phụ lục TournamentMatchCourtItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Giải chưa xếp sân thi đấu |
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Giải đấu không tồn tại |

## 18.5. Chủ sân xem các giải đấu tại cơ sở của mình

| **Endpoint** | **GET /api/v1/tournaments/my-tournaments** |
|---|---|
| **Chức năng** | Chủ sân xem các giải đấu tại cơ sở của mình |
| **Mục đích** | Chủ sân xem các giải đấu tại cơ sở của mình. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng MyTournamentOwnerResponse (cấu trúc xem Phụ lục), hoặc null khi lỗi.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.6. Lấy danh sách giải đấu theo cơ sở thể thao

| **Endpoint** | **GET /api/v1/facilities/{facilityId}/tournaments** |
|---|---|
| **Chức năng** | Lấy danh sách giải đấu theo cơ sở thể thao |
| **Mục đích** | Lấy danh sách giải đấu theo cơ sở thể thao. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.7. Bốc thăm ghép cặp ngẫu nhiên cho bảng đấu RANDOM_DOUBLES

| **Endpoint** | **POST /api/v1/tournaments/{id}/execute-random-pairing** |
|---|---|
| **Chức năng** | Bốc thăm ghép cặp ngẫu nhiên cho bảng đấu RANDOM_DOUBLES |
| **Mục đích** | Bốc thăm ghép cặp ngẫu nhiên cho bảng đấu RANDOM_DOUBLES. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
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
| **200** | Thành công | Bốc thăm ghép đôi ngẫu nhiên hoàn tất. Các đội thi đấu đã được tạo thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu không ở trạng thái mở đăng ký. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu này không phải thể thức ghép đôi ngẫu nhiên (RANDOM_DOUBLES). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Cần tối thiểu 2 người chơi để ghép đôi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số lượng người chơi lẻ, không thể ghép đôi hoàn hảo. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền thao tác trên giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.8. Chốt danh sách VĐV, sinh sơ đồ nhánh đấu loại trực tiếp và chuyển giải sang IN_PROGRESS

| **Endpoint** | **POST /api/v1/tournaments/{id}/generate-bracket** |
|---|---|
| **Chức năng** | Chốt danh sách VĐV, sinh sơ đồ nhánh đấu loại trực tiếp và chuyển giải sang IN_PROGRESS |
| **Mục đích** | Chốt danh sách VĐV, sinh sơ đồ nhánh đấu loại trực tiếp và chuyển giải sang IN_PROGRESS. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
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
| **200** | Thành công | Chốt sổ và sinh nhánh đấu thành công với {Count} trận đấu ({numTeams} đấu thủ/đội). Trạng thái giải đấu chuyển sang IN_PROGRESS. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu không ở trạng thái mở đăng ký (đã chốt nhánh hoặc kết thúc). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu này đã sinh sơ đồ nhánh đấu trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không đủ số lượng VĐV / đội để xếp lịch thi đấu (tối thiểu 2). |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền thao tác trên giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.9. Ban tổ chức / Chủ sân thêm VĐV hoặc Đội vào danh sách bảng đấu thủ công

| **Endpoint** | **POST /api/v1/tournaments/{id}/participants** |
|---|---|
| **Chức năng** | Ban tổ chức / Chủ sân thêm VĐV hoặc Đội vào danh sách bảng đấu thủ công |
| **Mục đích** | Ban tổ chức / Chủ sân thêm VĐV hoặc Đội vào danh sách bảng đấu thủ công. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — AddTournamentParticipantRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| userId | Guid (uuid)? | Không | |
| phone | string? | Không | |
| teamId | Guid (uuid)? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Thêm đội '{Name}' với {Count} thành viên vào bảng đấu thành công. |
| **200** | Thành công | Thêm vận động viên '{FullName}' vào bảng đấu thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu không ở trạng thái mở đăng ký. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng thêm vận động viên vào bảng đấu con cụ thể. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn Đội (teamId) để thêm vào bảng đấu thể thức đội/đôi cố định. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội '{Name}' đã có trong danh sách bảng đấu này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vận động viên '{FullName}' đã có trong danh sách bảng đấu này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Đội '{Name}' đang bị Quản trị viên khóa, không thể thêm vào giải đấu. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Bảng đấu không tồn tại. |
| **404** | Không tìm thấy | Đội thi đấu không tồn tại. |
| **404** | Không tìm thấy | Không tìm thấy thông tin vận động viên (vui lòng cung cấp userId hoặc phone hợp lệ). |

## 18.10. Ban tổ chức / Chủ sân xóa VĐV hoặc Đội khỏi danh sách bảng đấu (khi giải còn OPEN)

| **Endpoint** | **DELETE /api/v1/tournaments/{id}/participants/{participantId}** |
|---|---|
| **Chức năng** | Ban tổ chức / Chủ sân xóa VĐV hoặc Đội khỏi danh sách bảng đấu (khi giải còn OPEN) |
| **Mục đích** | Ban tổ chức / Chủ sân xóa VĐV hoặc Đội khỏi danh sách bảng đấu (khi giải còn OPEN). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| participantId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa '{displayName}' khỏi danh sách bảng đấu thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể xóa người tham gia khi giải đấu đã chốt sơ đồ nhánh hoặc đang diễn ra. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Bảng đấu không tồn tại. |
| **404** | Không tìm thấy | Không tìm thấy người tham gia trong bảng đấu này. |

## 18.11. Điểm danh VĐV / Đội vào ngày thi đấu (quét QR code hoặc nhập participantId)

| **Endpoint** | **POST /api/v1/tournaments/{id}/check-in** |
|---|---|
| **Chức năng** | Điểm danh VĐV / Đội vào ngày thi đấu (quét QR code hoặc nhập participantId) |
| **Mục đích** | Điểm danh VĐV / Đội vào ngày thi đấu (quét QR code hoặc nhập participantId). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — CheckInTournamentRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| participantId | Guid (uuid)? | Không | |
| qrCode | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Điểm danh thành công cho '{displayName}'. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng cung cấp mã QR vé hoặc ID người tham gia (participantId) hợp lệ để điểm danh. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Người tham gia này đã được điểm danh trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trạng thái thanh toán của người tham gia là '{PaymentStatus}', chưa thể điểm danh thi đấu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Bảng đấu không tồn tại. |
| **404** | Không tìm thấy | Không tìm thấy thông tin đăng ký hợp lệ trong bảng đấu này. |

## 18.12. Lấy danh sách giải đấu công khai (hỗ trợ lọc theo facilityId, categoryId, status)

| **Endpoint** | **GET /api/v1/tournaments** |
|---|---|
| **Chức năng** | Lấy danh sách giải đấu công khai (hỗ trợ lọc theo facilityId, categoryId, status) |
| **Mục đích** | Lấy danh sách giải đấu công khai (hỗ trợ lọc theo facilityId, categoryId, status). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | |
| categoryId | Query | Guid (uuid)? | Không | |
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.13. Lấy danh sách các giải đấu mà Player đang đăng nhập đã đăng ký tham gia

| **Endpoint** | **GET /api/v1/tournaments/my-registrations** |
|---|---|
| **Chức năng** | Lấy danh sách các giải đấu mà Player đang đăng nhập đã đăng ký tham gia |
| **Mục đích** | Lấy danh sách các giải đấu mà Player đang đăng nhập đã đăng ký tham gia. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.14. Xem chi tiết giải đấu (giải mẹ & các bảng con hoặc bảng con cụ thể)

| **Endpoint** | **GET /api/v1/tournaments/{id}** |
|---|---|
| **Chức năng** | Xem chi tiết giải đấu (giải mẹ & các bảng con hoặc bảng con cụ thể) |
| **Mục đích** | Xem chi tiết giải đấu (giải mẹ & các bảng con hoặc bảng con cụ thể). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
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
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.15. Xem danh sách VĐV đã đăng ký tham gia giải đấu

| **Endpoint** | **GET /api/v1/tournaments/{id}/participants** |
|---|---|
| **Chức năng** | Xem danh sách VĐV đã đăng ký tham gia giải đấu |
| **Mục đích** | Xem danh sách VĐV đã đăng ký tham gia giải đấu. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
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
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.16. Lấy mã QR vé tham dự của VĐV để quét điểm danh tại cơ sở thi đấu

| **Endpoint** | **GET /api/v1/tournaments/{id}/qr-ticket** |
|---|---|
| **Chức năng** | Lấy mã QR vé tham dự của VĐV để quét điểm danh tại cơ sở thi đấu |
| **Mục đích** | Lấy mã QR vé tham dự của VĐV để quét điểm danh tại cơ sở thi đấu. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **200** | Thành công | Lấy mã QR vé tham dự thành công. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Bạn chưa đăng ký tham gia giải đấu này hoặc vé đã bị hủy. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.17. Đăng ký tham gia bảng đấu (khấu trừ lệ phí và đóng băng vào ví)

| **Endpoint** | **POST /api/v1/tournaments/{id}/join** |
|---|---|
| **Chức năng** | Đăng ký tham gia bảng đấu (khấu trừ lệ phí và đóng băng vào ví) |
| **Mục đích** | Đăng ký tham gia bảng đấu (khấu trừ lệ phí và đóng băng vào ví). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| teamId | Query | Guid (uuid)? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đăng ký tham gia giải đấu thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đây là giải đấu tổng. Vui lòng chọn một bảng đấu con cụ thể (Đơn nam, Đôi nam nữ, Bóng đá,...) để đăng ký! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu không ở trạng thái mở đăng ký (đã chốt danh sách hoặc đã diễn ra). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu đơn (SINGLES) chỉ dành cho cá nhân đăng ký tham gia. Vui lòng không chọn Đội! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đã đăng ký tham gia bảng đấu này rồi! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu này là thể thức đấu đội / đôi cố định (PREMADE_TEAMS). Vui lòng chọn hoặc tạo Đội (teamId) để đại diện tham gia! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội '{Name}' đã đăng ký tham gia bảng đấu này rồi! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu ghép đôi ngẫu nhiên bắt buộc phải đăng ký cá nhân! (BTC sẽ chia cặp sau khi chốt danh sách). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bảng đấu đã đủ số lượng {label} đăng ký tối đa! |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư ví không đủ. Cần {EntryFee} VNĐ nhưng số dư hiện tại là {Balance} VNĐ. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Giải đấu đang bị Quản trị viên tạm khóa, chưa thể đăng ký. |
| **403** | Không có quyền | Đội của bạn đang bị Quản trị viên khóa, không thể đăng ký giải đấu. {…} |
| **403** | Không có quyền | Lý do: {LockedReason} |
| **403** | Không có quyền | Bạn không phải là đội trưởng hoặc thành viên của đội này, không thể đại diện đội đăng ký! |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **404** | Không tìm thấy | Đội được chọn không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.18. Hủy đăng ký / Rút lui khỏi giải đấu và hoàn lại lệ phí về ví (khi giải còn OPEN)

| **Endpoint** | **POST /api/v1/tournaments/{id}/cancel** |
|---|---|
| **Chức năng** | Hủy đăng ký / Rút lui khỏi giải đấu và hoàn lại lệ phí về ví (khi giải còn OPEN) |
| **Mục đích** | Hủy đăng ký / Rút lui khỏi giải đấu và hoàn lại lệ phí về ví (khi giải còn OPEN). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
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
| **200** | Thành công | Hủy đăng ký và hoàn lệ phí thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể hủy đăng ký vì giải đấu đã chốt sơ đồ nhánh hoặc đang diễn ra. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin đăng ký giải đấu của bạn. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.19. Chủ sân / Admin hủy giải (giải mẹ thì hủy mọi bảng con chưa kết thúc)

| **Endpoint** | **PATCH /api/v1/tournaments/{id}/cancel-tournament** |
|---|---|
| **Chức năng** | Chủ sân / Admin hủy giải (giải mẹ thì hủy mọi bảng con chưa kết thúc) |
| **Mục đích** | Chủ sân / Admin hủy giải (giải mẹ thì hủy mọi bảng con chưa kết thúc): hoàn lệ phí, trả quỹ thưởng chưa dùng, trả ca sân, thông báo người tham gia. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — ReasonRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy giải đấu, hoàn lệ phí cho người tham gia và trả lại quỹ thưởng chưa dùng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do hủy giải. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lý do tối đa 500 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã bị hủy trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã kết thúc, không thể hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mọi bảng đấu đã kết thúc, không còn gì để hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.20. Xóa giải (kèm bảng con) khi chưa có ai đăng ký hoặc giải đã bị hủy

| **Endpoint** | **DELETE /api/v1/tournaments/{id}** |
|---|---|
| **Chức năng** | Xóa giải (kèm bảng con) khi chưa có ai đăng ký hoặc giải đã bị hủy |
| **Mục đích** | Xóa giải (kèm bảng con) khi chưa có ai đăng ký hoặc giải đã bị hủy. Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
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
| **200** | Thành công | Đã xóa giải đấu và trả {prizeReturned}đ quỹ thưởng về ví. |
| **200** | Thành công | Đã xóa giải đấu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đã diễn ra hoặc kết thúc, không thể xóa. Hãy dùng chức năng hủy giải. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đã có người đăng ký. Hãy hủy giải (hoàn lệ phí cho người chơi) trước khi xóa. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền quản lý giải đấu của cơ sở này. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Giải đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 18.21. Xem sơ đồ nhánh đấu trực tiếp

| **Endpoint** | **GET /api/v1/tournaments/{id}/bracket** |
|---|---|
| **Chức năng** | Xem sơ đồ nhánh đấu trực tiếp |
| **Mục đích** | Xem sơ đồ nhánh đấu trực tiếp. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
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
| **200** | Thành công | Success |
