# 19. Trận đấu

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/matches/{matchId} | Xem chi tiết trận đấu (đối thủ, tỉ số các hiệp, sân đấu, người chiến thắng) |
| PUT | /api/v1/matches/{matchId}/score | Nhập điểm trận đấu và tự động tiến đội thắng lên vòng tiếp theo (dành cho CourtOwner sở hữu cơ sở) Hỗ trợ cả Request … |
| PUT | /api/v1/matches/{matchId}/assign-court | Phân sân đấu và khung giờ cho trận đấu (CourtSlot) |

## 19.1. Xem chi tiết trận đấu (đối thủ, tỉ số các hiệp, sân đấu, người chiến thắng)

| **Endpoint** | **GET /api/v1/matches/{matchId}** |
|---|---|
| **Chức năng** | Xem chi tiết trận đấu (đối thủ, tỉ số các hiệp, sân đấu, người chiến thắng) |
| **Mục đích** | Xem chi tiết trận đấu (đối thủ, tỉ số các hiệp, sân đấu, người chiến thắng). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| matchId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Trận đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 19.2. Nhập điểm trận đấu và tự động tiến đội thắng lên vòng tiếp theo (dành cho CourtOwner sở hữu cơ sở) Hỗ trợ cả Request …

| **Endpoint** | **PUT /api/v1/matches/{matchId}/score** |
|---|---|
| **Chức năng** | Nhập điểm trận đấu và tự động tiến đội thắng lên vòng tiếp theo (dành cho CourtOwner sở hữu cơ sở) Hỗ trợ cả Request … |
| **Mục đích** | Nhập điểm trận đấu và tự động tiến đội thắng lên vòng tiếp theo (dành cho CourtOwner sở hữu cơ sở) Hỗ trợ cả Request Body (nhiều hiệp/sets) hoặc Query Params (1 hiệp) Áp dụng bộ thẩm định luật điểm cho từng môn (Cầu lông max 30 theo BWF, Pickleball, Bóng bàn, Tennis,...). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| matchId | Route | Guid (uuid) | Có | |
| scoreP1 | Query | int? | Không | |
| scoreP2 | Query | int? | Không | |
| winnerId | Query | Guid (uuid)? | Không | |

**Body (JSON) — UpdateMatchScoreRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| sets | List\<MatchSetScoreDto\>? | Không | Danh sách tỉ số từng hiệp (Set 1, Set 2, Set 3,...). Hỗ trợ cả thể thức 1 set (BO1) hoặc nhiều set (BO3, BO5).. Cấu trúc: xem Phụ lục MatchSetScoreDto |
| scoreP1 | int? | Không | Shortcut cho trận đấu 1 hiệp đơn giản |
| scoreP2 | int? | Không | |
| winnerId | Guid (uuid)? | Không | ID đấu thủ chiến thắng (Tùy chọn: nếu để null hệ thống sẽ tự động tính dựa trên tổng tỉ số các hiệp) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Cập nhật tỉ số thành công. '{winnerStr}' chiến thắng với tỉ số hiệp ({setsWonP1} - {setsWonP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trận đấu chưa sẵn sàng để nhập điểm vì chưa xác định đủ 2 đấu thủ từ vòng trước. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Không thể chỉnh sửa điểm vì vòng đấu tiếp theo đã diễn ra và kết thúc. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trận Chung kết đã kết thúc và giải đấu đã trao thưởng hoàn tất. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập điểm số các hiệp đấu (Sets hoặc ScoreP1, ScoreP2). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Điểm số không được là số âm ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Điểm số hai bên không thể bằng nhau ({scoreP1} - {scoreP2}). Trong thể thức loại trực tiếp, mỗi hiệp bắt buộc phải có bên chiến thắng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Cầu lông có điểm số tối đa trong 1 hiệp là 30 điểm (theo luật BWF). Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Cầu lông yêu cầu bên thắng hiệp phải đạt tối thiểu 21 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Cầu lông khi tỷ số 20-20 phải cách biệt tối thiểu 2 điểm mới thắng (VD: 22-20). Điểm ({scoreP1} - {scoreP2}) không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Cầu lông trong loạt điểm mở rộng (từ 20-20 đến 29-29) bên thắng phải cách biệt đúng 2 điểm (VD: 22-20, 23-21,...). Điểm ({scoreP1} - {scoreP2}) không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Cầu lông chỉ kết thúc ở 30 điểm khi có loạt Deuce kéo dài (tỷ số 30-28 hoặc 30-29). Điểm ({scoreP1} - {scoreP2}) không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Bóng rổ điểm số tối đa không được vượt quá 250 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Bóng đá số bàn thắng tối đa không được vượt quá 30. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Pickleball điểm số tối đa trong 1 hiệp không được vượt quá 30 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Pickleball yêu cầu bên thắng phải đạt tối thiểu 11 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Pickleball yêu cầu bên thắng phải cách biệt tối thiểu 2 điểm. Điểm ({scoreP1} - {scoreP2}) không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Bóng bàn điểm số tối đa trong 1 hiệp không được vượt quá 30 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Bóng bàn yêu cầu bên thắng phải đạt tối thiểu 11 điểm. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Bóng bàn yêu cầu bên thắng phải cách biệt tối thiểu 2 điểm. Điểm ({scoreP1} - {scoreP2}) không hợp lệ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Môn Tennis điểm số không được vượt quá 30. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Hiệp {setNumber}: Điểm số không được vượt quá 99. Điểm nhập: ({scoreP1} - {scoreP2}). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tổng số hiệp thắng của hai đấu thủ đang hòa ({setsWonP1} - {setsWonP2}). Trong giải đấu loại trực tiếp (Knockout), kết quả trận đấu không thể hòa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Đấu thủ thắng được chỉ định không hợp lệ. Theo điểm các hiệp ({setsWonP1} - {setsWonP2}), bên chiến thắng phải là '{expectedWinner}'. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền cập nhật điểm cho trận đấu của giải cơ sở này. |
| **403** | Không có quyền | Giải đấu đang bị Quản trị viên tạm khóa. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Trận đấu không tồn tại. |
| **500** | Lỗi hệ thống | Lỗi hệ thống (trả về nội dung lỗi chi tiết) |

## 19.3. Phân sân đấu và khung giờ cho trận đấu (CourtSlot)

| **Endpoint** | **PUT /api/v1/matches/{matchId}/assign-court** |
|---|---|
| **Chức năng** | Phân sân đấu và khung giờ cho trận đấu (CourtSlot) |
| **Mục đích** | Phân sân đấu và khung giờ cho trận đấu (CourtSlot). Dành cho Owner, Admin. |
| **Quyền truy cập** | Role: Owner, Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| matchId | Route | Guid (uuid) | Có | |

**Body (JSON) — AssignMatchCourtRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtSlotId | Guid (uuid) | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Phân sân thi đấu cho trận thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Giải đấu đã bị hủy. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trận đấu đã kết thúc, không thể phân sân. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trận đấu đã được phân vào ca sân này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Sân đấu được chọn không thuộc cơ sở tổ chức giải này. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân đã bắt đầu hoặc đã qua, hãy chọn ca khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Khung giờ này đã được giữ cho giải đấu khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân đã có khách đặt, hãy chọn ca khác hoặc hủy đơn của khách trước.Ca sân đã được giữ cho trận đấu khác.Ca sân đang khóa / bảo trì, hãy mở lại ca hoặc chọn ca khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ca sân đã được giữ cho trận đấu khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền phân sân cho trận đấu của cơ sở này. |
| **403** | Không có quyền | Giải đấu đang bị Quản trị viên tạm khóa. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Trận đấu không tồn tại. |
| **404** | Không tìm thấy | Khung giờ / Sân đấu không tồn tại. |
| **409** | Xung đột / trùng lặp | Ca sân vừa được người khác đặt / giữ, hãy chọn ca khác. |
