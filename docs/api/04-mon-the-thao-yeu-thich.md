# 4. Môn thể thao yêu thích

*Môn yêu thích + trình độ tự đánh giá của người dùng*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/auth/me/sports | Danh sách môn thể thao yêu thích và trình độ của tôi |
| PUT | /api/auth/me/sports | Thay toàn bộ môn yêu thích (tối đa 10) |

## 4.1. Danh sách môn thể thao yêu thích và trình độ của tôi

| **Endpoint** | **GET /api/auth/me/sports** |
|---|---|
| **Chức năng** | Danh sách môn thể thao yêu thích và trình độ của tôi |
| **Mục đích** | Danh sách môn thể thao yêu thích và trình độ của tôi. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ UserSportResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| skillLevel | string | BEGINNER \| INTERMEDIATE \| ADVANCED \| PROFESSIONAL |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa chọn môn yêu thích nào |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 4.2. Thay toàn bộ môn yêu thích (tối đa 10)

| **Endpoint** | **PUT /api/auth/me/sports** |
|---|---|
| **Chức năng** | Thay toàn bộ môn yêu thích (tối đa 10) |
| **Mục đích** | Thay toàn bộ môn yêu thích (tối đa 10). skillLevel: BEGINNER \| INTERMEDIATE \| ADVANCED \| PROFESSIONAL. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — UpdateUserSportsRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| sports | List\<SportProfileItem\> | Không | Danh sách môn yêu thích (thay thế toàn bộ, tối đa 10); mảng rỗng = bỏ hết. Cấu trúc: xem Phụ lục SportProfileItem |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ UserSportResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| sportCategoryId | Guid (uuid) | |
| sportName | string | |
| skillLevel | string | BEGINNER \| INTERMEDIATE \| ADVANCED \| PROFESSIONAL |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật môn yêu thích |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ chọn tối đa 10 môn |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mỗi môn chỉ chọn 1 lần |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Trình độ chỉ nhận: {danh sách giá trị hợp lệ} |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |
