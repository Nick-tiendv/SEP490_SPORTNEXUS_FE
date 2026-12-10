# 17. Đội

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/teams | Tạo Đội / Cặp đôi mới để tham gia các giải đấu đôi hoặc đồng đội (Bóng đá, Bóng rổ, Cầu lông đôi,...) |
| GET | /api/v1/teams/my-teams | Lấy danh sách các Đội mà người chơi đang đăng nhập sở hữu hoặc là thành viên |
| GET | /api/v1/teams/{id} | Xem chi tiết thông tin Đội và danh sách các thành viên |
| GET | /api/v1/teams/{id}/members | Lấy danh sách thành viên của Đội |
| DELETE | /api/v1/teams/{id}/members/{accountId} | Đội trưởng xóa thành viên khỏi đội (bị chặn khi đội đang thi đấu giải chưa kết thúc) |
| GET | /api/v1/teams | Tìm kiếm đội theo tên đội hoặc tên đội trưởng (có phân trang) |
| PUT | /api/v1/teams/{id} | Sửa thông tin đội |
| DELETE | /api/v1/teams/{id} | Giải tán đội (chỉ đội trưởng) |
| PUT | /api/v1/teams/{id}/captain | Chuyển quyền đội trưởng cho một thành viên khác trong đội |
| POST | /api/v1/teams/{id}/leave | Rời đội (thành viên) |
| POST | /api/v1/teams/{id}/logo | Tải logo đội lên (multipart/form-data, field "file" |
| GET | /api/v1/teams/{id}/tournaments | Lịch sử giải đấu của đội (giải đang diễn ra hiển thị trước) |
| POST | /api/v1/teams/{id}/invitations | Đội trưởng gửi lời mời tham gia đội (theo accountId hoặc phone) |
| GET | /api/v1/teams/{id}/invitations | Đội trưởng xem các lời mời đội đã gửi |
| GET | /api/v1/teams/invitations/me | Lời mời tôi nhận được |
| POST | /api/v1/teams/invitations/{invitationId}/accept | Chấp nhận lời mời và tham gia đội |
| POST | /api/v1/teams/invitations/{invitationId}/decline | Từ chối lời mời |
| DELETE | /api/v1/teams/invitations/{invitationId} | Đội trưởng hủy lời mời đang chờ phản hồi |

## 17.1. Tạo Đội / Cặp đôi mới để tham gia các giải đấu đôi hoặc đồng đội (Bóng đá, Bóng rổ, Cầu lông đôi,...)

| **Endpoint** | **POST /api/v1/teams** |
|---|---|
| **Chức năng** | Tạo Đội / Cặp đôi mới để tham gia các giải đấu đôi hoặc đồng đội (Bóng đá, Bóng rổ, Cầu lông đôi,...) |
| **Mục đích** | Tạo Đội / Cặp đôi mới để tham gia các giải đấu đôi hoặc đồng đội (Bóng đá, Bóng rổ, Cầu lông đôi,...). Người tạo là đội trưởng; những người trong memberAccountIds / memberPhones sẽ nhận lời mời và phải chấp nhận mới vào đội. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreateTeamRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Không | |
| description | string? | Không | |
| logoUrl | string? | Không | |
| memberAccountIds | List\<Guid (uuid)\>? | Không | Những người này sẽ nhận LỜI MỜI vào đội (phải chấp nhận mới trở thành thành viên) |
| memberPhones | List\<string\>? | Không | Mời theo số điện thoại (tương tự MemberAccountIds) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên đội không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội chỉ được tối đa 20 thành viên (bao gồm đội trưởng). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Người dùng không tồn tại. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.2. Lấy danh sách các Đội mà người chơi đang đăng nhập sở hữu hoặc là thành viên

| **Endpoint** | **GET /api/v1/teams/my-teams** |
|---|---|
| **Chức năng** | Lấy danh sách các Đội mà người chơi đang đăng nhập sở hữu hoặc là thành viên |
| **Mục đích** | Lấy danh sách các Đội mà người chơi đang đăng nhập sở hữu hoặc là thành viên. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ TeamResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.3. Xem chi tiết thông tin Đội và danh sách các thành viên

| **Endpoint** | **GET /api/v1/teams/{id}** |
|---|---|
| **Chức năng** | Xem chi tiết thông tin Đội và danh sách các thành viên |
| **Mục đích** | Xem chi tiết thông tin Đội và danh sách các thành viên. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.4. Lấy danh sách thành viên của Đội

| **Endpoint** | **GET /api/v1/teams/{id}/members** |
|---|---|
| **Chức năng** | Lấy danh sách thành viên của Đội |
| **Mục đích** | Lấy danh sách thành viên của Đội. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ TeamMemberResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| accountId | Guid (uuid) | |
| fullName | string | |
| phone | string? | |
| avatarUrl | string? | |
| joinedAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.5. Đội trưởng xóa thành viên khỏi đội (bị chặn khi đội đang thi đấu giải chưa kết thúc)

| **Endpoint** | **DELETE /api/v1/teams/{id}/members/{accountId}** |
|---|---|
| **Chức năng** | Đội trưởng xóa thành viên khỏi đội (bị chặn khi đội đang thi đấu giải chưa kết thúc) |
| **Mục đích** | Đội trưởng xóa thành viên khỏi đội (bị chặn khi đội đang thi đấu giải chưa kết thúc). Thành viên tự truyền ID của mình = rời đội (nên dùng POST /teams/{id}/leave). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| accountId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Xóa thành viên khỏi đội thành công. |
| **200** | Thành công | Bạn đã rời khỏi đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể xóa đội trưởng khỏi đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đang tham gia giải đấu chưa kết thúc, không thể xóa thành viên lúc này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội trưởng không thể rời đội. Hãy chuyển quyền đội trưởng (PUT /teams/{id}/captain) hoặc giải tán đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đang tham gia giải đấu chưa kết thúc, bạn chưa thể rời đội lúc này. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền xóa thành viên khỏi đội. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **404** | Không tìm thấy | Thành viên không tồn tại trong đội này. |
| **404** | Không tìm thấy | Bạn không phải là thành viên của đội này. |

## 17.6. Tìm kiếm đội theo tên đội hoặc tên đội trưởng (có phân trang)

| **Endpoint** | **GET /api/v1/teams** |
|---|---|
| **Chức năng** | Tìm kiếm đội theo tên đội hoặc tên đội trưởng (có phân trang) |
| **Mục đích** | Tìm kiếm đội theo tên đội hoặc tên đội trưởng (có phân trang). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 10 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ TeamSummaryResponse \] }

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

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không tìm thấy đội phù hợp |
| **200** | Thành công | Success |

