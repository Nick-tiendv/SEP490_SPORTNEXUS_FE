# Test nhanh luồng giải đấu (~15 phút)

Luật thật của giải (bắt đầu sau 2 ngày, sân giữ trước 96 giờ, hạn đăng ký trước 48 giờ, khóa hủy 24 giờ trước hạn) khiến test trọn luồng mất vài ngày. Muốn chạy hết luồng trong **10–15 phút** cần cả hai phía: FE bật chế độ test, BE rút các mốc `Tournament:*` trên môi trường test.

## Bật / tắt

Chế độ test bật bằng biến môi trường `VITE_TOURNAMENT_TEST_RULES=true`, không cần sửa code. Vite đọc biến lúc khởi động / lúc build, nên đổi biến xong phải chạy lại hoặc deploy lại.

**Trên máy mình (dev):**
1. Thêm vào `.env.local` (file này không commit): `VITE_TOURNAMENT_TEST_RULES=true`
2. Tắt rồi chạy lại `npm run dev`.

**Trên Vercel (cả nhóm cùng test):**
1. Vercel → Project → Settings → Environment Variables → thêm `VITE_TOURNAMENT_TEST_RULES` = `true`.
   - Nên chọn môi trường **Preview** (bản deploy của nhánh / PR) và **không chọn Production**, để trang thật không bị nới luật.
   - Nếu chỉ có một bản deploy Production để test chung: đặt cho Production, test xong **phải** xóa.
2. Redeploy (biến chỉ có tác dụng ở lần build sau khi thêm).

**Kiểm tra:** mở form tạo giải, thấy dải vàng **"Chế độ test"** là đã bật.

**Tắt:** xóa biến (hoặc đặt `false`) rồi chạy lại / redeploy. **Bắt buộc tắt trước buổi demo / bảo vệ và trước khi dùng thật.** `npm test` luôn chạy luật thật.

## Chế độ test đổi gì (FE)

| Luật | Luật thật | Chế độ test |
|---|---|---|
| Ngày bắt đầu sớm nhất | Hôm nay + 4 ngày (sân giữ trước 96 giờ) | Hôm nay |
| Giờ bắt đầu / hạn đăng ký | Chỉ nhập ngày | Nhập **ngày + giờ**, gửi BE kèm giờ. Hạn đăng ký sau lúc này và trước giờ bắt đầu. Ngày kết thúc gửi 23:59 |
| Ngày có chọn sân | Từ hôm nay + 4 ngày | Từ ngày bắt đầu; ca quá gần thì ô "Chọn sân" báo "Quá gần" theo BE |
| BTC hủy giải | Khóa từ 24 giờ trước hạn đăng ký | Hủy lúc nào cũng được |
| Lấp người | Người chơi tự đăng ký | Admin bấm **"Lấp đủ người (demo)"** ở chi tiết giải (`POST /admin/tournaments/{id}/demo-fill?createTeams=true`) |

Mã nằm ở `src/CourtOwner/Tournament/tournamentRules.js` (`TEST_RULES`). Luật thời gian mới thêm sau này cũng viết ở đó nếu cần nới khi test.

## Cấu hình BE trên môi trường test (phút)

BE phải có commit `8b08bde` (đọc các mốc `Tournament:*`) trên nhánh đang deploy. Đặt biến môi trường (Render):

```
Tournament__ApprovalWindowMinutes=2
Tournament__MinRegistrationOpenMinutes=2
Tournament__RegistrationLeadMinutes=3      # ca sớm nhất = lúc gửi + 2 + 2 + 3 = 7 phút
Tournament__DecisionWindowMinutes=2
Tournament__JobIntervalMinutes=1           # job giải chạy mỗi phút (mặc định 5)
Tournament__CheckInOpenBeforeMinutes=120   # điểm danh được ngay
Tournament__MatchComplaintMinutes=1
```

