# Cập nhật BE tháng 11/2026 (sau bộ tài liệu 17/10)

Tổng hợp các ghi chú thay đổi BE gửi cho FE và những điều đã kiểm chứng qua Swagger (17/11/2026). Phần nào ở đây khác file module (03–42) thì **file này đúng hơn**. Method, path và tham số đầy đủ: [00-danh-sach-endpoint-swagger.md](00-danh-sach-endpoint-swagger.md).

Ký hiệu: ✅ đã kiểm chứng bằng Swagger hoặc response thật · ❓ FE đang đoán, cần BE xác nhận.

## 1. Đơn vị hiển thị và nạp ví

- Toàn bộ giao diện hiển thị đơn vị **Điểm** thay cho đ / ₫ / VNĐ / S-Coin (yêu cầu pháp lý). Quy đổi 1 đ = 1 Điểm.
- Riêng số tiền nạp qua PayOS và mã VietQR vẫn hiển thị **đ** (tiền thật), kèm lưu ý quy đổi sang Điểm.
- Hạn mức nạp: **10.000 – 50.000.000 đ**, số nguyên (FE: `DEPOSIT_MIN` / `DEPOSIT_MAX` trong `src/api/player/walletApi.js`). ❓ BE / PayOS đã áp hạn mức 50 triệu chưa.
- `message` của BE vẫn có chỗ ghi "đ" (vd "Đặt sân thành công! Đã thanh toán {x}đ"). ❓ Chờ BE đổi.

## 2. Chính sách hủy

### Người chơi hủy đơn đặt sân / rời kèo LFG
- Hủy trước giờ chơi **≥ 48h**: hoàn 100%. **< 48h**: không hoàn.

### Chủ kèo hủy kèo LFG — `POST /api/v1/lfgs/{cardId}/cancel`
- **Đã gỡ biểu quyết hủy kèo**: các API `/lfgs/{id}/cancel-requests...` không còn (gọi sẽ 404).
- Hủy **≥ 48h**: mọi người được hoàn 100%, chủ kèo bị **−10 điểm Fair Play**.
- Hủy **< 48h**: người tham gia được hoàn 100% kèm bồi thường; chủ kèo mất **50% tiền sân** và bị **−20 điểm Fair Play**. Nếu chưa có ai tham gia: chủ kèo được hoàn đủ nhưng vẫn bị −20.
- Response `data` ✅: `{ lfgCardId, refundedParticipants, totalRefundedToParticipants, hostRefund, fairPlayPenalty }`. FE dựng thông báo bằng `describeLfgCancelResult` (`src/api/player/lfgApi.js`).
- **Không có API xem trước** số tiền hoàn và **không hiển thị** bản xem trước.

### Chủ sân hủy đơn của khách — `POST /api/v1/bookings/owner/{bookingId}/cancel`
- Body ✅ `OwnerCancelBookingRequest { reasonCode?: int, reason?: string, lockSlotAfterCancel: bool }`.
- Khách được hoàn 100% và nhận **voucher giảm 10%** (mục 3).
- Chủ sân bị phạt: hủy **< 48h** = 20% giá trị đơn và **−10 điểm Fair Play**; hủy **≥ 48h** = 10%. Đơn khách vãng lai (trả tại quầy) không phạt.
- Mỗi lần hủy (trừ đơn vãng lai) cộng 1 vào cột mới `Accounts.OwnerCancelCount` (mặc định 0). ❓ Chưa có API trả số này.
- **Không có** `GET /bookings/owner/{id}/cancel-preview`: FE tự tính mức phạt dự kiến theo luật 48h (`src/CourtOwner/Bookings/ownerCancelPenalty.js`).
- Tiền phạt là doanh thu nền tảng: field `ownerCancelPenaltyRevenue` trong khối `revenue` của `GET /admin/dashboard` và trong `GET /admin/wallets/statistics`.
- ❓ Tên loại giao dịch ví (`type`) cho tiền phạt / tiền bồi thường chưa rõ, FE chưa có nhãn riêng.

## 3. Voucher đền bù — `GET /api/v1/wallet/vouchers?status=ACTIVE|USED|EXPIRED`