## 17.7. Sửa thông tin đội

| **Endpoint** | **PUT /api/v1/teams/{id}** |
|---|---|
| **Chức năng** | Sửa thông tin đội |
| **Mục đích** | Sửa thông tin đội: tên, mô tả, logo (chỉ đội trưởng; gửi field nào sửa field đó). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateTeamRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string? | Không | tối đa 100 ký tự |
| description | string? | Không | tối đa 1000 ký tự |
| logoUrl | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập thông tin cần sửa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên đội không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền sửa thông tin đội. |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa {…} |
| **403** | Không có quyền | . |
| **403** | Không có quyền | (lý do: {LockedReason}).Không thể sửa thông tin đội. {…} |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.8. Giải tán đội (chỉ đội trưởng)

| **Endpoint** | **DELETE /api/v1/teams/{id}** |
|---|---|
| **Chức năng** | Giải tán đội (chỉ đội trưởng) |
| **Mục đích** | Giải tán đội (chỉ đội trưởng). Bị chặn nếu đội đang đăng ký giải chưa kết thúc; lịch sử giải vẫn được giữ. Dành cho người dùng đã đăng nhập. |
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
| **200** | Thành công | Đã giải tán đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đang tham gia giải đấu chưa kết thúc, không thể giải tán. Vui lòng hủy đăng ký giải trước. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền giải tán đội. |
| **404** | Không tìm thấy | Đội không tồn tại. |

## 17.9. Chuyển quyền đội trưởng cho một thành viên khác trong đội

| **Endpoint** | **PUT /api/v1/teams/{id}/captain** |
|---|---|
| **Chức năng** | Chuyển quyền đội trưởng cho một thành viên khác trong đội |
| **Mục đích** | Chuyển quyền đội trưởng cho một thành viên khác trong đội. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — TransferCaptainRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| newCaptainId | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đang là đội trưởng của đội này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Người nhận phải là thành viên hiện tại của đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản nhận quyền đội trưởng đã bị khóa hoặc không tồn tại. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền chuyển giao quyền đội trưởng. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.10. Rời đội (thành viên)

