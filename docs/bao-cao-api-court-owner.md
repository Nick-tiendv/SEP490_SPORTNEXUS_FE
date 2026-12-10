# Báo cáo tích hợp API — Role Chủ sân (Court Owner)

- **Phạm vi:** các trang trong `src/Court Owner/`, gọi API qua lớp `src/api/owner/`.
- **Backend:** `VITE_API_BASE_URL` (mặc định `https://sep490-sportnexus-be.onrender.com`). Đặc tả xem tại `docs/api/`.
- **Xác thực:** mọi request gửi kèm `Authorization: Bearer <token>`, yêu cầu role `Owner`.
- **Định dạng phản hồi:** `{ statusCode, message, data }`. Danh sách phân trang có dạng `data = { page, pageSize, totalItems, totalPages, items }`.

## 1. Tổng quan

| Trang | Route | File | Số API dùng |
|---|---|---|---|
| Khung chung (sidebar, header) | `/owner/*` | `CourtOwnerLayout.jsx` | 3 |
| Trang chủ | `/owner/dashboard` | `Dashboard.jsx` | 2 |
| Quản lý cụm sân | `/owner/courts` | `Court Manage.jsx` | 6 |
| Quét QR check-in | `/owner/check-qr` | `Check QR.jsx` | 3 |
| Lịch đặt sân tích hợp | `/owner/schedule` | `View Court Booking Schedule.jsx` | 6 |
| Giải đấu tự động | `/owner/tournament` | `Create Automated Tournament.jsx` | 13 |
| Báo cáo & Rút tiền | `/owner/settlement` | `Settlement.jsx` | 7 |
| Hồ sơ chủ sân | `/owner/profile` | `CourtOwnerDashboard.jsx` | 8 |

Tổng cộng **44 endpoint khác nhau** đang được gọi. Một số endpoint dùng chung cho nhiều trang, ví dụ danh sách đơn đặt sân, check-in thủ công, tài khoản ngân hàng và danh sách môn thể thao.

## 2. Chi tiết theo trang

### 2.1. Khung chung — `CourtOwnerLayout.jsx`

Khung này tải dữ liệu một lần rồi chia cho mọi trang con qua `<Outlet context>`.

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/auth/me` | `getMyProfile` | Lấy thông tin chủ sân (tên, avatar) cho header |
| GET | `/api/v1/wallet` | `getMyWallet` | Hiển thị số dư khả dụng và số tiền tạm giữ trên header |
| GET | `/api/v1/facilities/my-facilities` | `getMyFacilities` | Danh sách cơ sở của chủ sân cho dropdown chọn cơ sở ở sidebar |

### 2.2. Trang chủ — `Dashboard.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/v1/owner/dashboard?FacilityId&From&To` | `getOwnerDashboard` | Thống kê 7, 30 hoặc 90 ngày: doanh thu, số đơn, biểu đồ doanh thu theo ngày, hiệu suất từng sân |
| GET | `/api/v1/bookings/owner?FacilityId&Date&...` | `getOwnerBookings` | Danh sách đơn hôm nay và các việc cần xử lý |

### 2.3. Quản lý cụm sân — `Court Manage.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/v1/facilities/{facilityId}` | `getFacility` | Chi tiết cơ sở (giờ mở và đóng cửa…) |
| PUT | `/api/v1/facilities/{facilityId}` | `updateFacility` | Lưu giờ mở và đóng cửa |
| GET | `/api/v1/master-data/sports` | `getSports` | Danh sách môn thể thao để nhóm sân theo khu |
| GET | `/api/v1/facilities/{facilityId}/courts` | `getCourts` | Danh sách sân con |
| POST | `/api/v1/facilities/{facilityId}/courts` | `createCourt` | Thêm sân con (`categoryId, name, defaultPrice, courtType, isIndoor, surfaceType, maxPlayers`) |
| PUT | `/api/v1/facilities/{facilityId}/courts/{courtId}` | `updateCourt` | Bật hoặc tạm ngưng sân (`status`), đổi giá mặc định của khu |

### 2.4. Quét QR check-in — `Check QR.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| POST | `/api/v1/checkin/scan?facilityId&qrCode` | `scanQrCode` | Quét vé QR (đơn đặt sân hoặc kèo LFG), check-in ngay khi quét. Mã đọc bằng camera (thư viện `jsqr`) hoặc nhập tay |
| GET | `/api/v1/bookings/owner?FacilityId&Date&Status` | `getOwnerBookings` | Danh sách đơn hôm nay đã thanh toán hoặc đã check-in |
| POST | `/api/v1/bookings/owner/{bookingId}/check-in` | `checkInBooking` | Check-in thủ công khi khách không quét được QR (`participantUserId`, `checkInAllParticipants`) |

