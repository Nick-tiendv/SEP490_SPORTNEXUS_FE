# 26. Thống kê chủ sân

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/owner/dashboard | Thống kê kinh doanh của chủ sân trong khoảng ngày (giờ Việt Nam, mặc định 30 ngày gần nhất, tối đa 366 ngày) |

## 26.1. Thống kê kinh doanh của chủ sân trong khoảng ngày (giờ Việt Nam, mặc định 30 ngày gần nhất, tối đa 366 ngày)

| **Endpoint** | **GET /api/v1/owner/dashboard** |
|---|---|
| **Chức năng** | Thống kê kinh doanh của chủ sân trong khoảng ngày (giờ Việt Nam, mặc định 30 ngày gần nhất, tối đa 366 ngày) |
| **Mục đích** | Thống kê kinh doanh của chủ sân trong khoảng ngày (giờ Việt Nam, mặc định 30 ngày gần nhất, tối đa 366 ngày): doanh thu (đơn đã thanh toán + phí hủy, online / tại quầy), số đơn, tỷ lệ hủy, tỷ lệ lấp đầy ca, doanh thu theo ngày / sân con / cơ sở, khung giờ và thứ đông khách. facilityId bỏ trống = gộp mọi cơ sở. Dành cho Owner. |
| **Quyền truy cập** | Role: Owner |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| facilityId | Query | Guid (uuid)? | Không | Bỏ trống = gộp mọi cơ sở của chủ sân |
| from | Query | DateTime? | Không | Ngày bắt đầu (giờ Việt Nam), mặc định 29 ngày trước |
| to | Query | DateTime? | Không | Ngày kết thúc (giờ Việt Nam), mặc định hôm nay |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: OwnerDashboardResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| facilityId | Guid (uuid)? | |
| from | DateTime | |
| to | DateTime | |
| totalBookings | int | |
| completedBookings | int | Đơn đã thanh toán / đã check-in |
| checkedInBookings | int | |
| cancelledBookings | int | |
| cancellationRate | double | % đơn bị hủy |
| bookingRevenue | decimal | Doanh thu từ đơn đã thanh toán / check-in |
| cancellationFeeRevenue | decimal | Phí hủy giữ lại từ các đơn bị hủy |
| totalRevenue | decimal | |
| onlineRevenue | decimal | |
| walkInRevenue | decimal | |
| sellableSlots | int | Số ca mở bán trong kỳ (không tính ca khóa / bảo trì) |
| bookedSlots | int | |
| occupancyRate | double | % ca đã có người đặt / ca mở bán |
| averageRating | double | |
| reviewCount | int | |
| upcomingTodayBookings | int | Đơn hôm nay chưa tới giờ chơi |
| openReports | int | |
| revenueByDay | List\<DashboardDayItem\> | Cấu trúc: xem Phụ lục DashboardDayItem |
| revenueByCourt | List\<DashboardCourtItem\> | Cấu trúc: xem Phụ lục DashboardCourtItem |
| revenueByFacility | List\<DashboardFacilityItem\> | Cấu trúc: xem Phụ lục DashboardFacilityItem |
| bookingsByHour | List\<DashboardHourItem\> | Số đơn theo giờ bắt đầu (0-23, giờ Việt Nam): xem khung giờ đông khách. Cấu trúc: xem Phụ lục DashboardHourItem |
| bookingsByWeekday | List\<DashboardWeekdayItem\> | Số đơn theo thứ (0 = Chủ nhật ... 6 = Thứ 7). Cấu trúc: xem Phụ lục DashboardWeekdayItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa có cơ sở nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được sau ngày kết thúc |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ xem được tối đa 366 ngày mỗi lần |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền xem thống kê của cơ sở này |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy cơ sở thể thao |