Ràng buộc cứng của BE: ca sân nằm trong khung 6h–22h giờ Việt Nam. Ca thường bắt đầu tròn giờ, nên tạo giải lúc khoảng phút 40–50 (vd 15:45) rồi chọn ca 16:00 cho kịp mốc 7 phút.

Không đặt các biến này cho môi trường thật.

## Chuẩn bị

5 tài khoản, mỗi tài khoản một cửa sổ trình duyệt riêng (Chrome profile hoặc cửa sổ ẩn danh khác nhau):

| Vai | Ghi chú |
|---|---|
| Admin | Duyệt giải, phân xử khiếu nại |
| BTC | Người chơi tổ chức giải (đủ Fair Play) hoặc chủ sân |
| Trọng tài | Tài khoản người chơi, **không** thi đấu trong giải |
| Người chơi A, B (không bắt buộc) | Chỉ cần khi test đăng ký tay hoặc khiếu nại: đã làm khảo sát môn, ví đủ lệ phí. Không có thì dùng "Lấp đủ người (demo)" |

Đặt tên giải có tiền tố **`[TEST]`**: BE dùng chung nên giải test hiện với mọi người.

## Kịch bản 15 phút (giải 4 người, loại trực tiếp: 3 trận)

Ví dụ tạo lúc 15:45, ca sân 16:00.

1. **15:45 · BTC tạo giải**: ngày bắt đầu hôm nay **16:00**, ngày kết thúc hôm nay, hạn đăng ký hôm nay **15:52**, thể thức Loại trực tiếp, tối đa 4, tải 1 file PDF, lịch sân: hôm nay, buổi Chiều, chọn sân (ca 16:00). → Báo "chờ Admin duyệt".
2. **15:46 · Admin duyệt**: Quản lý giải đấu → **Chờ duyệt** → mở giải → Duyệt giải.
3. **15:47 · Admin lấp người**: vẫn ở chi tiết giải → **Lấp đủ người (demo)**. (Muốn test đăng ký tay thì cho A, B đăng ký rồi mới lấp phần còn lại.)
4. **BTC thêm trọng tài** (không bắt buộc): panel quản lý giải → Nhân sự giải → Trọng tài → số điện thoại → **Tìm** → Thêm nhân sự.
5. **15:53 · Qua hạn đăng ký**: BTC bấm **Chốt danh sách & sinh nhánh**, phân trọng tài ở "Xếp sân & trọng tài".
6. **15:54–16:05 · Điểm danh rồi nhập tỉ số** 3 trận (BTC điểm danh ở danh sách VĐV hoặc trọng tài ở tab Điểm danh → Nhập tỉ số). Xem sơ đồ đẩy đội thắng vào chung kết.
7. **Khiếu nại (nếu test)**: người thua khiếu nại ngay sau khi có tỉ số (hạn 1 phút với cấu hình trên) → BTC xử lý → người thua chuyển Admin (Hồ sơ → Trung tâm hỗ trợ → Khiếu nại của tôi) → Admin phân xử ở Đánh giá & Báo cáo → **Khiếu nại trận**.
8. **Kết thúc**: chung kết có kết quả → giải hoàn thành; kiểm tra thông báo, ví và Elo (sau hạn khiếu nại + lần chạy job kế tiếp).

Thử thêm nếu còn thời gian: giải thiếu người (lấp 2/4 rồi chờ qua hạn đăng ký → BTC hủy hoặc vẫn đấu trong 2 phút); BTC hủy giải (hoàn lệ phí).

## Cần kiểm tra lần đầu chạy

- BE có cho sinh sơ đồ khi chưa qua hạn đăng ký không (tài liệu BE không ghi).
- BE có cho nhập tỉ số trước giờ bắt đầu giải không.
- BE có cho trọng tài / người chơi tổ chức giải gọi `POST /tournaments/{id}/check-in` không (tài liệu ghi chỉ Owner, Admin).

Lỗi thì ghi lại `message` BE trả (toast) và request trong DevTools → Network.
