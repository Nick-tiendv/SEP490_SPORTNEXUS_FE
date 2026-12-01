# 27. Trợ lý AI

*Trợ lý AI (Google Gemini): hỏi bằng tiếng Việt tự nhiên để tìm sân trống, tìm kèo ghép, hoặc hỏi cách dùng ứng dụng. Gợi ý sân / kèo là dữ liệu thật của hệ thống*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| POST | /api/v1/ai/chat | Gửi câu hỏi |
| POST | /api/v1/ai/sessions | Tạo cuộc trò chuyện trống |
| GET | /api/v1/ai/sessions | Danh sách cuộc trò chuyện của tôi (mới nhất trước, kèm tin nhắn cuối) |
| GET | /api/v1/ai/sessions/{id}/messages | Toàn bộ tin nhắn của một cuộc trò chuyện (chỉ chủ cuộc trò chuyện xem được) |
| POST | /api/v1/ai/sessions/{id}/chat | Gửi câu hỏi trong một cuộc trò chuyện đã có |
| DELETE | /api/v1/ai/sessions/{id} | Xóa một cuộc trò chuyện |

## 27.1. Gửi câu hỏi

| **Endpoint** | **POST /api/v1/ai/chat** |
|---|---|
| **Chức năng** | Gửi câu hỏi |
| **Mục đích** | Gửi câu hỏi. sessionId bỏ trống = tạo cuộc trò chuyện mới (lấy sessionId trong kết quả để hỏi tiếp). Kết quả có reply.facilities (sân còn ca trống, dùng courtSlotId để đặt) và reply.lfgCards (kèo còn suất). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — AiChatRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| message | string | Không | Bắt buộc. Câu hỏi của người dùng (1-1000 ký tự) |
| sessionId | Guid (uuid)? | Không | Chỉ dùng cho POST /api/v1/ai/chat: bỏ trống = tạo phiên mới |
| lat | double? | Không | Vị trí hiện tại của người dùng (không bắt buộc) để ưu tiên sân / kèo gần |
| lng | double? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AiChatResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| sessionId | Guid (uuid) | |
| sessionTitle | string | |
| userMessage | AiMessageResponse | Cấu trúc: xem Phụ lục AiMessageResponse |
| reply | AiMessageResponse | Cấu trúc: xem Phụ lục AiMessageResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập câu hỏi |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Câu hỏi tối đa 1.000 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy cuộc trò chuyện |
| **429** | Quá nhiều yêu cầu | Bạn gửi câu hỏi quá nhanh, vui lòng đợi khoảng 1 phút rồi thử lại |
| **502** | Lỗi từ dịch vụ bên ngoài | Trợ lý AI tạm thời không phản hồi, vui lòng thử lại sau |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Trợ lý AI chưa được cấu hình, vui lòng thử lại sau |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Trợ lý AI đang quá tải, vui lòng thử lại sau ít phút |

## 27.2. Tạo cuộc trò chuyện trống

| **Endpoint** | **POST /api/v1/ai/sessions** |
|---|---|
| **Chức năng** | Tạo cuộc trò chuyện trống |
| **Mục đích** | Tạo cuộc trò chuyện trống. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AiSessionResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| createdAt | DateTimeOffset | |
| messageCount | int | |
| lastMessage | string? | Tin nhắn cuối cùng (cắt ngắn) để hiện trong danh sách phiên |
| lastMessageAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tạo phiên chat thành công |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 27.3. Danh sách cuộc trò chuyện của tôi (mới nhất trước, kèm tin nhắn cuối)

| **Endpoint** | **GET /api/v1/ai/sessions** |
|---|---|
| **Chức năng** | Danh sách cuộc trò chuyện của tôi (mới nhất trước, kèm tin nhắn cuối) |
| **Mục đích** | Danh sách cuộc trò chuyện của tôi (mới nhất trước, kèm tin nhắn cuối). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AiSessionResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| title | string | |
| createdAt | DateTimeOffset | |
| messageCount | int | |
| lastMessage | string? | Tin nhắn cuối cùng (cắt ngắn) để hiện trong danh sách phiên |
| lastMessageAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Bạn chưa có cuộc trò chuyện nào với trợ lý AI |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 27.4. Toàn bộ tin nhắn của một cuộc trò chuyện (chỉ chủ cuộc trò chuyện xem được)

| **Endpoint** | **GET /api/v1/ai/sessions/{id}/messages** |
|---|---|
| **Chức năng** | Toàn bộ tin nhắn của một cuộc trò chuyện (chỉ chủ cuộc trò chuyện xem được) |
| **Mục đích** | Toàn bộ tin nhắn của một cuộc trò chuyện (chỉ chủ cuộc trò chuyện xem được). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: mảng \[ AiMessageResponse \]

| **Trường (phần tử)** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| sessionId | Guid (uuid) | |
| sender | string | USER \| BOT |
| message | string | |
| intent | AiIntent? | Cấu trúc: xem Phụ lục AiIntent |
| facilities | List\<AiFacilitySuggestion\> | Cấu trúc: xem Phụ lục AiFacilitySuggestion |
| lfgCards | List\<AiLfgSuggestion\> | Cấu trúc: xem Phụ lục AiLfgSuggestion |
| createdAt | DateTimeOffset | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy cuộc trò chuyện |

## 27.5. Gửi câu hỏi trong một cuộc trò chuyện đã có

| **Endpoint** | **POST /api/v1/ai/sessions/{id}/chat** |
|---|---|
| **Chức năng** | Gửi câu hỏi trong một cuộc trò chuyện đã có |
| **Mục đích** | Gửi câu hỏi trong một cuộc trò chuyện đã có. Body giống POST /api/v1/ai/chat (bỏ qua sessionId). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| id | Route | Guid (uuid) | Có | |

**Body (JSON) — AiChatRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| message | string | Không | Bắt buộc. Câu hỏi của người dùng (1-1000 ký tự) |
| sessionId | Guid (uuid)? | Không | Chỉ dùng cho POST /api/v1/ai/chat: bỏ trống = tạo phiên mới |
| lat | double? | Không | Vị trí hiện tại của người dùng (không bắt buộc) để ưu tiên sân / kèo gần |
| lng | double? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AiChatResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| sessionId | Guid (uuid) | |
| sessionTitle | string | |
| userMessage | AiMessageResponse | Cấu trúc: xem Phụ lục AiMessageResponse |
| reply | AiMessageResponse | Cấu trúc: xem Phụ lục AiMessageResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập câu hỏi |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Câu hỏi tối đa 1.000 ký tự |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy cuộc trò chuyện |
| **429** | Quá nhiều yêu cầu | Bạn gửi câu hỏi quá nhanh, vui lòng đợi khoảng 1 phút rồi thử lại |
| **502** | Lỗi từ dịch vụ bên ngoài | Trợ lý AI tạm thời không phản hồi, vui lòng thử lại sau |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Trợ lý AI chưa được cấu hình, vui lòng thử lại sau |
| **503** | Dịch vụ chưa sẵn sàng / chưa cấu hình | Trợ lý AI đang quá tải, vui lòng thử lại sau ít phút |

## 27.6. Xóa một cuộc trò chuyện

| **Endpoint** | **DELETE /api/v1/ai/sessions/{id}** |
|---|---|
| **Chức năng** | Xóa một cuộc trò chuyện |
| **Mục đích** | Xóa một cuộc trò chuyện. Dành cho người dùng đã đăng nhập. |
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
| **200** | Thành công | Đã xóa cuộc trò chuyện |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy cuộc trò chuyện |
