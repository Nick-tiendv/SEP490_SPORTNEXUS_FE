# SportNexus – Dữ liệu vẽ Screen Flow (Admin & Customer/Player)

> Tổng hợp từ source code FE (React Router 7) – `src/App.jsx`, `src/Auth/*`, `src/Player/*`, `src/Admin/*`.
> Yêu cầu: hãy vẽ **2 sơ đồ screen flow** (1 cho Customer/Player, 1 cho Admin) bằng **Mermaid `flowchart`**.
> Quy ước: mỗi node = 1 màn hình (ghi tên màn hình + route); modal/dialog vẽ dạng node bo tròn hoặc nét đứt;
> mũi tên ghi hành động người dùng (nhãn tiếng Việt). Phần Auth dùng chung, vẽ ở đầu cả 2 sơ đồ.
> Chỉ vẽ những gì có trong mô tả dưới đây, không thêm màn hình mới.

---

## 0. Auth (dùng chung)

| Màn hình | Route | Ghi chú |
|---|---|---|
| Root | `/` | Đã đăng nhập → về trang chủ theo role; chưa → `/login` |
| Đăng nhập | `/login` | Link "Quên mật khẩu" → `/forgot-password`; link "Đăng ký" → `/register` |
| Đăng ký | `/register` | Chọn vai trò (Player / Chủ sân), điền thông tin, đồng ý điều khoản → thành công → `/login` |
| Quên mật khẩu | `/forgot-password` | Nhập SĐT → `/verify-account` |
| Xác minh OTP | `/verify-account` | Nhập OTP đúng → `/reset-password`; nút Quay lại |
| Đặt lại mật khẩu | `/reset-password` | Thành công → `/login` (kèm thông báo) |

**Sau đăng nhập (theo role):**
- `Player` → `/dashboard`
- `Admin` → `/admin/dashboard`
- `CourtOwner` → `/owner/dashboard` (không thuộc phạm vi sơ đồ này)
- Route được bảo vệ: chưa đăng nhập → `/login`; sai role → về trang chủ của role đó. JWT hết hạn hoặc API trả 401 → tự đăng xuất về `/login`.

---

## 1. Customer (Player)

### 1.1 Khung chung (PlayerLayout)
- **Sidebar / menu chính:** Trang Chủ `/dashboard` · Đặt Sân `/court-finder` · Ghép Trận LFG `/community` · Check-in QR `/qr-pass` · Giải Đấu `/tournament` · Nạp Ví Escrow `/wallet`
- **TopBar:** shortcut Cộng đồng `/community`, Ví `/wallet`, Avatar → Hồ sơ `/profile`; bộ lọc môn thể thao (Cầu lông, Pickleball, Bóng đá, Bóng rổ, Tennis)
- **Chuông thông báo (dropdown):** tab Tất cả / Đặt sân / Ví / Kèo LFG / Giải đấu / Đánh giá; click 1 thông báo → đi tới link tương ứng (vd `/tournament`, `/post-match-rating`, `/community?tab=joined`); modal Cài đặt thông báo
- **AI Chat (modal nổi, mở từ mọi trang)**: gợi ý sân → `/split-payment` (đặt luôn) hoặc `/court-finder`

### 1.2 Danh sách màn hình & điều hướng