- Migration `AddVouchersAndOwnerCancelCount`: bảng `Vouchers` gồm `Id, UserId, DiscountPercent, Status, ExpiredDate, SourceBookingId, CreatedAt`. Status: `ACTIVE`, `USED`, `EXPIRED`.
- Cấp khi chủ sân hủy đơn: mỗi người **đã trả tiền** nhận 1 mã giảm 10%, hạn 30 ngày. Người nhận gồm người đặt, người góp tiền chia tiền và người tham gia kèo LFG của đơn đó. Đơn vãng lai không cấp.
- Mã `ACTIVE` đã quá hạn được BE trả về là `EXPIRED`.
- Thông báo gửi người nhận: "Chủ sân đã hủy ca. Hệ thống đền bù cho bạn mã giảm 10% trong ví" (hộp thư + SignalR + FCM).
- Áp voucher khi đặt sân (swagger 20/11/2026): `CreateBookingRequest` có `voucherId` (và `isRecurring`). FE: ô "Mã giảm giá" ở trang thanh toán (`SplitPayment.jsx`) liệt kê voucher `ACTIVE` còn hạn, gửi `voucherId`; số giảm hiển thị là dự kiến (`discountPercent`% số tiền đơn sau giảm gói), BE tính chính thức.
- Admin: `GET/POST /api/v1/admin/vouchers?status=`, `GET/PUT/DELETE /api/v1/admin/vouchers/{id}`. Body tạo `{ userId, discountPercent, status?, expiredDate }`, sửa `{ discountPercent, status?, expiredDate }`. Trang `/admin/vouchers` (`src/Admin/Vouchers/VoucherManagement.jsx`).
- ❓ Chờ BE xác nhận: voucher có cộng dồn với giảm 10% gói định kỳ không; đơn chia tiền thì giảm trên cả đơn hay phần người đặt; response danh sách Admin có tên / SĐT người nhận không (FE đang đọc `userFullName | userName | fullName`).
- ❓ Response: FE đọc `id, discountPercent, status, expiredDate, sourceBookingId, createdAt` (camelCase), chấp nhận mảng hoặc `{ items }`. Bảng không có cột mã chữ (code). Thông báo chưa có `type` riêng, FE nhận theo chữ "mã giảm".

## 4. Fair Play

### Lý do khi chấm 1–2 sao — `POST /api/v1/reviews/fair-play`
- Body ✅ `RateFairPlayDto { revieweeId: uuid, contextId: uuid, score: int, comment?: string, reasonId?: int }`.
- Danh sách lý do: `GET /api/v1/reviews/fair-play/reasons` (hiện có 1 Bỏ về giữa chừng, 2 Chửi thề/xúc phạm, 3 Cố ý phạm lỗi/chơi xấu, 4 Khác). FE lấy từ API, không viết cứng.
- Chấm 1–2 sao thiếu `reasonId` hoặc id không hợp lệ → 400. Chọn 4 (Khác) mà không có nhận xét → 400. Từ 3 sao trở lên BE bỏ qua `reasonId`.
- Danh sách đánh giá của Admin (`GET /admin/fair-play/ratings`) có thêm cột `ReasonId`. ❓ Có kèm tên lý do không.

### Cách tính điểm (tính khi hết hạn đánh giá, 24h sau trận)
- Cộng theo từng phiếu: 1★ = −3, 2★ = −1, 3★ = 0, 4★ = +1, 5★ = +2 (không còn tính theo trung bình sao).
- Người chấm có dưới 5 lượt check-in: phiếu chỉ tính 1/3.
- Tổng một trận rớt **≤ 10** điểm (kể cả đúng 10): cộng / trừ thẳng.

