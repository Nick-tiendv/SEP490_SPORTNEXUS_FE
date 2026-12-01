# SportNexus API – Mục lục đặc tả

Tách từ SportNexus_API_Documentation.docx (cập nhật 17/10/2026). Đọc file module liên quan trước khi viết code gọi API. Mục 01–02 (thông tin chung, hướng dẫn tích hợp) nên đọc trước.

> **Bộ file module (03–42) đã cũ so với BE hiện tại.** Đọc thêm 2 file cập nhật ngày 17/11/2026:
> - [00-danh-sach-endpoint-swagger.md](00-danh-sach-endpoint-swagger.md): đủ 376 endpoint theo Swagger (cập nhật 23/11/2026), kèm tham số và body gửi lên. 95 endpoint đánh dấu ⚠ chưa có trong file module.
> - [50-cap-nhat-be-thang-11-2026.md](50-cap-nhat-be-thang-11-2026.md): thay đổi nghiệp vụ BE sau 17/10 (chính sách hủy, voucher, Fair Play, phiếu đánh hội đồng, thống kê sân con) và danh sách API không tồn tại.
>
> Khi file module mâu thuẫn với 2 file trên thì tin 2 file trên.

| File | Module | Số API | KB |
|---|---|---|---|
| [01-thong-tin-chung.md](01-thong-tin-chung.md) | 1. Thông tin chung | 0 | 2 |
| [02-huong-dan-tich-hop-cho-frontend.md](02-huong-dan-tich-hop-cho-frontend.md) | 2. Hướng dẫn tích hợp cho Frontend | 0 | 28 |
| [03-xac-thuc-tai-khoan-ca-nhan.md](03-xac-thuc-tai-khoan-ca-nhan.md) | 3. Xác thực & tài khoản cá nhân | 18 | 41 |
| [04-mon-the-thao-yeu-thich.md](04-mon-the-thao-yeu-thich.md) | 4. Môn thể thao yêu thích | 2 | 3 |
| [05-xac-minh-danh-tinh-chu-san-ekyc.md](05-xac-minh-danh-tinh-chu-san-ekyc.md) | 5. Xác minh danh tính chủ sân (eKYC) | 3 | 7 |
| [06-quan-ly-tai-khoan-admin.md](06-quan-ly-tai-khoan-admin.md) | 6. Quản lý tài khoản (Admin) | 8 | 15 |
| [07-danh-muc-dung-chung.md](07-danh-muc-dung-chung.md) | 7. Danh mục dùng chung | 2 | 1 |
| [08-co-so-the-thao.md](08-co-so-the-thao.md) | 8. Cơ sở thể thao | 19 | 54 |
| [09-san-con.md](09-san-con.md) | 9. Sân con | 5 | 10 |
| [10-ca-san.md](10-ca-san.md) | 10. Ca sân | 4 | 8 |
| [11-dat-san.md](11-dat-san.md) | 11. Đặt sân | 19 | 48 |
| [12-check-in-fair-play.md](12-check-in-fair-play.md) | 12. Check-in & Fair Play | 1 | 2 |
| [13-check-in-fair-play.md](13-check-in-fair-play.md) | 13. Check-in & Fair Play | 2 | 4 |
| [14-danh-gia-co-so-nguoi-choi.md](14-danh-gia-co-so-nguoi-choi.md) | 14. Đánh giá cơ sở (người chơi) | 6 | 12 |
| [15-danh-gia-co-so-chu-san.md](15-danh-gia-co-so-chu-san.md) | 15. Đánh giá cơ sở (chủ sân) | 5 | 11 |
| [16-ghep-keo-lfg.md](16-ghep-keo-lfg.md) | 16. Ghép kèo (LFG) | 13 | 35 |
| [17-doi.md](17-doi.md) | 17. Đội | 18 | 39 |
| [18-giai-dau.md](18-giai-dau.md) | 18. Giải đấu | 21 | 47 |
| [19-tran-dau.md](19-tran-dau.md) | 19. Trận đấu | 3 | 13 |
| [20-cong-dong.md](20-cong-dong.md) | 20. Cộng đồng | 14 | 29 |
| [21-thong-bao.md](21-thong-bao.md) | 21. Thông báo | 8 | 12 |
| [22-vi.md](22-vi.md) | 22. Ví | 6 | 11 |
| [23-rut-tien.md](23-rut-tien.md) | 23. Rút tiền | 5 | 10 |
| [24-goi-day-tin-chu-san.md](24-goi-day-tin-chu-san.md) | 24. Gói đẩy tin (chủ sân) | 3 | 6 |
| [25-khieu-nai-bao-cao.md](25-khieu-nai-bao-cao.md) | 25. Khiếu nại / báo cáo | 14 | 45 |
| [26-thong-ke-chu-san.md](26-thong-ke-chu-san.md) | 26. Thống kê chủ sân | 1 | 4 |
| [27-tro-ly-ai.md](27-tro-ly-ai.md) | 27. Trợ lý AI | 6 | 12 |
| [28-thanh-toan-payos-webhook.md](28-thanh-toan-payos-webhook.md) | 28. Thanh toán PayOS (webhook) | 1 | 1 |
| [29-admin-dashboard-tong.md](29-admin-dashboard-tong.md) | 29. Admin - Dashboard tổng | 1 | 2 |
| [30-admin-quan-ly-co-so.md](30-admin-quan-ly-co-so.md) | 30. Admin - Quản lý cơ sở | 7 | 16 |
| [31-admin-quan-ly-danh-gia-co-so.md](31-admin-quan-ly-danh-gia-co-so.md) | 31. Admin - Quản lý đánh giá cơ sở | 5 | 11 |
| [32-admin-duyet-ekyc-chu-san.md](32-admin-duyet-ekyc-chu-san.md) | 32. Admin - Duyệt eKYC chủ sân | 4 | 9 |
| [33-admin-danh-muc.md](33-admin-danh-muc.md) | 33. Admin - Danh mục | 10 | 18 |
| [34-admin-quan-ly-ghep-keo.md](34-admin-quan-ly-ghep-keo.md) | 34. Admin - Quản lý ghép kèo | 4 | 10 |
| [35-admin-quan-ly-doi.md](35-admin-quan-ly-doi.md) | 35. Admin - Quản lý đội | 6 | 12 |
| [36-admin-quan-ly-giai-dau.md](36-admin-quan-ly-giai-dau.md) | 36. Admin - Quản lý giải đấu | 5 | 12 |
| [37-admin-quan-ly-fair-play.md](37-admin-quan-ly-fair-play.md) | 37. Admin - Quản lý Fair Play | 11 | 25 |
| [38-admin-quan-ly-vi-dong-tien.md](38-admin-quan-ly-vi-dong-tien.md) | 38. Admin - Quản lý ví & dòng tiền | 8 | 17 |
| [39-admin-duyet-rut-tien.md](39-admin-duyet-rut-tien.md) | 39. Admin - Duyệt rút tiền | 3 | 7 |
| [40-admin-goi-day-tin.md](40-admin-goi-day-tin.md) | 40. Admin - Gói đẩy tin | 5 | 11 |
| [41-admin-thong-bao-he-thong.md](41-admin-thong-bao-he-thong.md) | 41. Admin - Thông báo hệ thống | 5 | 12 |
| [42-du-lieu-mau-moi-truong-phat-trien.md](42-du-lieu-mau-moi-truong-phat-trien.md) | 42. Dữ liệu mẫu (môi trường phát triển) — **đã gỡ khỏi Swagger** | 1 | 1 |
| [50-cap-nhat-be-thang-11-2026.md](50-cap-nhat-be-thang-11-2026.md) | Cập nhật BE tháng 11/2026 | — | — |
| [00-danh-sach-endpoint-swagger.md](00-danh-sach-endpoint-swagger.md) | Danh sách 376 endpoint theo Swagger | 376 | — |
| [99-phu-luc-cau-truc-cac-doi-tuong-du-lieu.md](99-phu-luc-cau-truc-cac-doi-tuong-du-lieu.md) | Phụ lục. Cấu trúc các đối tượng dữ liệu | 0 | 30 |
