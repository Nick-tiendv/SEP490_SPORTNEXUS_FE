# 35. Admin - Quản lý đội

*Admin quản lý / kiểm duyệt đội thi đấu: xem toàn bộ, thống kê, khóa / mở khóa, giải tán*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/teams | Danh sách toàn bộ đội |
| GET | /api/v1/admin/teams/statistics | Thống kê đội |
| GET | /api/v1/admin/teams/{teamId} | Chi tiết đội (kể cả đã giải tán) |
| PATCH | /api/v1/admin/teams/{teamId}/lock | Khóa đội vi phạm (bắt buộc lý do) |
| PATCH | /api/v1/admin/teams/{teamId}/unlock | Mở khóa đội |
| DELETE | /api/v1/admin/teams/{teamId} | Giải tán đội (xóa mềm, giữ lịch sử giải) |

## 35.1. Danh sách toàn bộ đội

| **Endpoint** | **GET /api/v1/admin/teams** |
|---|---|
| **Chức năng** | Danh sách toàn bộ đội |
| **Mục đích** | Danh sách toàn bộ đội. Lọc: keyword (tên đội, tên / SĐT đội trưởng), captainId, status (all \| active \| locked \| disbanded); có phân trang. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | Tìm theo tên đội, tên / SĐT đội trưởng |
| captainId | Query | Guid (uuid)? | Không | |
| status | Query | string? | Không | all (mặc định, gồm cả đội đã giải tán) \| active \| locked \| disbanded |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminTeamListItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| captainId | Guid (uuid) | |
| captainName | string? | |
| totalMembers | int | |
| createAt | DateTimeOffset | |
| isLocked | bool | |
| captainPhone | string? | |
| lockedReason | string? | |
| lockedAt | DateTimeOffset? | |
| isDisbanded | bool | |
| activeTournamentCount | int | Số giải chưa kết thúc (OPEN / IN_PROGRESS) đội đang tham gia |
| totalTournaments | int | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có đội nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | status chỉ nhận: all, active, locked, disbanded. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 35.2. Thống kê đội

| **Endpoint** | **GET /api/v1/admin/teams/statistics** |
|---|---|
| **Chức năng** | Thống kê đội |
| **Mục đích** | Thống kê đội: tổng số, đang hoạt động, bị khóa, đã giải tán, đội mới trong tháng, số đội đang thi đấu. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTeamStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| totalTeams | int | Đội chưa giải tán |
| activeTeams | int | |
| lockedTeams | int | |
| disbandedTeams | int | |
| newTeamsThisMonth | int | Đội tạo trong tháng hiện tại (tính theo giờ Việt Nam) |
| teamsInActiveTournaments | int | Đội đang tham gia ít nhất 1 giải chưa kết thúc |
| averageMembersPerTeam | double | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 35.3. Chi tiết đội (kể cả đã giải tán)

| **Endpoint** | **GET /api/v1/admin/teams/{teamId}** |
|---|---|
| **Chức năng** | Chi tiết đội (kể cả đã giải tán) |
| **Mục đích** | Chi tiết đội (kể cả đã giải tán): đội trưởng, thành viên, các giải đã tham gia, thông tin khóa. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| teamId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTeamDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| captainPhone | string? | |
| lockedReason | string? | |
| lockedAt | DateTimeOffset? | |
| isDisbanded | bool | |
| activeTournamentCount | int | Số giải chưa kết thúc (OPEN / IN_PROGRESS) đội đang tham gia |
| totalTournaments | int | |
| captainEmail | string? | |
| lockedById | Guid (uuid)? | |
| lockedByName | string? | |
| modifiedAt | DateTimeOffset? | |
| pendingInvitations | int | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |
| tournaments | List\<TeamTournamentHistoryResponse\> | Cấu trúc: xem Phụ lục TeamTournamentHistoryResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đội không tồn tại. |

## 35.4. Khóa đội vi phạm (bắt buộc lý do)

| **Endpoint** | **PATCH /api/v1/admin/teams/{teamId}/lock** |
|---|---|
| **Chức năng** | Khóa đội vi phạm (bắt buộc lý do) |
| **Mục đích** | Khóa đội vi phạm (bắt buộc lý do). Đội bị khóa không đăng ký giải, không mời / nhận thành viên, không sửa thông tin; lời mời đang chờ bị hủy và đội trưởng nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| teamId | Route | Guid (uuid) | Có | |

**Body (JSON) — LockTeamRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Có | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTeamDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| captainPhone | string? | |
| lockedReason | string? | |
| lockedAt | DateTimeOffset? | |
| isDisbanded | bool | |
| activeTournamentCount | int | Số giải chưa kết thúc (OPEN / IN_PROGRESS) đội đang tham gia |
| totalTournaments | int | |
| captainEmail | string? | |
| lockedById | Guid (uuid)? | |
| lockedByName | string? | |
| modifiedAt | DateTimeOffset? | |
| pendingInvitations | int | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |
| tournaments | List\<TeamTournamentHistoryResponse\> | Cấu trúc: xem Phụ lục TeamTournamentHistoryResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do khóa đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đội không tồn tại hoặc đã giải tán. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **409** | Xung đột / trùng lặp | Đội này đã bị khóa trước đó. |

## 35.5. Mở khóa đội

| **Endpoint** | **PATCH /api/v1/admin/teams/{teamId}/unlock** |
|---|---|
| **Chức năng** | Mở khóa đội |
| **Mục đích** | Mở khóa đội. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| teamId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminTeamDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| captainPhone | string? | |
| lockedReason | string? | |
| lockedAt | DateTimeOffset? | |
| isDisbanded | bool | |
| activeTournamentCount | int | Số giải chưa kết thúc (OPEN / IN_PROGRESS) đội đang tham gia |
| totalTournaments | int | |
| captainEmail | string? | |
| lockedById | Guid (uuid)? | |
| lockedByName | string? | |
| modifiedAt | DateTimeOffset? | |
| pendingInvitations | int | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |
| tournaments | List\<TeamTournamentHistoryResponse\> | Cấu trúc: xem Phụ lục TeamTournamentHistoryResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đội không tồn tại hoặc đã giải tán. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **409** | Xung đột / trùng lặp | Đội này không bị khóa. |

## 35.6. Giải tán đội (xóa mềm, giữ lịch sử giải)

| **Endpoint** | **DELETE /api/v1/admin/teams/{teamId}** |
|---|---|
| **Chức năng** | Giải tán đội (xóa mềm, giữ lịch sử giải) |
| **Mục đích** | Giải tán đội (xóa mềm, giữ lịch sử giải). Bị chặn nếu đội đang tham gia giải chưa kết thúc; toàn bộ thành viên nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| teamId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdminDisbandTeamRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string? | Không | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã giải tán đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đang tham gia giải đấu chưa kết thúc, không thể giải tán. Hãy khóa đội và loại đội khỏi giải trước. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Đội không tồn tại hoặc đã giải tán. |