### Phiếu nghi "đánh hội đồng" (review bombing)
- Tổng một trận rớt **> 10** điểm: BE **chưa trừ**, tạo báo cáo `SystemReport` trạng thái `PENDING`, ghi số điểm treo vào cột mới `PendingFairPlayDelta` (vd −12), và báo người bị đánh giá.
- Phiếu nằm chung danh sách `GET /api/v1/reports/admin`. Nhận biết: `pendingFairPlayDelta` có giá trị.
- Người báo cáo là tài khoản hệ thống **"Hệ thống SportNexus"**: Id `99999999-9999-9999-9999-999999999999`, username `sportnexus_system`. Tài khoản bị khóa và đánh dấu đã xóa nên không đăng nhập được và không hiện trong danh sách người dùng.
- Người bị xem xét không đứng tên phiếu: không thấy phiếu trong "báo cáo của tôi", rút phiếu bị 403. Họ chỉ nhận thông báo lúc điểm bị treo và lúc có kết quả.
- Admin xử lý bằng `POST /api/v1/reports/admin/{reportId}/resolve` (body ✅ `AdminResolveReportRequest { decision, adminNote, refundPercentage?, lockSlotForMaintenance, deductTargetUserFairPlayPoints?, deleteCommunityPost }`), ghi kết luận bắt buộc:
  - `RESOLVE_NO_REFUND`: đánh giá hợp lệ, trừ số điểm đang treo, báo "Admin đã xác nhận đánh giá Fair Play".
  - `REJECT`: bị đánh hội đồng, không trừ, báo "Đánh giá Fair Play bất thường đã được gỡ bỏ".
- FE: trang Admin Đánh giá & Báo cáo (`src/Admin/Reviews/ReviewsReportsPage.jsx`): dòng phiếu viền đỏ (`rr-row-warning`), hiện điểm đang treo, nút xử lý nhanh "Duyệt - Giữ nguyên phạt" (`RESOLVE_NO_REFUND`) / "Bác bỏ - Xóa phạt" (`REJECT`), lọc "Chỉ hiện Ticket Cảnh Báo". Tổng quan Admin có băng đỏ đếm phiếu chờ (`FairPlayAlerts.jsx`, `listFairPlayAlertReports` lấy báo cáo PENDING rồi lọc `pendingFairPlayDelta`, tối đa 500 phiếu).
- `GET /admin/fair-play/ratings` ✅ chỉ lọc được theo `userId, maxStars, hidden, page, pageSize`, **không lọc theo trận**.
- ❓ Field trận của phiếu (`contextId` / `bookingId`?), giá trị `targetType` của phiếu hệ thống, BE có bỏ qua `deductTargetUserFairPlayPoints` với loại phiếu này không.

## 5. Thống kê sân con cho Admin — `GET /api/v1/admin/facilities/{facilityId}/courts/statistics`

- Query ✅ **`from`, `to`** (không phải `fromDate` / `toDate`).
- Response `data` ✅: `{ facilityId, facilityName, from, to, totalBookings, cancelledBookings, totalRevenue, occupancyRate, courts: [] }`. Cơ sở chưa có sân con: `message` = "Cơ sở chưa có sân con".
- ❓ Phần tử `courts[]`: FE đọc theo `DashboardCourtItem` (Phụ lục 99): `courtId, courtName, bookings, revenue, occupancyRate`, kèm dự phòng `totalBookings, totalRevenue, cancelledBookings`.

## 6. Đánh giá cơ sở (người chơi)

- `GET /api/v1/facility-reviews/eligibility/{facilityId}` trả `{ canReview, reason?, existingReviewId? }` (không phải `isEligible` / `message`). FE chuẩn hóa trong `checkFacilityReviewEligibility` (`src/api/player/reviewApi.js`); lỗi API thì coi là chưa đủ điều kiện, không tự cho phép.
- `comment` không bắt buộc, tối đa 1000 ký tự.
- Danh sách cơ sở để đánh giá: đơn đặt sân trạng thái `CHECKED_IN` / `COMPLETED` (`GET /bookings/my-bookings`, lấy `facilityId` từ `GET /bookings/{id}` vì danh sách không có) cộng các trận trong `GET /fair-play/pending-ratings`.

## 7. Đặt sân định kỳ và gói định kỳ