| **Endpoint** | **POST /api/v1/teams/{id}/leave** |
|---|---|
| **Chức năng** | Rời đội (thành viên) |
| **Mục đích** | Rời đội (thành viên). Đội trưởng phải chuyển quyền trước; bị chặn khi đội đang thi đấu giải chưa kết thúc. Dành cho người dùng đã đăng nhập. |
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
| **200** | Thành công | Bạn đã rời khỏi đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội trưởng không thể rời đội. Hãy chuyển quyền đội trưởng (PUT /teams/{id}/captain) hoặc giải tán đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đang tham gia giải đấu chưa kết thúc, bạn chưa thể rời đội lúc này. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **404** | Không tìm thấy | Bạn không phải là thành viên của đội này. |

## 17.11. Tải logo đội lên (multipart/form-data, field "file"

| **Endpoint** | **POST /api/v1/teams/{id}/logo** |
|---|---|
| **Chức năng** | Tải logo đội lên (multipart/form-data, field "file" |
| **Mục đích** | Tải logo đội lên (multipart/form-data, field "file"; JPG/PNG/WEBP, tối đa 5MB) - chỉ đội trưởng. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | multipart/form-data |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| file | Form | file | Có | Gửi dạng multipart/form-data |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ảnh để tải lên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Logo không được vượt quá 5MB. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền đổi logo đội. |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa {…} |
| **403** | Không có quyền | . |
| **403** | Không có quyền | (lý do: {LockedReason}).Không thể đổi logo. {…} |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **500** | Lỗi hệ thống | Tải logo lên thất bại, vui lòng thử lại sau. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.12. Lịch sử giải đấu của đội (giải đang diễn ra hiển thị trước)

| **Endpoint** | **GET /api/v1/teams/{id}/tournaments** |
|---|---|
| **Chức năng** | Lịch sử giải đấu của đội (giải đang diễn ra hiển thị trước) |
| **Mục đích** | Lịch sử giải đấu của đội (giải đang diễn ra hiển thị trước). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ TeamTournamentHistoryResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| participantId | Guid (uuid) | |
| tournamentId | Guid (uuid) | |
| tournamentName | string | |
| parentTournamentId | Guid (uuid)? | |
| parentTournamentName | string? | |
| facilityId | Guid (uuid) | |
| facilityName | string | |
| tournamentStatus | string | |
| paymentStatus | string | |
| isCheckedIn | bool | |
| entryFee | decimal | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đội chưa tham gia giải đấu nào |
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Đội không tồn tại. |

## 17.13. Đội trưởng gửi lời mời tham gia đội (theo accountId hoặc phone)

| **Endpoint** | **POST /api/v1/teams/{id}/invitations** |
|---|---|
| **Chức năng** | Đội trưởng gửi lời mời tham gia đội (theo accountId hoặc phone) |
| **Mục đích** | Đội trưởng gửi lời mời tham gia đội (theo accountId hoặc phone). Lời mời hết hạn sau 7 ngày, người được mời nhận thông báo. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — CreateTeamInvitationRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| accountId | Guid (uuid)? | Không | Mời theo AccountId hoặc số điện thoại |
| phone | string? | Không | |
| message | string? | Không | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamInvitationResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| teamId | Guid (uuid) | |
| teamName | string | |
| teamLogoUrl | string? | |
| inviteeId | Guid (uuid) | |
| inviteeName | string | |
| inviteeAvatarUrl | string? | |
| invitedById | Guid (uuid) | |
| invitedByName | string | |
| message | string? | |
| status | string | PENDING \| ACCEPTED \| DECLINED \| CANCELLED \| EXPIRED |
| createdAt | DateTimeOffset | |
| expiresAt | DateTimeOffset | |
| respondedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã gửi lời mời. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn không thể tự mời chính mình. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Người dùng này đã là thành viên của đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đã đủ tối đa 20 thành viên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng cung cấp AccountId hoặc Phone. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản này đang bị khóa, không thể thêm vào đội. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền mời thành viên. |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa {…} |
| **403** | Không có quyền | . |
| **403** | Không có quyền | (lý do: {LockedReason}).Không thể mời thành viên. {…} |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản với số điện thoại '{cleanPhone}'. |
| **409** | Xung đột / trùng lặp | Người dùng này đang có lời mời chờ phản hồi từ đội. |

## 17.14. Đội trưởng xem các lời mời đội đã gửi

| **Endpoint** | **GET /api/v1/teams/{id}/invitations** |
|---|---|
| **Chức năng** | Đội trưởng xem các lời mời đội đã gửi |
| **Mục đích** | Đội trưởng xem các lời mời đội đã gửi. status: ALL (mặc định) \| PENDING \| ACCEPTED \| DECLINED \| CANCELLED \| EXPIRED. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ TeamInvitationResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| teamId | Guid (uuid) | |
| teamName | string | |
| teamLogoUrl | string? | |
| inviteeId | Guid (uuid) | |
| inviteeName | string | |
| inviteeAvatarUrl | string? | |
| invitedById | Guid (uuid) | |
| invitedByName | string | |
| message | string? | |
| status | string | PENDING \| ACCEPTED \| DECLINED \| CANCELLED \| EXPIRED |
| createdAt | DateTimeOffset | |
| expiresAt | DateTimeOffset | |
| respondedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới xem được danh sách lời mời của đội. |
| **404** | Không tìm thấy | Đội không tồn tại. |

## 17.15. Lời mời tôi nhận được

| **Endpoint** | **GET /api/v1/teams/invitations/me** |
|---|---|
| **Chức năng** | Lời mời tôi nhận được |
| **Mục đích** | Lời mời tôi nhận được. status: PENDING (mặc định) \| ALL \| ACCEPTED \| DECLINED \| CANCELLED \| EXPIRED. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| status | Query | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ TeamInvitationResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| teamId | Guid (uuid) | |
| teamName | string | |
| teamLogoUrl | string? | |
| inviteeId | Guid (uuid) | |
| inviteeName | string | |
| inviteeAvatarUrl | string? | |
| invitedById | Guid (uuid) | |
| invitedByName | string | |
| message | string? | |
| status | string | PENDING \| ACCEPTED \| DECLINED \| CANCELLED \| EXPIRED |
| createdAt | DateTimeOffset | |
| expiresAt | DateTimeOffset | |
| respondedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn không có lời mời nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 17.16. Chấp nhận lời mời và tham gia đội

| **Endpoint** | **POST /api/v1/teams/invitations/{invitationId}/accept** |
|---|---|
| **Chức năng** | Chấp nhận lời mời và tham gia đội |
| **Mục đích** | Chấp nhận lời mời và tham gia đội. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| invitationId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: TeamResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| name | string | |
| description | string? | |
| logoUrl | string? | |
| createdById | Guid (uuid) | |
| createdByName | string? | |
| createAt | DateTimeOffset | |
| isLocked | bool | Đội bị Admin khóa: không đăng ký giải, không mời/nhận thành viên, không sửa thông tin |
| lockedReason | string? | |
| members | List\<TeamMemberResponse\> | Cấu trúc: xem Phụ lục TeamMemberResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đội đã đủ tối đa 20 thành viên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lời mời này đã được xử lý trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lời mời đã hết hạn. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa {…} |
| **403** | Không có quyền | . |
| **403** | Không có quyền | (lý do: {LockedReason}).Chưa thể tham gia đội lúc này. {…} |
| **403** | Không có quyền | Tài khoản của bạn đang bị khóa. |
| **403** | Không có quyền | Đội đang bị Quản trị viên khóa |
| **403** | Không có quyền | Lời mời này không dành cho bạn. |
| **404** | Không tìm thấy | Đội không tồn tại. |
| **404** | Không tìm thấy | Không tìm thấy lời mời hoặc đội đã giải tán. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 17.17. Từ chối lời mời

| **Endpoint** | **POST /api/v1/teams/invitations/{invitationId}/decline** |
|---|---|
| **Chức năng** | Từ chối lời mời |
| **Mục đích** | Từ chối lời mời. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| invitationId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã từ chối lời mời. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lời mời này đã được xử lý trước đó. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Lời mời đã hết hạn. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Lời mời này không dành cho bạn. |
| **404** | Không tìm thấy | Không tìm thấy lời mời hoặc đội đã giải tán. |

## 17.18. Đội trưởng hủy lời mời đang chờ phản hồi

| **Endpoint** | **DELETE /api/v1/teams/invitations/{invitationId}** |
|---|---|
| **Chức năng** | Đội trưởng hủy lời mời đang chờ phản hồi |
| **Mục đích** | Đội trưởng hủy lời mời đang chờ phản hồi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| invitationId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã hủy lời mời. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hủy được lời mời đang chờ phản hồi. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Chỉ đội trưởng mới có quyền hủy lời mời. |
| **404** | Không tìm thấy | Không tìm thấy lời mời. |