### 2.5. Lịch đặt sân tích hợp — `View Court Booking Schedule.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/v1/facilities/{facilityId}/slots?date` | `getFacilitySlots` | Lưới lịch trong ngày: mọi sân và mọi ca, kèm thông tin đơn đặt |
| POST | `/api/v1/bookings/owner/walk-in` | `createWalkInBooking` | Đặt sân tại quầy cho khách vãng lai. Đặt 1 hoặc N ca liên tiếp bằng `courtSlotId` + `numberOfSlots`, hoặc nhiều ca rời nhau bằng `courtSlotIds`. Kèm `customerName, customerPhone, note, autoCheckIn` |
| PUT | `/api/v1/slots/{slotId}/status` | `updateSlotStatus` | Khóa ca để bảo trì (`status = 3`) hoặc mở lại (`status = 0`) |
| POST | `/api/v1/bookings/owner/{bookingId}/check-in` | `checkInBooking` | Check-in nhanh từ ô lịch |
| GET | `/api/v1/bookings/cancellation-reasons` | `getCancellationReasons` | Danh sách lý do hủy có sẵn |
| POST | `/api/v1/bookings/owner/{bookingId}/cancel` | `cancelOwnerBooking` | Hủy đơn và hoàn tiền cho người đặt (`reasonCode, reason, lockSlotAfterCancel`) |

### 2.6. Giải đấu tự động — `Create Automated Tournament.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/v1/tournaments/my-tournaments` | `getMyTournaments` | Danh sách giải của chủ sân, lọc theo cơ sở đang chọn |
| GET | `/api/v1/master-data/sports` | `getSports` | Chọn môn khi tạo giải |
| POST | `/api/v1/tournaments` | `createTournament` | Tạo giải mẹ kèm nhiều bảng con (`facilityId, categoryId, name, children[{ name, categoryType, maxParticipants, entryFee, prizes, minTeamSize, maxTeamSize }]`). `categoryType` gửi dạng số: 0 Đơn, 1 Đội cố định, 2 Đôi bốc thăm |
| DELETE | `/api/v1/tournaments/{id}` | `deleteTournament` | Xóa giải |
| PATCH | `/api/v1/tournaments/{id}/cancel-tournament` | `cancelTournament` | Hủy giải kèm lý do |
| GET | `/api/v1/tournaments/{id}/participants` | `getParticipants` | Danh sách VĐV hoặc đội của bảng con |
| POST | `/api/v1/tournaments/{id}/participants` | `addParticipant` | Thêm VĐV thủ công (`userId, phone, teamId`) |
| DELETE | `/api/v1/tournaments/{id}/participants/{participantId}` | `removeParticipant` | Xóa VĐV khỏi bảng |
| POST | `/api/v1/tournaments/{id}/check-in` | `checkInParticipant` | Check-in VĐV ngày thi đấu |
| POST | `/api/v1/tournaments/{id}/execute-random-pairing` | `executeRandomPairing` | Bốc thăm ghép đôi (bảng đôi bốc thăm) |
| POST | `/api/v1/tournaments/{id}/generate-bracket` | `generateBracket` | Tạo sơ đồ nhánh đấu |
| GET | `/api/v1/tournaments/{id}/bracket` | `getBracket` | Xem sơ đồ nhánh đấu và các trận |
| PUT | `/api/v1/matches/{matchId}/score` | `updateMatchScore` | Nhập tỉ số theo từng hiệp (`sets, scoreP1, scoreP2, winnerId`) |

### 2.7. Báo cáo & Rút tiền — `Settlement.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| GET | `/api/v1/wallet/owner/earnings?from&to` | `getOwnerEarnings` | Doanh thu: KPI, cơ cấu thu nhập, doanh thu theo cơ sở |
| GET | `/api/v1/wallet/transactions?Type&Page&PageSize` | `getMyTransactions` | Lịch sử giao dịch ví (lọc theo loại, phân trang, xuất CSV) |
| GET | `/api/v1/wallet/bank-account` | `getBankAccount` | Xem tài khoản ngân hàng nhận tiền |
| PUT | `/api/v1/wallet/bank-account` | `updateBankAccount` | Cập nhật tài khoản ngân hàng (`bankName, bankAccountNumber, bankAccountHolder`) |
| POST | `/api/v1/wallet/withdrawals` | `createWithdrawal` | Tạo yêu cầu rút tiền (`amount`, tối thiểu 50.000đ) |
| GET | `/api/v1/wallet/withdrawals?page&pageSize` | `getMyWithdrawals` | Lịch sử yêu cầu rút tiền |
| POST | `/api/v1/wallet/withdrawals/{id}/cancel` | `cancelWithdrawal` | Hủy yêu cầu rút tiền đang chờ duyệt |