- BE: `POST /bookings` nhận `courtSlotIds` của nhiều ngày trong 1 transaction (lỗi 1 ca là hủy cả đơn).
- **Gói định kỳ** (BE xác nhận 18/11/2026): cùng ca (cùng giờ), cùng sân, cùng thứ, đặt liên tiếp **từ 4 tuần**. Đặt 4 ca trong 1 ngày hay nhiều sân cùng giờ **không** phải gói.
  - Cơ sở bật `isBulkDiscountEnabled` (`Create/UpdateFacilityRequest`) thì gói được giảm 10% (chủ sân chịu, phí nền tảng 5% tính trên số sau giảm).
  - Gói định kỳ **không cho chia tiền** (BE trả 400): FE khóa "Thanh Toán Từng Người", hóa đơn ghi "Tổng tiền cần thanh toán trả trước", nút "Thanh toán ngay X Điểm".
  - FE xác định gói bằng `isBulkPackage` (`src/Player/Booking/Recurring/recurringBooking.js`): MỌI ca trong đơn (nhóm theo sân + giờ + thứ) phải nằm trong chuỗi ≥ 4 tuần liên tiếp; đơn trộn ca lẻ không tính là gói. Truyền sang trang thanh toán qua `state.bulkPackage`.
- FE lưới sân hiện đúng từng ca BE trả (độ dài theo `slotMinutes`), ca thiếu `endTime` coi là 1 tiếng. Ô "Lặp lại vào giờ này mỗi tuần" ở trang chi tiết sân và trang Đặt sân (bản đồ).
- Hiển thị: badge "🔥 -10% Đặt Cố Định" trên thẻ cơ sở, banner ở khu đặt sân, giá cũ gạch / giá mới đỏ (`BulkDiscount.jsx`).
- BE tự sinh ca trước 35 ngày (`autoGenerateSlots`). Sân để trống thời lượng ca thì tự sinh theo độ dài mặc định của môn, có thể lệch với ca sinh tay.
- Đơn định kỳ không được hủy. ❓ BE chưa có cờ nhận biết đơn định kỳ trong danh sách / chi tiết đơn nên FE chưa ẩn được nút Hủy ở trang vé.
## 8. LFG: kèo đội và thể thức (FE làm sẵn, chờ API)

- Luật (chốt 20/11/2026): môn đồng đội (bóng đá, bóng rổ, bóng chuyền — `LFG_POLICY.teamSportKeys` trong `src/Player/LFG/lfgPolicy.js`) **bắt buộc kèo đội** (Team vs Team). Cầu lông / pickleball / tennis chọn đơn 1 vs 1 hoặc đôi 2 vs 2 (sân đơn chỉ 1 vs 1).
- Tạo kèo đội: chủ kèo phải là đội trưởng của đội cùng môn (`hostTeamId`); số người mỗi đội = `teamSize` của sân con. Chưa có đội thì không tạo được.
- Nhận kèo đội: chỉ đội trưởng nhận, bằng đội (`challengerTeamId`); không có lựa chọn cá nhân. BE cần: báo cho **toàn bộ thành viên** đội nhận kèo và tính họ vào kèo.
- Tiền kèo đội: **chia đôi cho 2 đội trưởng**, không chia tiền trong đội (FE hiển thị ½ tiền sân).
- ❓ Chờ BE: `slotsNeeded` của kèo đội (FE tạm gửi 1 = một đội nhận), BE có chặn "môn đồng đội bắt buộc hostTeamId" không, số tiền đội trưởng nhận kèo bị trừ (½ tiền sân), thông báo cho thành viên đội.
- ❓ Tạo kèo sát giờ: BE đang chặn "Kèo phải được tạo trước giờ chơi ít nhất 2 ngày"; FE giữ luật này cho tới khi BE đổi.

## 9. Những thứ BE KHÔNG có (đừng gọi / đừng giả lập)

| Không có | Thay bằng |
|---|---|
| Biểu quyết hủy kèo (`/lfgs/{id}/cancel-requests`) | Chủ kèo hủy trực tiếp `POST /lfgs/{id}/cancel` |
| Xem trước hủy đơn (`/bookings/owner/{id}/cancel-preview`) | FE tự tính theo luật 48h |
| Xem trước hủy kèo LFG | Không hiển thị bản xem trước |
| API đặt định kỳ riêng | FE gom ca nhiều ngày rồi gửi `courtSlotIds` qua `POST /bookings` (mục 7) |
| `POST /api/v1/seeder/run` (file 42) | Đã gỡ khỏi Swagger |
| Schema response trong Swagger | Đối chiếu file module, Phụ lục 99, ghi chú BE hoặc response thật |
