# 29. Admin - Dashboard tổng

*Dashboard tổng của Admin*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/dashboard | Tổng quan hệ thống trong kỳ (mặc định 30 ngày gần nhất, ngày theo giờ Việt Nam, yyyy-MM-dd) |

## 29.1. Tổng quan hệ thống trong kỳ (mặc định 30 ngày gần nhất, ngày theo giờ Việt Nam, yyyy-MM-dd)

| **Endpoint** | **GET /api/v1/admin/dashboard** |
|---|---|
| **Chức năng** | Tổng quan hệ thống trong kỳ (mặc định 30 ngày gần nhất, ngày theo giờ Việt Nam, yyyy-MM-dd) |
| **Mục đích** | Tổng quan hệ thống trong kỳ (mặc định 30 ngày gần nhất, ngày theo giờ Việt Nam, yyyy-MM-dd). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| fromDate | Query | DateTime? | Không | |
| toDate | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminDashboardResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| from | DateTime | |
| to | DateTime | |
| users | DashboardUsers | Cấu trúc: xem Phụ lục DashboardUsers |
| facilities | DashboardFacilities | Cấu trúc: xem Phụ lục DashboardFacilities |
| bookings | DashboardBookings | Cấu trúc: xem Phụ lục DashboardBookings |
| revenue | DashboardRevenue | Cấu trúc: xem Phụ lục DashboardRevenue |
| tournaments | DashboardTournaments | Cấu trúc: xem Phụ lục DashboardTournaments |
| lfg | DashboardLfg | Cấu trúc: xem Phụ lục DashboardLfg |
| pending | DashboardPending | Cấu trúc: xem Phụ lục DashboardPending |
| byDay | List\<AdminDashboardDayItem\> | Cấu trúc: xem Phụ lục AdminDashboardDayItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được sau ngày kết thúc |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ xem được tối đa 366 ngày mỗi lần |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