### 2.8. Hồ sơ chủ sân — `CourtOwnerDashboard.jsx`

| Method | Endpoint | Hàm | Mục đích |
|---|---|---|---|
| PUT | `/api/auth/me` | `updateMyProfile` | Cập nhật họ tên |
| POST | `/api/auth/me/avatar` | `uploadMyAvatar` | Tải ảnh đại diện lên (multipart, field `file`) |
| POST | `/api/auth/change-password` | `changePassword` | Đổi mật khẩu (`oldPassword, newPassword, confirmPassword`) |
| POST | `/api/auth/logout` | `logout` | Đăng xuất phía server trước khi xóa phiên ở FE |
| GET | `/api/v1/owner/verification` | `getMyVerification` | Xem trạng thái hồ sơ eKYC |
| POST | `/api/v1/owner/verification/images` | `uploadVerificationImage` | Tải ảnh CCCD mặt trước, mặt sau, ảnh chân dung, giấy phép kinh doanh. Mỗi ảnh trả về một URL |
| POST | `/api/v1/owner/verification` | `submitVerification` | Gửi hồ sơ eKYC (`fullName, idNumber, dateOfBirth, address` cùng các URL ảnh) |
| GET | `/api/v1/wallet/bank-account` | `getBankAccount` | Hiển thị thẻ tài khoản ngân hàng |

## 3. API đã khai báo trong `src/api/owner/` nhưng chưa dùng ở giao diện

Các hàm này đã viết sẵn theo đặc tả nhưng chưa có màn hình nào gọi:

| Nhóm | Endpoint |
|---|---|
| Cơ sở | `POST /facilities`, `DELETE /facilities/{id}`, `POST /facilities/{id}/images`, `DELETE /facilities/{id}/images/{imageId}`, `PATCH /facilities/{id}/images/{imageId}/thumbnail`, `PUT /facilities/{id}/amenities`, `GET /master-data/amenities` |
| Sân con | `GET /facilities/{id}/courts/{courtId}`, `DELETE /facilities/{id}/courts/{courtId}` |
| Ca sân | `POST /facilities/{id}/slots/generate`, `PUT /facilities/{id}/slots/bulk`, `POST /facilities/{id}/slots/bulk-delete`, `GET /facilities/{id}/slots/range`, `GET /facilities/{id}/availability`, `GET /courts/{courtId}/slots`, `POST /courts/{courtId}/slots/generate`, `DELETE /slots/{slotId}` |
| Đặt sân | `GET /bookings/owner/{bookingId}`, `GET /facilities/{id}/bookings` |
| Giải đấu | `GET /facilities/{id}/tournaments`, `GET /tournaments/{id}`, `GET /matches/{matchId}`, `PUT /matches/{matchId}/assign-court`, `POST /tournaments/{id}/court-blocks`, `POST /tournaments/{id}/court-blocks/release`, `GET /tournaments/{id}/court-schedule` |

## 4. Ghi chú kỹ thuật

- **Lớp gọi API:** mọi request đi qua một Axios instance (`src/api/apiClient.js`). Instance này tự gắn token, chuẩn hóa lỗi thành thông báo tiếng Việt và đăng xuất khi gặp 401. `src/api/owner/request.js` bọc thêm các hàm `get/post/put/patch/del/getList/upload` để bóc lớp `{ statusCode, message, data }`.
- **Enum gửi dạng số:** `categoryType` của giải đấu và `status` của ca sân.
- **Ngày giờ:** tham số ngày gửi dạng `yyyy-MM-dd` theo giờ Việt Nam. Thời gian trả về là ISO UTC, giao diện đổi sang múi giờ `Asia/Ho_Chi_Minh` khi hiển thị.
- **Upload ảnh:** gửi `multipart/form-data` (JPG, PNG hoặc WEBP, tối đa 5MB). Ảnh được tải lên trước, URL trả về mới được gửi kèm request tạo hoặc cập nhật.
- **Cơ sở đang chọn:** lưu ở `localStorage['sportnexus_owner_facility_id']` và dùng chung cho mọi trang của chủ sân.