| Màn hình | Route | Nội dung chính / modal | Điều hướng đi |
|---|---|---|---|
| Onboarding | `/onboarding` | Chọn môn thể thao yêu thích | → `/dashboard` (*route có nhưng hiện chưa có chỗ nào link tới*) |
| Trang chủ | `/dashboard` | Thẻ truy cập nhanh, trận sắp tới, kèo cộng đồng, sân gợi ý | Trận sắp tới → `/qr-pass?type=booking&bookingId=…`; kèo → `/community`; sân gợi ý → `/court` (chi tiết sân); "Tìm sân" → `/court-finder` |
| Tìm sân (bản đồ) | `/court-finder` | Bản đồ cụm sân gần bạn, lưới lịch sân, lọc; nút mở AI Chat | Chọn cơ sở → `/court`; chọn nhanh slot → `/split-payment` |
| Chi tiết sân | `/court` | Thông tin cơ sở, chọn sân + ngày + khung giờ, "Tóm tắt đặt sân" | Đặt sân → `/split-payment`; Quay lại → `/court-finder` |
| AI Chat đặt sân | `/ai-chat` | Hội thoại AI gợi ý sân | → `/split-payment` hoặc `/court-finder` |
| Thanh toán đặt sân | `/split-payment` | 3 bước: **① `confirm`** (thông tin người đặt, ghi chú cho chủ sân, chọn hình thức thanh toán: Ví Escrow / PayOS) → **② `bank_qr`** (cổng PayOS VietQR) → **③ `ticket_pass`** (Vé QR check-in). Modal Hủy đặt | Không đủ số dư → `/wallet` (nạp xong quay lại); Hủy → `/court-finder`; xong → xem vé / `/wallet` |
| Ví Escrow | `/wallet` | Số dư, nạp tiền (modal QR VietQR/PayOS), lịch sử giao dịch (tab `transactions`, modal Chi tiết giao dịch), modal **Tạo yêu cầu rút tiền**, modal **Chưa đủ điều kiện rút tiền** | Nạp qua PayOS → trang PayOS → `/wallet/deposit-success` hoặc `/wallet/deposit-cancel` |
| Nạp tiền thành công | `/wallet/deposit-success` | Kết quả nạp (PayOS returnUrl) | → `/wallet`, hoặc quay lại luồng đặt sân đang dở (`/split-payment`) |
| Nạp tiền bị hủy | `/wallet/deposit-cancel` | PayOS cancelUrl | → `/wallet` |
| Check-in QR (vé của tôi) | `/qr-pass` (alias `/check-in`) | Tab **Sắp tới** / **Lịch sử**; modal: Check-in, Check-out, Danh sách vé, Chia sẻ vé, Hủy đặt sân, Đánh giá | Chưa có vé → `/court-finder`; → `/wallet`; Đánh giá → `/post-match-rating` |
| Live QR Pass | `/live-qr` | Mã QR động để quét vào sân | → `/check-in`, `/dashboard` |
| Cộng đồng LFG | `/community` | Bảng tin kèo ghép; tab **Tất cả** / **Kèo của tôi** (`my_cards`) / **Đã tham gia** (`joined`); lọc môn, thể thức, trình độ, khu vực. Modal: Tham gia kèo, Đặt sân cho kèo, Vé QR LFG, Rời kèo, Hủy kèo, Biểu quyết hủy kèo, Chỉnh sửa bài | Tạo kèo → `/create-match`; Sửa kèo → `/create-match?cardId=…&mode=edit` |
| Tạo / sửa kèo | `/create-match` | Chọn môn, khung giờ, thể thức (Đôi nam nữ / Đôi nam / Đôi nữ / Đơn), trình độ | Đăng → `/community?tab=my_cards`; Hủy → `/community` |
| Flash Claim | `/flash-claim` | Nhận nhanh slot trống | Nhận thành công → `/community?tab=joined`; Quay lại → `/community` |
| Giải đấu | `/tournament` | Danh sách giải, tab Đang mở đăng ký / …; đăng ký tham gia | Vé giải đấu → `/qr-pass?type=tournament&tournamentId=…` |
| Đánh giá sau trận | `/post-match-rating` | Chấm Fair Play người chơi + đánh giá sân; modal Thêm người chơi đôi | → `/dashboard`, `/check-in`, `/profile` |
| Hồ sơ | `/profile` | Thông tin cá nhân, môn & trình độ, lịch sử trận, đánh giá, sân yêu thích. Modal: Sửa hồ sơ, Thêm môn, Trình độ, Lịch sử trận, Tất cả đánh giá, Viết đánh giá, Sân yêu thích, Thông báo, Trợ giúp, **Bảo mật** (Đổi mật khẩu / SĐT / Email OTP / Đặt MK mới / Xóa tài khoản), **Đăng xuất** | Đăng xuất → `/login`; → `/check-in`; → `/court-finder` |

