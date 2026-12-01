# 3. Xác thực & tài khoản cá nhân

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/auth/register | Đăng ký tài khoản mới (Player / CourtOwner) |
| POST | /api/auth/register-admin | Tạo tài khoản Quản trị viên (Chỉ Admin mới có quyền thực hiện) |
| POST | /api/auth/login | Đăng nhập (Hỗ trợ Username / Email / Số điện thoại) |
| POST | /api/auth/send-otp | Gửi mã OTP xác thực số điện thoại (cho REGISTER hoặc FORGOT_PASSWORD) |
| POST | /api/auth/verify-otp | Kiểm tra và xác thực mã OTP |
| POST | /api/auth/forgot-password | Yêu cầu quên mật khẩu (gửi mã OTP về Số điện thoại / Email) |
| POST | /api/auth/reset-password | Đặt lại mật khẩu mới bằng mã OTP |
| POST | /api/auth/refresh-token | Làm mới Access Token bằng Refresh Token |
| POST | /api/auth/google | Đăng nhập / đăng ký bằng Google |
| POST | /api/auth/facebook | Đăng nhập / đăng ký bằng Facebook |
| POST | /api/auth/me/phone | Tài khoản Google/Facebook bổ sung số điện thoại |
| POST | /api/auth/set-password | Tài khoản Google/Facebook đặt mật khẩu lần đầu (HasPassword = false) |
| POST | /api/auth/change-password | Đổi mật khẩu cho người dùng hiện tại đang đăng nhập |
| POST | /api/auth/logout | Đăng xuất |
| GET | /api/auth/me | Lấy thông tin cá nhân của tài khoản đang đăng nhập |
| PUT | /api/auth/me | Cập nhật thông tin cá nhân (FullName, AvatarUrl) |
| POST | /api/auth/me/avatar | Tải ảnh đại diện lên (multipart/form-data, field "file" |
| DELETE | /api/auth/me | Tự xóa tài khoản (xóa mềm) |

## 3.1. Đăng ký tài khoản mới (Player / CourtOwner)

| **Endpoint** | **POST /api/auth/register** |
|---|---|
| **Chức năng** | Đăng ký tài khoản mới (Player / CourtOwner) |
| **Mục đích** | Đăng ký tài khoản mới (Player / CourtOwner). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — RegisterRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| username | string | Không | |
| password | string | Không | |
| fullName | string | Không | |
| phone | string | Không | |
| email | string | Không | |
| role | string? | Không | |
| otpCode | string? | Không | |
| sports | System.Collections.Generic.List\<SportProfileItem\>? | Không | Môn yêu thích + trình độ tự đánh giá (không bắt buộc, tối đa 10). Cấu trúc: xem Phụ lục SportProfileItem |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đăng ký tài khoản thành công. Số điện thoại đã được xác thực. |
| **200** | Thành công | Đăng ký tài khoản thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên đăng nhập không hợp lệ. Phải viết liền không dấu, từ 3-30 ký tự, chỉ chứa chữ cái, số, dấu chấm (.) hoặc gạch dưới (\_). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không đúng định dạng Việt Nam (ví dụ: 0912345678 hoặc +84912345678). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Email không đúng định dạng (phải chứa ký tự '@' và tên miền hợp lệ như .com). |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Họ và tên không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu phải có ít nhất 6 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên đăng nhập đã tồn tại. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại này đã được sử dụng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Email này đã được sử dụng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mã OTP xác thực số điện thoại không chính xác hoặc đã hết hạn. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **500** | Lỗi hệ thống | Vai trò người dùng không hợp lệ hoặc chưa được cấu hình. |

## 3.2. Tạo tài khoản Quản trị viên (Chỉ Admin mới có quyền thực hiện)

| **Endpoint** | **POST /api/auth/register-admin** |
|---|---|
| **Chức năng** | Tạo tài khoản Quản trị viên (Chỉ Admin mới có quyền thực hiện) |
| **Mục đích** | Tạo tài khoản Quản trị viên (Chỉ Admin mới có quyền thực hiện). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — RegisterRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| username | string | Không | |
| password | string | Không | |
| fullName | string | Không | |
| phone | string | Không | |
| email | string | Không | |
| role | string? | Không | |
| otpCode | string? | Không | |
| sports | System.Collections.Generic.List\<SportProfileItem\>? | Không | Môn yêu thích + trình độ tự đánh giá (không bắt buộc, tối đa 10). Cấu trúc: xem Phụ lục SportProfileItem |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Tạo tài khoản Quản trị viên (Admin) thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tên đăng nhập, email hoặc số điện thoại đã tồn tại trong hệ thống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **403** | Không có quyền | Bạn không có quyền tạo tài khoản Quản trị viên (Chỉ Admin mới có thể thực hiện thao tác này). |
| **500** | Lỗi hệ thống | Cấu hình vai trò Admin không tồn tại. |

## 3.3. Đăng nhập (Hỗ trợ Username / Email / Số điện thoại)

| **Endpoint** | **POST /api/auth/login** |
|---|---|
| **Chức năng** | Đăng nhập (Hỗ trợ Username / Email / Số điện thoại) |
| **Mục đích** | Đăng nhập (Hỗ trợ Username / Email / Số điện thoại). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — LoginRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| username | string | Không | |
| password | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LoginResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| token | string | |
| refreshToken | string? | |
| expiresIn | int | |
| userId | Guid (uuid) | |
| username | string | |
| fullName | string | |
| role | string | |
| phone | string? | |
| email | string? | |
| isPhoneVerified | bool | |
| isNewUser | bool | Tài khoản vừa được tạo qua Google/Facebook |
| needsPhone | bool | Chưa có số điện thoại (tài khoản mạng xã hội): cần gọi POST /api/auth/me/phone trước khi đặt sân |
| hasPassword | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đăng nhập thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Tên đăng nhập, email, số điện thoại hoặc mật khẩu không chính xác. |
| **403** | Không có quyền | Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ. |

## 3.4. Gửi mã OTP xác thực số điện thoại (cho REGISTER hoặc FORGOT_PASSWORD)

| **Endpoint** | **POST /api/auth/send-otp** |
|---|---|
| **Chức năng** | Gửi mã OTP xác thực số điện thoại (cho REGISTER hoặc FORGOT_PASSWORD) |
| **Mục đích** | Gửi mã OTP xác thực số điện thoại (cho REGISTER hoặc FORGOT_PASSWORD). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SendOtpRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| phone | string | Có | |
| type | string | Có | Loại xác thực: "REGISTER", "FORGOT_PASSWORD", "CHANGE_PHONE" |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Mã OTP đã được gửi đến số điện thoại {cleanPhone}. Mã có hiệu lực trong 5 phút. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không đúng định dạng Việt Nam. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại này đã được sử dụng bởi một tài khoản khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **404** | Không tìm thấy | Không tìm thấy tài khoản nào gắn với số điện thoại này. |
| **429** | Quá nhiều yêu cầu | Vui lòng chờ ít nhất 60 giây trước khi yêu cầu mã OTP mới. |

## 3.5. Kiểm tra và xác thực mã OTP

| **Endpoint** | **POST /api/auth/verify-otp** |
|---|---|
| **Chức năng** | Kiểm tra và xác thực mã OTP |
| **Mục đích** | Kiểm tra và xác thực mã OTP. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — VerifyOtpRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| phone | string | Có | |
| otpCode | string | Có | |
| type | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: VerifyOtpResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| verified | bool | |
| phone | string | |
| verificationToken | string? | |
| message | string | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Xác thực mã OTP thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mã OTP không chính xác hoặc đã hết hạn. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |

## 3.6. Yêu cầu quên mật khẩu (gửi mã OTP về Số điện thoại / Email)

| **Endpoint** | **POST /api/auth/forgot-password** |
|---|---|
| **Chức năng** | Yêu cầu quên mật khẩu (gửi mã OTP về Số điện thoại / Email) |
| **Mục đích** | Yêu cầu quên mật khẩu (gửi mã OTP về Số điện thoại / Email). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — ForgotPasswordRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| identifier | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Mã OTP đã được gửi đến số điện thoại {cleanPhone}. Mã có hiệu lực trong 5 phút. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không đúng định dạng Việt Nam. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại này đã được sử dụng bởi một tài khoản khác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **404** | Không tìm thấy | Không tìm thấy tài khoản nào khớp với số điện thoại hoặc email đã cung cấp. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản nào gắn với số điện thoại này. |
| **429** | Quá nhiều yêu cầu | Vui lòng chờ ít nhất 60 giây trước khi yêu cầu mã OTP mới. |

## 3.7. Đặt lại mật khẩu mới bằng mã OTP

| **Endpoint** | **POST /api/auth/reset-password** |
|---|---|
| **Chức năng** | Đặt lại mật khẩu mới bằng mã OTP |
| **Mục đích** | Đặt lại mật khẩu mới bằng mã OTP. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — ResetPasswordRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| phone | string | Có | |
| otpCode | string | Có | |
| newPassword | string | Có | tối thiểu 6 ký tự |
| confirmPassword | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đặt lại mật khẩu thành công. Tất cả các phiên đăng nhập cũ đã được đăng xuất. Bạn có thể đăng nhập bằng mật khẩu mới. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu mới phải có ít nhất 6 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Xác nhận mật khẩu mới không trùng khớp. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mã OTP không chính xác hoặc đã hết hạn. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **404** | Không tìm thấy | Không tìm thấy tài khoản để đặt lại mật khẩu. |

## 3.8. Làm mới Access Token bằng Refresh Token

| **Endpoint** | **POST /api/auth/refresh-token** |
|---|---|
| **Chức năng** | Làm mới Access Token bằng Refresh Token |
| **Mục đích** | Làm mới Access Token bằng Refresh Token. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — RefreshTokenRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| refreshToken | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LoginResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| token | string | |
| refreshToken | string? | |
| expiresIn | int | |
| userId | Guid (uuid) | |
| username | string | |
| fullName | string | |
| role | string | |
| phone | string? | |
| email | string? | |
| isPhoneVerified | bool | |
| isNewUser | bool | Tài khoản vừa được tạo qua Google/Facebook |
| needsPhone | bool | Chưa có số điện thoại (tài khoản mạng xã hội): cần gọi POST /api/auth/me/phone trước khi đặt sân |
| hasPassword | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Làm mới mã truy cập thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Refresh Token không hợp lệ hoặc đã hết hạn. |
| **403** | Không có quyền | Tài khoản của bạn đã bị khóa hoặc ngừng hoạt động. |

## 3.9. Đăng nhập / đăng ký bằng Google

| **Endpoint** | **POST /api/auth/google** |
|---|---|
| **Chức năng** | Đăng nhập / đăng ký bằng Google |
| **Mục đích** | Đăng nhập / đăng ký bằng Google: gửi idToken lấy từ Google Sign-In. NeedsPhone = true thì cần bổ sung SĐT. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SocialLoginRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| token | string | Không | |
| role | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LoginResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| token | string | |
| refreshToken | string? | |
| expiresIn | int | |
| userId | Guid (uuid) | |
| username | string | |
| fullName | string | |
| role | string | |
| phone | string? | |
| email | string? | |
| isPhoneVerified | bool | |
| isNewUser | bool | Tài khoản vừa được tạo qua Google/Facebook |
| needsPhone | bool | Chưa có số điện thoại (tài khoản mạng xã hội): cần gọi POST /api/auth/me/phone trước khi đặt sân |
| hasPassword | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Tạo tài khoản và đăng nhập thành công. |
| **200** | Thành công | Đăng nhập thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thiếu idToken của Google. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Google không hợp lệ hoặc đã hết hạn. |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Google không dành cho ứng dụng này. |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Google đã hết hạn. |
| **403** | Không có quyền | Tài khoản liên kết đã bị xóa. |
| **403** | Không có quyền | Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ. |
| **502** | Lỗi từ dịch vụ bên ngoài | Không kết nối được tới Google, vui lòng thử lại. |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Đăng nhập Google chưa được cấu hình (Auth:Google:ClientIds). |

## 3.10. Đăng nhập / đăng ký bằng Facebook

| **Endpoint** | **POST /api/auth/facebook** |
|---|---|
| **Chức năng** | Đăng nhập / đăng ký bằng Facebook |
| **Mục đích** | Đăng nhập / đăng ký bằng Facebook: gửi accessToken lấy từ Facebook Login. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SocialLoginRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| token | string | Không | |
| role | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: LoginResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| token | string | |
| refreshToken | string? | |
| expiresIn | int | |
| userId | Guid (uuid) | |
| username | string | |
| fullName | string | |
| role | string | |
| phone | string? | |
| email | string? | |
| isPhoneVerified | bool | |
| isNewUser | bool | Tài khoản vừa được tạo qua Google/Facebook |
| needsPhone | bool | Chưa có số điện thoại (tài khoản mạng xã hội): cần gọi POST /api/auth/me/phone trước khi đặt sân |
| hasPassword | bool | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Tạo tài khoản và đăng nhập thành công. |
| **200** | Thành công | Đăng nhập thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Thiếu accessToken của Facebook. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Facebook không hợp lệ hoặc đã hết hạn. |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Facebook không dành cho ứng dụng này. |
| **401** | Chưa đăng nhập / token không hợp lệ | Không lấy được thông tin tài khoản Facebook. |
| **401** | Chưa đăng nhập / token không hợp lệ | Token Facebook không hợp lệ. |
| **403** | Không có quyền | Tài khoản liên kết đã bị xóa. |
| **403** | Không có quyền | Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ. |
| **502** | Lỗi từ dịch vụ bên ngoài | Không kết nối được tới Facebook, vui lòng thử lại. |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Đăng nhập Facebook chưa được cấu hình (Auth:Facebook:AppId / AppSecret). |

## 3.11. Tài khoản Google/Facebook bổ sung số điện thoại

| **Endpoint** | **POST /api/auth/me/phone** |
|---|---|
| **Chức năng** | Tài khoản Google/Facebook bổ sung số điện thoại |
| **Mục đích** | Tài khoản Google/Facebook bổ sung số điện thoại: gọi send-otp (type REGISTER) trước rồi gửi mã OTP. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — AddPhoneRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| phone | string | Không | |
| otpCode | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã cập nhật và xác thực số điện thoại. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại không đúng định dạng Việt Nam. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập mã OTP. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản đã có số điện thoại đã xác thực. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số điện thoại này đã được sử dụng. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mã OTP không chính xác hoặc đã hết hạn. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |

## 3.12. Tài khoản Google/Facebook đặt mật khẩu lần đầu (HasPassword = false)

| **Endpoint** | **POST /api/auth/set-password** |
|---|---|
| **Chức năng** | Tài khoản Google/Facebook đặt mật khẩu lần đầu (HasPassword = false) |
| **Mục đích** | Tài khoản Google/Facebook đặt mật khẩu lần đầu (HasPassword = false). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — SetPasswordRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| newPassword | string | Không | |
| confirmPassword | string | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đặt mật khẩu thành công. Bạn có thể đăng nhập bằng tên đăng nhập / email và mật khẩu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu mới phải có ít nhất 6 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Xác nhận mật khẩu mới không khớp. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản đã có mật khẩu, vui lòng dùng chức năng đổi mật khẩu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |

## 3.13. Đổi mật khẩu cho người dùng hiện tại đang đăng nhập

| **Endpoint** | **POST /api/auth/change-password** |
|---|---|
| **Chức năng** | Đổi mật khẩu cho người dùng hiện tại đang đăng nhập |
| **Mục đích** | Đổi mật khẩu cho người dùng hiện tại đang đăng nhập. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — ChangePasswordRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| oldPassword | string | Có | |
| newPassword | string | Có | tối thiểu 6 ký tự |
| confirmPassword | string | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đổi mật khẩu thành công. Vui lòng sử dụng mật khẩu mới cho lần đăng nhập tiếp theo. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu mới phải có ít nhất 6 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Xác nhận mật khẩu mới không khớp. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản đăng nhập bằng Google/Facebook chưa có mật khẩu. Vui lòng dùng chức năng đặt mật khẩu. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu hiện tại không chính xác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu mới không được trùng với mật khẩu cũ. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |

## 3.14. Đăng xuất

| **Endpoint** | **POST /api/auth/logout** |
|---|---|
| **Chức năng** | Đăng xuất |
| **Mục đích** | Đăng xuất: Vô hiệu hóa phiên làm việc và thu hồi Refresh Token trên máy chủ. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đăng xuất thành công. Phiên làm việc đã được hủy. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 3.15. Lấy thông tin cá nhân của tài khoản đang đăng nhập

| **Endpoint** | **GET /api/auth/me** |
|---|---|
| **Chức năng** | Lấy thông tin cá nhân của tài khoản đang đăng nhập |
| **Mục đích** | Lấy thông tin cá nhân của tài khoản đang đăng nhập. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UserProfileResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| hasPassword | bool | |
| hasGoogle | bool | |
| hasFacebook | bool | |
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| walletBalance | decimal | |
| roleId | Guid (uuid) | |
| roleName | string | |
| isActive | bool | |
| isPhoneVerified | bool | |
| createdAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |
| sports | System.Collections.Generic.List\<UserSportResponse\> | Môn yêu thích + trình độ tự đánh giá. Cấu trúc: xem Phụ lục UserSportResponse |
| ownerVerificationStatus | string? | Chỉ với chủ sân: NOT_SUBMITTED \| PENDING \| APPROVED \| REJECTED (phải APPROVED mới tạo được cơ sở) |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Lấy thông tin tài khoản thành công. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |

## 3.16. Cập nhật thông tin cá nhân (FullName, AvatarUrl)

| **Endpoint** | **PUT /api/auth/me** |
|---|---|
| **Chức năng** | Cập nhật thông tin cá nhân (FullName, AvatarUrl) |
| **Mục đích** | Cập nhật thông tin cá nhân (FullName, AvatarUrl). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — UpdateProfileRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| fullName | string? | Không | |
| avatarUrl | string? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UserProfileResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| hasPassword | bool | |
| hasGoogle | bool | |
| hasFacebook | bool | |
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| walletBalance | decimal | |
| roleId | Guid (uuid) | |
| roleName | string | |
| isActive | bool | |
| isPhoneVerified | bool | |
| createdAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |
| sports | System.Collections.Generic.List\<UserSportResponse\> | Môn yêu thích + trình độ tự đánh giá. Cấu trúc: xem Phụ lục UserSportResponse |
| ownerVerificationStatus | string? | Chỉ với chủ sân: NOT_SUBMITTED \| PENDING \| APPROVED \| REJECTED (phải APPROVED mới tạo được cơ sở) |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Cập nhật thông tin tài khoản thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |

## 3.17. Tải ảnh đại diện lên (multipart/form-data, field "file"

| **Endpoint** | **POST /api/auth/me/avatar** |
|---|---|
| **Chức năng** | Tải ảnh đại diện lên (multipart/form-data, field "file" |
| **Mục đích** | Tải ảnh đại diện lên (multipart/form-data, field "file"; JPG/PNG/WEBP, tối đa 5MB). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | multipart/form-data |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| file | Form | file | Có | Gửi dạng multipart/form-data |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UserProfileResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| hasPassword | bool | |
| hasGoogle | bool | |
| hasFacebook | bool | |
| id | Guid (uuid) | |
| username | string | |
| fullName | string | |
| phone | string | |
| email | string | |
| avatarUrl | string? | |
| fairPlayScore | decimal | |
| walletBalance | decimal | |
| roleId | Guid (uuid) | |
| roleName | string | |
| isActive | bool | |
| isPhoneVerified | bool | |
| createdAt | DateTimeOffset | |
| modifiedAt | DateTimeOffset? | |
| sports | System.Collections.Generic.List\<UserSportResponse\> | Môn yêu thích + trình độ tự đánh giá. Cấu trúc: xem Phụ lục UserSportResponse |
| ownerVerificationStatus | string? | Chỉ với chủ sân: NOT_SUBMITTED \| PENDING \| APPROVED \| REJECTED (phải APPROVED mới tạo được cơ sở) |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Lấy thông tin tài khoản thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ảnh để tải lên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ảnh đại diện không được vượt quá 5MB. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |
| **500** | Lỗi hệ thống | Tải ảnh lên thất bại, vui lòng thử lại sau. |

## 3.18. Tự xóa tài khoản (xóa mềm)

| **Endpoint** | **DELETE /api/auth/me** |
|---|---|
| **Chức năng** | Tự xóa tài khoản (xóa mềm) |
| **Mục đích** | Tự xóa tài khoản (xóa mềm). Yêu cầu nhập lại mật khẩu; bị chặn nếu còn booking sắp tới, còn số dư ví hoặc đang sở hữu cơ sở. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — DeleteMyAccountRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| password | string? | Không | Bắt buộc với tài khoản có mật khẩu; tài khoản Google/Facebook chưa đặt mật khẩu thì bỏ trống |
| reason | string? | Không | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Tài khoản của bạn đã được xóa thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Tài khoản Quản trị viên không thể tự xóa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Mật khẩu xác nhận không chính xác. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn còn lịch đặt sân chưa diễn ra. Vui lòng hủy hoặc hoàn tất trước khi xóa tài khoản. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ví của bạn vẫn còn số dư. Vui lòng sử dụng hoặc rút hết tiền trước khi xóa tài khoản. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bạn đang sở hữu cơ sở thể thao. Vui lòng liên hệ Quản trị viên để xử lý trước khi xóa tài khoản. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy thông tin tài khoản. |
