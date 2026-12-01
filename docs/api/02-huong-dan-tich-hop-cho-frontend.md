# 2. Hướng dẫn tích hợp cho Frontend

Chương này mô tả các luồng gồm nhiều API phải gọi theo đúng thứ tự, các trạng thái dữ liệu và những điểm dễ sai khi nối API. Chi tiết tham số và thông báo của từng API xem ở các chương sau.

## 2.1. Quy ước chung khi gọi API

### Gọi API

- Luôn gọi bằng https (Production: https://sep490-sportnexus-be.onrender.com, local: https://localhost:7164). Gọi http sẽ bị chuyển hướng sang https và trình duyệt chặn bước kiểm tra CORS → lỗi "Failed to fetch".

- Body gửi JSON với header Content-Type: application/json. JSON không được có dấu phẩy thừa ở phần tử cuối.

- API cần đăng nhập: thêm header Authorization: Bearer \<token\>.

- Server miễn phí trên Render ngủ sau ~15 phút không có request: lần gọi đầu có thể mất 30–60 giây. Nên đặt timeout request ≥ 60 giây và hiện trạng thái đang tải.

### Đọc kết quả

- Mọi API trả { statusCode, message, data }. Kiểm tra theo HTTP status (hoặc statusCode): 2xx là thành công, còn lại là lỗi.

- Hiển thị nguyên văn message cho người dùng (đã là tiếng Việt, có sẵn số tiền / thời gian cụ thể). Không cần tự viết lại câu thông báo theo mã lỗi.

- Lỗi kiểm tra dữ liệu tự động (sai kiểu, thiếu trường bắt buộc, JSON sai) trả 400 theo dạng khác: { title, status, errors: { tênTrường: \[câu lỗi\] } }. FE cần xử lý cả hai dạng.

- Danh sách có phân trang trả data = { page, pageSize, totalItems, totalPages, items }. Tham số page bắt đầu từ 1, pageSize tối đa 100.

### Ngày giờ

- Thời gian trả về là kiểu DateTimeOffset dạng ISO 8601 có múi giờ (ví dụ 2026-10-17T11:35:03.123+00:00). Dùng new Date(...) rồi hiển thị theo giờ Việt Nam (UTC+7).

- Tham số lọc theo ngày (from, to, date, fromDate, toDate) gửi dạng yyyy-MM-dd và được hiểu theo ngày Việt Nam.

- Ca sân dài 1 giờ; các mốc như hạn góp tiền, hạn hủy kèo đều tính theo giờ bắt đầu ca (StartTime).

### Enum và mã trạng thái dữ liệu

- Trạng thái trong dữ liệu trả về là chuỗi viết hoa (ví dụ "PAID", "OPEN", "PENDING_PAYMENT").

- Tham số lọc trên query (status, type, ...) gửi dạng chuỗi, viết hoa hay thường đều được.

- Riêng các trường kiểu enum trong body JSON phải gửi dạng SỐ: categoryType khi tạo giải (0 = SINGLES, 1 = PREMADE_TEAMS, 2 = RANDOM_DOUBLES); status khi đổi trạng thái ca sân PUT /api/v1/slots/{slotId}/status (0 = Available, 3 = Maintenance, ...). Gửi chuỗi sẽ bị lỗi 400.

### Upload file

- Các API tải ảnh dùng multipart/form-data, field tên "file", chỉ nhận JPG / PNG / WEBP, tối đa 5MB.

- Không tự đặt header Content-Type khi gửi FormData (trình duyệt tự thêm boundary).

- API tải ảnh trả về url ảnh; sau đó gửi url này trong body của API tạo / sửa (ví dụ ảnh CCCD khi gửi eKYC, ảnh sân khi tạo cơ sở).

## 2.2. Đăng nhập, token và phiên làm việc

### Đăng ký và đăng nhập thường

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | POST /api/auth/send-otp { phone, type: "REGISTER" } | Không bắt buộc. Gửi mã OTP để xác thực số điện thoại khi đăng ký. |
| **2** | POST /api/auth/register | Gửi username, password, fullName, phone, email, role ("Player" hoặc "Owner"), sports (môn yêu thích, có thể bỏ trống) và otpCode nếu có. Thành công là 200 nhưng chưa trả token. |
| **3** | POST /api/auth/login { username, password } | username nhận cả username, email hoặc số điện thoại. Lưu token, refreshToken, role và isPhoneVerified. |
| **4** | GET /api/auth/me | Lấy hồ sơ để hiển thị (tên, avatar, số dư ví, điểm Fair Play, môn yêu thích, trạng thái eKYC của chủ sân). |

### Làm mới token

- Token hết hạn sau 7 ngày (expiresIn tính bằng giây), refreshToken cũng có hạn 7 ngày.

- Khi một API trả 401: gọi POST /api/auth/refresh-token { refreshToken }. Thành công thì lưu cặp token mới (refreshToken cũ bị thu hồi, chỉ dùng được 1 lần) rồi gọi lại API vừa lỗi.

- Nếu refresh-token cũng trả 401 thì xóa token và chuyển về màn đăng nhập.

- Nhiều request cùng gặp 401 một lúc: chỉ gọi refresh-token một lần, các request khác chờ kết quả rồi gọi lại (tránh dùng refreshToken cũ 2 lần).

- Các trường hợp làm mọi token cũ mất hiệu lực ngay: đổi mật khẩu, đặt lại mật khẩu, đăng xuất, Admin khóa tài khoản. Khi đó API trả 401 kể cả token chưa hết hạn.

### Đăng nhập Google

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | Google Sign-In (thư viện @react-oauth/google, component GoogleLogin) | Lấy credential (là idToken). Không dùng useGoogleLogin vì cái đó trả access token. |
| **2** | POST /api/auth/google { token: credential, role? } | role = "Owner" nếu người dùng đang đăng ký làm chủ sân (chỉ có tác dụng khi tạo tài khoản mới). |
| **3** | Đọc data | Lưu token như đăng nhập thường. isNewUser = true: tài khoản vừa được tạo. needsPhone = true: chuyển sang màn bổ sung số điện thoại. hasPassword = false: tài khoản chưa có mật khẩu. |

Domain của frontend phải nằm trong "Authorized JavaScript origins" của Google Client ID, nếu không nút Google báo lỗi origin_mismatch.

### Đăng nhập Facebook

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | FB.init({ appId: "1573930264020137", version: "v19.0" }) | Nạp SDK https://connect.facebook.net/vi_VN/sdk.js một lần. |
| **2** | FB.login(function (resp) {...}, { scope: "public_profile,email" }) | Callback phải là function thường, KHÔNG dùng async (SDK báo lỗi). Trang phải chạy https, kể cả khi chạy local. |
| **3** | POST /api/auth/facebook { token: resp.authResponse.accessToken, role? } | Xử lý data giống Google. |

- Facebook có thể không trả email (tài khoản đăng ký bằng số điện thoại). Khi đó hệ thống tạo email nội bộ dạng facebook\_\<id\>@social.sportnexus.local và không gộp được với tài khoản cũ.

- Email từ Google / Facebook trùng email tài khoản đã có thì hệ thống tự liên kết vào tài khoản đó (cùng userId).

### Bổ sung số điện thoại và đặt mật khẩu (tài khoản Google / Facebook)

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | POST /api/auth/send-otp { phone, type: "REGISTER" } | Gửi OTP tới số điện thoại. Số đã thuộc tài khoản khác sẽ bị từ chối. |
| **2** | POST /api/auth/me/phone { phone, otpCode } | Thành công: tài khoản có số điện thoại và isPhoneVerified = true. |
| **3** | POST /api/auth/set-password { newPassword, confirmPassword } | Chỉ dùng khi hasPassword = false. Sau đó người dùng đăng nhập thường được. Tài khoản đã có mật khẩu dùng POST /api/auth/change-password. |

### Quên mật khẩu

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | POST /api/auth/forgot-password { identifier } | identifier là số điện thoại hoặc email. Hệ thống gửi mã OTP đặt lại mật khẩu. |
| **2** | POST /api/auth/reset-password | Gửi số điện thoại, mã OTP và mật khẩu mới. |

## 2.3. Thông báo realtime (SignalR)

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | Kết nối hub /hubs/notifications | Dùng @microsoft/signalr: withUrl(BASE + "/hubs/notifications", { accessTokenFactory: () =\> token }). Token được gửi qua query ?access_token= (WebSocket không gửi được header). |
| **2** | Lắng nghe "notificationReceived" | Nhận thông báo mới (tiêu đề, nội dung, nhóm, đối tượng liên quan) → hiện toast / thêm vào danh sách. |
| **3** | Lắng nghe "unreadCountChanged" | Nhận tổng số thông báo chưa đọc → cập nhật chấm đỏ trên chuông. Sự kiện này cũng được gửi ngay khi vừa kết nối. |
| **4** | GET /api/v1/notifications, PUT /api/v1/notifications/{id}/read, PUT /api/v1/notifications/read-all | Tải danh sách khi mở màn thông báo và đánh dấu đã đọc. |

Khi đổi token (refresh) cần ngắt và kết nối lại hub. Mất kết nối thì dùng withAutomaticReconnect().

Mỗi thông báo có referenceType + referenceId (ví dụ BOOKING + id đơn) để FE điều hướng tới đúng màn chi tiết khi người dùng bấm vào.

## 2.4. Ví và nạp tiền PayOS

### Hiểu đúng các con số trong ví

| **Trường** | **Ý nghĩa** |
|---|---|
| **balance** | Số dư hiện có trong ví. |
| **frozenBalance** | Tiền đang tạm giữ: đơn đặt sân chưa chơi xong, tiền góp kèo LFG, lệ phí giải đấu, quỹ thưởng giải của chủ sân, yêu cầu rút tiền đang chờ. |
| **availableBalance** | Số tiền người dùng được dùng ngay. Dùng số này để kiểm tra trước khi cho đặt sân / nạp lệ phí. |

Ví có thể âm khi chủ sân bị trừ lại tiền do khiếu nại. Ví âm không rút tiền được.

### Luồng nạp tiền

| **Bước** | **Gọi API / hành động** | | **Xử lý ở FE** |
|---|---|---|---|
| **Trạng thái nạp** | | **Ý nghĩa** | |
| **1** | POST /api/v1/wallet/deposit { amount } | | amount là số nguyên, tối thiểu 10.000đ. KHÔNG gửi useMock (trên server thật nạp giả lập đã bị tắt, gửi true sẽ nhận 503). |
| **2** | Nhận 201: data = { orderCode, amount, status: "PENDING_PAYMENT", checkoutUrl, qrCode } | | Lưu orderCode. Chuyển người dùng sang checkoutUrl (trang PayOS) hoặc tự vẽ mã QR từ chuỗi qrCode. |
| **3** | Người dùng chuyển khoản trên app ngân hàng | | PayOS gọi webhook về backend, backend cộng tiền vào ví. FE không cần gọi gì ở bước này. |
| **4** | PayOS chuyển về ReturnUrl /wallet/deposit-success?...&orderCode=... (hoặc CancelUrl khi hủy) | | Lấy orderCode trên URL. KHÔNG tin tham số status trên URL (người dùng sửa tay được). |
| **5** | GET /api/v1/wallet/deposits/{orderCode} | | Hiện kết quả theo status thật. Webhook có thể về chậm vài giây: nếu vẫn PENDING_PAYMENT thì gọi lại mỗi 2–3 giây, tối đa ~30 giây. |
| **6** | GET /api/v1/wallet | | Cập nhật số dư hiển thị. |
| **PENDING_PAYMENT** | | Đã tạo lệnh, chưa nhận được tiền. | |
| **SUCCESS** | | Đã cộng tiền vào ví. | |
| **CANCELLED** | | Người dùng hủy (POST /api/v1/wallet/deposits/{orderCode}/cancel hoặc hủy trên trang PayOS). | |
| **FAILED** | | Không tạo được link thanh toán. | |

### Rút tiền

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | PUT /api/v1/wallet/bank-account | Lưu ngân hàng, số tài khoản (6–20 chữ số), tên chủ tài khoản (tự viết hoa). |
| **2** | POST /api/v1/wallet/withdrawals { amount } | Tối thiểu 50.000đ, mỗi lúc chỉ 1 yêu cầu đang chờ. Tiền bị giữ lại trong ví tới khi Admin xử lý. |
| **3** | Admin chuyển khoản thủ công rồi xác nhận | Trạng thái: PENDING → COMPLETED (đã chuyển) hoặc REJECTED (trả tiền lại ví, kèm lý do). Người dùng tự hủy khi còn PENDING → CANCELLED. |

## 2.5. Đặt sân

### Chọn ca và đặt

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | GET /api/v1/facilities (tìm cơ sở) → GET /api/v1/facilities/{id} | Hiện thông tin cơ sở và danh sách sân con. |
| **2** | GET /api/v1/facilities/{id}/availability | Lấy các ca trống theo ngày / nhiều ngày để vẽ lịch. Chỉ ca trạng thái Available mới đặt được. |
| **3** | POST /api/v1/bookings | Cách 1: courtSlotId + numberOfSlots (đặt N ca liên tiếp, tối đa 24). Cách 2: courtSlotIds (nhiều ca rời nhau). Không cần gửi totalAmount (server tự tính giá). |
| **4** | Nhận 201 | Tiền bị trừ khỏi số dư và giữ trong frozenBalance tới khi chơi xong. Đơn thường ở trạng thái PAID. |
| **5** | GET /api/v1/bookings/{bookingId}/qr-ticket | Lấy vé QR để người chơi đưa chủ sân quét khi tới sân. |

### Đặt sân chia tiền với bạn bè

| **Bước** | **Gọi API / hành động** | | **Xử lý ở FE** |
|---|---|---|---|
| **Trạng thái đơn** | | **Ý nghĩa** | |
| **1** | GET /api/accounts/lookup?phone=... | | Tìm bạn bè theo số điện thoại để lấy userId (số điện thoại trả về đã được che). |
| **2** | POST /api/v1/bookings { ..., isSplitPayment: true, participantIds: \[...\] } | | Người tạo trả phần của mình ngay. Đơn ở trạng thái PENDING, hạn góp tiền là 30 phút (hoặc tới giờ bắt đầu ca nếu sớm hơn), xem PaymentDeadline. |
| **3** | Người được mời nhận thông báo → POST /api/v1/bookings/{bookingId}/join | | Mỗi người trả phần của mình (tiền giữ trong ví chính họ). Đủ người trả thì đơn chuyển PAID. |
| **4** | (Tùy chọn) POST /api/v1/bookings/{bookingId}/pay-remaining | | Người tạo trả nốt phần của người chưa góp để xác nhận đơn ngay; người chưa góp bị bỏ khỏi đơn. |
| **5** | Quá hạn mà chưa đủ | | Hệ thống tự hủy đơn và hoàn tiền cho mọi người đã trả. |
| **PENDING** | | Đơn chia tiền đang chờ người được mời góp. | |
| **PAID** | | Đã thanh toán đủ, giữ chỗ thành công. | |
| **CHECKED_IN** | | Đã check-in tại sân. | |
| **CANCELLED** | | Đã hủy (người đặt, chủ sân, Admin hủy hoặc quá hạn góp tiền). | |

### Hủy đơn và hoàn tiền

- Người đặt gọi POST /api/v1/bookings/{bookingId}/cancel (có thể gửi lý do; danh sách lý do lấy từ GET /api/v1/bookings/cancellation-reasons).

- Hủy trước giờ chơi từ 24 giờ trở lên: hoàn 100%. Dưới 24 giờ: không hoàn tiền. Đơn đã check-in không hủy được.

- Đơn đang dùng cho kèo LFG không hủy trực tiếp được: phải hủy kèo (POST /api/v1/lfgs/{cardId}/cancel).

- Chủ sân hoặc Admin hủy đơn: người đặt luôn được hoàn tiền.

- Sau giờ chơi, tiền giữ được chuyển cho chủ sân (trừ phí nền tảng). Đơn đang có khiếu nại chưa xử lý thì tạm chưa chuyển.

## 2.6. Ghép kèo (LFG)

### Chủ kèo

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | POST /api/v1/lfgs { courtSlotId, slotsNeeded, pricePerPerson?, skillLevelTag?, description?, requireApproval } | Hệ thống tự đặt ca sân và trừ 100% tiền sân từ ví chủ kèo. pricePerPerson bỏ trống = chia đều tiền sân cho (slotsNeeded + 1). |
| **2** | GET /api/v1/lfgs/my-cards | Danh sách kèo đã tạo (OPEN / FILLED / CANCELLED). |
| **3** | POST .../participants/{userId}/approve hoặc /reject | Chỉ khi kèo bật duyệt (requireApproval = true). |
| **4** | DELETE /api/v1/lfgs/{cardId}/participants/{userId} | Loại người đã vào kèo (hoàn 100% tiền cho họ, mở lại 1 suất). |
| **5** | POST /api/v1/lfgs/{cardId}/cancel | Hủy kèo: hoàn 100% cho người tham gia; tiền sân của chủ kèo hoàn theo chính sách hủy đặt sân (trước 24h hoàn 100%). |

### Người tham gia

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | GET /api/v1/lfgs (lọc theo môn, vị trí, trình độ, giá) → GET /api/v1/lfgs/{cardId} | Chỉ hiện kèo còn suất và chưa tới giờ. |
| **2** | POST /api/v1/lfgs/{cardId}/claim | Kèo không cần duyệt: trừ tiền ngay, vào kèo luôn. Kèo cần duyệt: chỉ gửi yêu cầu, tiền bị giữ khi chủ kèo duyệt. |
| **3** | GET /api/v1/lfgs/{cardId}/qr-ticket | Vé QR để check-in tại sân. |
| **4** | POST /api/v1/lfgs/{cardId}/leave | Rời kèo (hoàn 100%) hoặc rút yêu cầu đang chờ. Không rời được trong vòng 2 giờ trước giờ chơi. |

- Nhận suất có thể bị từ chối 403 khi điểm Fair Play thấp hơn ngưỡng Admin đặt (mặc định 50/100) hoặc đang bị Admin cấm nhận suất. Hiện nguyên câu message (có điểm hiện tại và ngưỡng).

- Kèo chưa đủ người khi còn 2 ngày tới giờ chơi sẽ tự động bị hủy, hủy luôn đơn sân và hoàn 100% cho mọi người.

- Tiền của người tham gia giữ trong ví họ, chỉ chuyển cho chủ kèo khi check-in hoặc sau giờ chơi.

| **Trạng thái người tham gia** | **Ý nghĩa** |
|---|---|
| **PENDING** | Đang chờ chủ kèo duyệt. |
| **ACCEPTED** | Đã vào kèo. |
| **REJECTED** | Bị từ chối. |
| **LEFT** | Tự rời kèo. |
| **REMOVED** | Bị chủ kèo loại (không nhận lại suất được nữa). |
| **CANCELLED** | Kèo bị hủy. |

## 2.7. Check-in và chấm Fair Play

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | Người chơi mở vé QR (đặt sân / kèo / giải đấu) | Lấy từ các API qr-ticket tương ứng. |
| **2** | Chủ sân quét: POST /api/v1/checkin/scan?facilityId=...&qrCode=... | Đặt sân và kèo LFG. Giải đấu dùng POST /api/v1/tournaments/{id}/check-in. |
| **3** | POST /api/v1/reviews/fair-play { revieweeId, contextId, score (1-5), comment } | Sau trận, chấm người chơi cùng trận. contextId là id kèo LFG hoặc id đơn đặt sân. Cả hai người phải đã check-in; mỗi người chỉ chấm 1 lần cho 1 người trong 1 trận. |

Điểm Fair Play (thang 0–100) = trung bình số sao × 20 (chưa có đánh giá = 100), cộng / trừ các lần Admin điều chỉnh hoặc phạt khi xử lý khiếu nại.

## 2.8. Giải đấu

### Cấu trúc giải

- Một giải gồm giải mẹ (chỉ để nhóm, chứa tên giải, cơ sở) và các bảng đấu con (Đơn nam, Đôi nam nữ, ...). Người chơi ĐĂNG KÝ VÀO BẢNG CON, không đăng ký vào giải mẹ.

- Loại bảng (categoryType): 0 = SINGLES (đấu đơn), 1 = PREMADE_TEAMS (đấu đội / cặp cố định, đăng ký bằng teamId), 2 = RANDOM_DOUBLES (đăng ký cá nhân, Ban tổ chức bốc thăm ghép cặp).

- Giải bị Admin khóa không hiện trong danh sách công khai và không nhận đăng ký.

### Người chơi

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | GET /api/v1/tournaments → GET /api/v1/tournaments/{id} | Chi tiết giải mẹ kèm các bảng con, lệ phí, cơ cấu giải thưởng. |
| **2** | POST /api/v1/tournaments/{childId}/join?teamId=... | teamId chỉ dùng cho bảng PREMADE_TEAMS (người gọi phải là đội trưởng hoặc thành viên đội). Lệ phí bị giữ trong ví tới khi giải kết thúc. |
| **3** | GET /api/v1/tournaments/{id}/qr-ticket | Vé QR điểm danh ngày thi đấu. |
| **4** | GET /api/v1/tournaments/{id}/bracket, GET /api/v1/matches/{matchId} | Xem sơ đồ nhánh đấu và kết quả từng trận. |

### Chủ sân

| **Bước** | **Gọi API / hành động** | | **Xử lý ở FE** |
|---|---|---|---|
| **Trạng thái giải** | | **Ý nghĩa** | |
| **1** | POST /api/v1/tournaments | | Tạo giải mẹ kèm bảng con và giải thưởng. Quỹ thưởng bị giữ trong ví chủ sân (ví phải đủ tiền). |
| **2** | POST /api/v1/tournaments/{id}/court-blocks | | Giữ khung giờ sân cho giải (khách không đặt được các ca đó). |
| **3** | POST /api/v1/tournaments/{id}/execute-random-pairing | | Chỉ cho bảng RANDOM_DOUBLES: bốc thăm ghép cặp. |
| **4** | POST /api/v1/tournaments/{id}/generate-bracket | | Chốt danh sách, sinh sơ đồ nhánh, giải chuyển sang IN_PROGRESS (sau đó không thêm / xóa người được nữa). |
| **5** | PUT /api/v1/matches/{matchId}/assign-court, PUT /api/v1/matches/{matchId}/score | | Xếp sân cho trận và nhập tỉ số; người thắng tự lên vòng sau. Trận chung kết xong thì giải FINISHED, hệ thống trả thưởng và chuyển lệ phí cho chủ sân. |
| **OPEN** | | Đang nhận đăng ký. | |
| **IN_PROGRESS** | | Đã chốt sơ đồ nhánh, đang thi đấu. | |
| **FINISHED** | | Đã kết thúc, đã trả thưởng. | |
| **CANCELLED** | | Bị hủy: đã hoàn lệ phí, trả quỹ thưởng chưa dùng, trả ca sân. | |

**Hai API rất dễ nhầm:**

| **API** | **Ý nghĩa** |
|---|---|
| POST /api/v1/tournaments/{id}/cancel | NGƯỜI CHƠI rút đăng ký khỏi bảng đấu (hoàn lệ phí, khi giải còn OPEN). |
| PATCH /api/v1/tournaments/{id}/cancel-tournament | CHỦ SÂN / ADMIN hủy cả giải (bắt buộc lý do). Hoàn lệ phí cho mọi người. |
| DELETE /api/v1/tournaments/{id} | Xóa giải: chỉ khi chưa có ai đăng ký hoặc giải đã bị hủy. |

## 2.9. Chủ sân: xác minh, cơ sở, sân và ca

| **Bước** | **Gọi API / hành động** | **Xử lý ở FE** |
|---|---|---|
| **1** | GET /api/auth/me → ownerVerificationStatus | NOT_SUBMITTED / PENDING / APPROVED / REJECTED. Chưa APPROVED thì chưa tạo được cơ sở (API trả 403). |
| **2** | POST /api/v1/owner/verification/images (3 lần) → POST /api/v1/owner/verification | Tải ảnh CCCD mặt trước, mặt sau, ảnh chân dung cầm CCCD (lấy url), rồi gửi hồ sơ. Bị từ chối thì xem rejectReason và gửi lại. |
| **3** | POST /api/v1/facilities | Tạo cơ sở → trạng thái chờ Admin duyệt (ApprovalStatus PENDING). Được duyệt mới hiện công khai. |
| **4** | POST /api/v1/facilities/{facilityId}/courts | Thêm sân con (môn, giá mặc định). |
| **5** | POST /api/v1/facilities/{id}/slots/generate (hoặc POST /api/v1/courts/{courtId}/slots/generate) | Sinh ca 1 giờ cho nhiều ngày / nhiều sân. Người chơi chỉ đặt được khi đã có ca. |
| **6** | GET /api/v1/bookings/owner, POST /api/v1/checkin/scan | Quản lý đơn đặt tại cơ sở và check-in khách. |
| **7** | GET /api/v1/wallet/owner/earnings | Thu nhập: tiền đặt sân đang giữ (chưa tới giờ) và đã nhận. |

## 2.10. Khiếu nại

| **Bước** | **Gọi API / hành động** | | **Xử lý ở FE** |
|---|---|---|---|
| **Trạng thái khiếu nại** | | **Ý nghĩa** | |
| **1** | GET /api/v1/reports/reasons?targetType=... | | Lấy lý do mẫu theo đối tượng: BOOKING, FACILITY, USER, COMMUNITY_POST. |
| **2** | POST /api/v1/reports | | Người chơi gửi khiếu nại (có thể kèm ảnh bằng chứng và mức hoàn tiền mong muốn). |
| **3** | POST /api/v1/reports/owner/{reportId}/respond hoặc /accept-refund | | Chủ sân giải trình, hoặc đồng ý hoàn tiền ngay. |
| **4** | POST /api/v1/reports/admin/{reportId}/resolve | | Admin phán quyết: hoàn tiền theo %, giải quyết không hoàn tiền, hoặc bác bỏ; có thể trừ điểm Fair Play của người bị báo cáo. |
| **PENDING** | | Mới gửi, chờ xử lý (người gửi còn sửa hoặc rút được). | |
| **OWNER_RESPONDED** | | Chủ sân đã giải trình, chờ Admin. | |
| **RESOLVED_REFUNDED** | | Đã giải quyết và hoàn tiền. | |
| **RESOLVED_NO_REFUND** | | Đã giải quyết, không hoàn tiền. | |
| **REJECTED** | | Bị bác bỏ. | |
| **WITHDRAWN** | | Người gửi đã rút đơn. | |

## 2.11. Trợ lý AI (Google Gemini)

Người dùng hỏi bằng tiếng Việt tự nhiên ("Tìm sân cầu lông quận 1 tối mai dưới 100k", "còn buổi sáng thì sao?", "có kèo bóng đá nào không?", "hủy sân có được hoàn tiền không?"). Gemini chỉ dùng để hiểu câu hỏi; danh sách sân trống và kèo là dữ liệu thật của hệ thống nên không bị bịa.

| **Bước** | **Gọi API / hành động** | | **Xử lý ở FE** |
|---|---|---|---|
| **reply.intent.intent** | | **Ý nghĩa / FE hiển thị** | |
| **1** | POST /api/v1/ai/chat { message, lat?, lng? } | | Câu hỏi đầu tiên: không gửi sessionId, hệ thống tự tạo cuộc trò chuyện. Lưu data.sessionId. lat / lng (vị trí hiện tại, không bắt buộc) để ưu tiên sân / kèo gần. |
| **2** | Hiện data.userMessage và data.reply | | reply.message là câu trả lời dạng văn bản (đã liệt kê kết quả). reply.facilities và reply.lfgCards là dữ liệu để vẽ thẻ có nút bấm. |
| **3** | Bấm vào một ca trong reply.facilities\[\].slots\[\] | | Dùng courtSlotId gọi POST /api/v1/bookings { courtSlotId } để đặt ngay, hoặc mở màn chi tiết cơ sở bằng facilityId. |
| **4** | Bấm vào một kèo trong reply.lfgCards\[\] | | Mở GET /api/v1/lfgs/{lfgCardId} rồi POST /api/v1/lfgs/{lfgCardId}/claim để nhận suất. |
| **5** | Câu hỏi tiếp theo: POST /api/v1/ai/chat { message, sessionId } (hoặc POST /api/v1/ai/sessions/{id}/chat { message }) | | AI nhớ ngữ cảnh 10 lượt gần nhất của cuộc trò chuyện: "còn tối mai thì sao" giữ nguyên môn, khu vực, chỉ đổi ngày giờ. |
| **6** | GET /api/v1/ai/sessions → GET /api/v1/ai/sessions/{id}/messages | | Màn lịch sử: danh sách cuộc trò chuyện (tiêu đề = câu hỏi đầu tiên, kèm tin nhắn cuối), mở lại thì tin của BOT vẫn kèm facilities / lfgCards. |
| **7** | DELETE /api/v1/ai/sessions/{id} | | Xóa cuộc trò chuyện. |
| **SEARCH_COURT** | | Tìm sân trống: hiện thẻ các cơ sở trong reply.facilities (mỗi cơ sở tối đa 6 ca, sắp theo giờ hoặc khoảng cách). | |
| **SEARCH_LFG** | | Tìm kèo: hiện thẻ các kèo trong reply.lfgCards (tối đa 5). | |
| **APP_HELP** | | Hỏi cách dùng ứng dụng: chỉ hiện reply.message. | |
| **OTHER** | | Chào hỏi / câu khác: chỉ hiện reply.message. | |

- reply.intent còn có sport, location, date (yyyy-MM-dd), timeFrom, timeTo (HH:mm), maxPrice: có thể hiện thành các "chip" bộ lọc để người dùng thấy AI đã hiểu gì.

- Môn người dùng hỏi chưa có trên hệ thống thì AI trả lời là chưa hỗ trợ môn đó, không trả kết quả.

- Giới hạn: câu hỏi 1–1.000 ký tự; mỗi người tối đa 5 câu / phút (quá thì 429). Gemini quá tải trả 503, Gemini lỗi trả 502; câu hỏi lỗi không bị lưu, người dùng gửi lại được.

- Một câu hỏi mất khoảng 2–6 giây: hiện hiệu ứng "đang trả lời" và khóa nút gửi tới khi có kết quả.

- reply.message có xuống dòng (\n): hiển thị với white-space: pre-line.

## 2.12. Danh sách lỗi hay gặp khi nối API

| **Hiện tượng** | **Nguyên nhân / cách xử lý** |
|---|---|
| TypeError: Failed to fetch | Gọi http thay vì https, API chưa chạy, hoặc server Render đang khởi động lại (chờ và thử lại). |
| 401 dù vừa đăng nhập | Gửi nhầm refreshToken thay vì token, token bị dính dấu ngoặc kép, thiếu chữ "Bearer ", hoặc token lấy từ server khác (local ↔ Render). |
| 400 "One or more validation errors occurred." | JSON sai cú pháp (dấu phẩy thừa), sai kiểu dữ liệu, thiếu trường bắt buộc. Xem errors để biết trường nào. |
| 403 "Bạn không có quyền truy cập vào tài nguyên này." | Gọi API của role khác (ví dụ Player gọi API Owner / Admin). |
| 503 "... chưa được cấu hình" | Server thiếu cấu hình (PayOS, Google, Facebook, Gemini). Báo backend kiểm tra biến môi trường. |
| Nạp tiền xong ví chưa tăng | Webhook chưa về: gọi lại GET /api/v1/wallet/deposits/{orderCode} sau vài giây. |
| Nút Google báo origin_mismatch | Domain frontend chưa được thêm vào Authorized JavaScript origins của Google Client ID. |
| Đăng nhập Facebook bị treo | Trang chạy http hoặc callback của FB.login là hàm async. |