### 1.3 Luồng chính nên làm nổi bật
1. **Đặt sân:** Dashboard → Tìm sân → Chi tiết sân → Thanh toán (confirm → PayOS QR → vé QR) → Check-in QR → Live QR → Đánh giá sau trận
2. **Nạp ví khi thiếu tiền:** Thanh toán → Ví → PayOS → Nạp thành công → quay lại Thanh toán
3. **Ghép trận LFG:** Cộng đồng → Tạo kèo → Kèo của tôi; hoặc Cộng đồng → Tham gia / Flash Claim → Đã tham gia → Vé QR LFG
4. **Giải đấu:** Giải đấu → Đăng ký → Vé QR giải đấu
5. **Rút tiền:** Ví → Tạo yêu cầu rút (hoặc Chưa đủ điều kiện) → Admin duyệt (xem mục 2)

---

## 2. Admin

### 2.1 Khung chung (AdminLayout)
- **Header:** logo → `/admin/dashboard`; chuông "việc cần xử lý": Chủ sân chờ xác minh, Cơ sở chờ duyệt, Yêu cầu rút tiền chờ xử lý, Báo cáo vi phạm đang mở (click → trang tương ứng)
- **Sidebar (theo nhóm):**
  - Tổng quan: Tổng quan `/admin/dashboard`
  - Người dùng: Quản lý người dùng `/admin/users` · Quản lý chủ sân `/admin/court-owners` (badge số chờ xác minh)
  - Vận hành: Cơ sở thể thao `/admin/facilities` (badge chờ duyệt) · Đặt sân `/admin/bookings` · Tìm nhóm chơi `/admin/lfg` · Giải đấu `/admin/tournaments`
  - Tài chính & kiểm duyệt: Thanh toán `/admin/payments` (badge rút tiền) · Đánh giá & Báo cáo `/admin/reviews-reports` (badge báo cáo mở)
  - Hệ thống: Danh mục dùng chung `/admin/master-data` · Quản lý thông báo `/admin/notifications` · *Quản lý AI (chưa bật)* · Cài đặt hệ thống `/admin/settings`
- Mẫu chung mỗi trang quản lý: thẻ thống kê → tìm kiếm & bộ lọc → bảng có phân trang → click dòng mở **panel chi tiết** bên phải → dialog thao tác; hầu hết có nút **Xuất CSV**.

### 2.2 Danh sách màn hình

| Màn hình | Route | Tab / panel / dialog | Điều hướng đi |
|---|---|---|---|
| Tổng quan | `/admin/dashboard` | Chọn khoảng thời gian; 6 thẻ: Tổng người dùng, Chủ sân, Cơ sở thể thao, Lượt đặt sân, Doanh thu nền tảng, Nhóm chơi đang mở; 4 thẻ việc chờ xử lý; biểu đồ xu hướng; đặt sân gần đây; tóm tắt dòng tiền | Mỗi thẻ → trang tương ứng; "Chủ sân chờ xác minh" → `/admin/court-owners?tab=kyc`; "Yêu cầu rút tiền" → `/admin/payments?tab=withdrawals`; "Xem chi tiết dòng tiền" → `/admin/payments` |
| Quản lý người dùng | `/admin/users` | Tab **Tài khoản**: lọc vai trò/trạng thái/ngày tham gia, chọn nhiều + xuất mục đã chọn; panel Chi tiết người dùng; dialog Thêm/Sửa người dùng, Tạm khóa, Xóa tài khoản. Tab **Fair Play**: thống kê điểm, ngưỡng nhận slot; panel chi tiết; dialog Điều chỉnh điểm, Cấm nhận slot, Bỏ cấm | — |
| Quản lý chủ sân | `/admin/court-owners` | Tab **Chủ sân**: danh sách, Thêm chủ sân, panel Chi tiết chủ sân. Tab **Xác minh KYC**: hồ sơ chờ duyệt → Xem hồ sơ KYC → dialog Duyệt hồ sơ / Từ chối | Từ chi tiết chủ sân → `/admin/facilities` |
| Quản lý cơ sở thể thao | `/admin/facilities` | Bảng + thao tác hàng loạt; panel Chi tiết cơ sở; dialog Sửa thông tin, Xem ảnh; dialog thao tác: **Duyệt** (Pending/Rejected), **Từ chối** (cần lý do), **Khóa** (cần lý do), **Mở khóa** | Xem đặt sân của cơ sở → `/admin/bookings` |
| Quản lý đặt sân | `/admin/bookings` | Thẻ: Tổng đơn, Đã xác nhận, Hoàn thành, Đã hủy, Doanh thu; panel Chi tiết đơn; dialog Hủy đơn, Hồ sơ người đặt, Lý do hủy, Phiếu đặt sân | — |
| Quản lý ghép trận (LFG) | `/admin/lfg` | Thẻ: Tổng kèo, Đang mở, Đã đủ người, Đã hết hạn, Đã hủy; panel Chi tiết kèo; dialog Hủy kèo | — |
| Quản lý giải đấu | `/admin/tournaments` | Bảng giải; panel Chi tiết với tab **Hạng mục & giải thưởng** / **Người tham gia** / **Trận đấu** / **Sơ đồ nhánh đấu**; dialog: Khóa / Mở khóa giải, Xác nhận hủy giải, Tạo nhánh đấu, Bốc thăm ngẫu nhiên, Thêm người tham gia, Thông tin người tham gia (Check-in), Cập nhật tỷ số | — |
| Quản lý thanh toán | `/admin/payments` | Tab **Giao dịch** (lọc theo user, breakdown dòng tiền) · **Ví người dùng** (lọc ví âm, panel ví, dialog Điều chỉnh số dư ví, "Xem tất cả giao dịch" → tab Giao dịch) · **Yêu cầu rút tiền** (dialog xử lý: Đã chuyển / Từ chối) | Chuyển qua lại giữa 3 tab |
| Đánh giá & Báo cáo | `/admin/reviews-reports` | Tab **Báo cáo vi phạm**: lọc ngày, panel chi tiết, dialog Xử lý (Chấp nhận báo cáo / Bác bỏ báo cáo), dialog Hướng dẫn kiểm duyệt. Tab **Đánh giá & Phản hồi**: đánh giá cơ sở + điểm Fair Play, dialog Ẩn/Hiện đánh giá | — |
| Danh mục dùng chung | `/admin/master-data` | Chọn loại: **Môn thể thao** / **Tiện ích**; dialog Thêm/Sửa, dialog Xóa | — |
| Quản lý thông báo | `/admin/notifications` | Lịch sử đợt gửi (lọc trạng thái Đã lên lịch / Đã gửi…), panel chi tiết đợt, thống kê theo loại; modal **Tạo thông báo**; Hủy đợt đã lên lịch | — |
| Cài đặt hệ thống | `/admin/settings` | Các tham số số (ngưỡng, phí…); dialog **Chạy đối soát thủ công** | — |

### 2.3 Luồng chính nên làm nổi bật
1. **Duyệt chủ sân:** Dashboard (thẻ chờ xác minh) → Quản lý chủ sân tab KYC → Xem hồ sơ → Duyệt / Từ chối
2. **Duyệt cơ sở:** Dashboard / chuông → Cơ sở thể thao → Chi tiết → Duyệt / Từ chối / Khóa
3. **Rút tiền:** Dashboard → Thanh toán tab Rút tiền → Đã chuyển / Từ chối
4. **Kiểm duyệt báo cáo:** Dashboard → Đánh giá & Báo cáo → Xử lý báo cáo
5. **Giải đấu:** Giải đấu → Chi tiết → Tạo nhánh / Bốc thăm → Cập nhật tỷ số
