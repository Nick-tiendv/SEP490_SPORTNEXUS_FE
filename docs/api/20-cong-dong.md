# 20. Cộng đồng

*Cộng đồng: bài viết (có thể chia sẻ kèo LFG / giải đấu), bình luận lồng 1 cấp, lượt thích*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/community/posts | News feed |
| GET | /api/v1/community/my-posts | Bài viết của tôi (có phân trang) |
| GET | /api/v1/community/users/{userId}/posts | Bài viết của một người dùng (có phân trang) |
| GET | /api/v1/community/posts/{postId} | Chi tiết bài viết |
| POST | /api/v1/community/posts | Đăng bài (nội dung tối đa 5000 ký tự, tối đa 10 ảnh) |
| PUT | /api/v1/community/posts/{postId} | Sửa bài viết của mình (gửi field nào sửa field đó) |
| DELETE | /api/v1/community/posts/{postId} | Xóa bài viết của mình |
| POST | /api/v1/community/posts/images | Tải 1 ảnh lên để đính kèm bài viết (multipart/form-data, field "file" |
| POST | /api/v1/community/posts/{postId}/like | Thích bài viết |
| DELETE | /api/v1/community/posts/{postId}/like | Bỏ thích bài viết |
| GET | /api/v1/community/posts/{postId}/comments | Bình luận của bài viết |
| POST | /api/v1/community/posts/{postId}/comments | Bình luận bài viết |
| PUT | /api/v1/community/comments/{commentId} | Sửa bình luận của mình |
| DELETE | /api/v1/community/comments/{commentId} | Xóa bình luận của mình, hoặc bình luận trong bài viết của mình (xóa kèm các câu trả lời) |

## 20.1. News feed

| **Endpoint** | **GET /api/v1/community/posts** |
|---|---|
| **Chức năng** | News feed |
| **Mục đích** | News feed. Lọc: sportCategoryId, authorId, keyword (nội dung / tên tác giả). sortBy: newest (mặc định) \| hot (nhiều tương tác trong 7 ngày). Có phân trang. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| sportCategoryId | Query | Guid (uuid)? | Không | |
| authorId | Query | Guid (uuid)? | Không | |
| keyword | Query | string? | Không | Tìm trong nội dung bài viết hoặc tên tác giả |
| sortBy | Query | string? | Không | newest (mặc định) \| hot (nhiều tương tác trong 7 ngày gần nhất) |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ PostResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có bài viết nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: newest, hot. |

## 20.2. Bài viết của tôi (có phân trang)

| **Endpoint** | **GET /api/v1/community/my-posts** |
|---|---|
| **Chức năng** | Bài viết của tôi (có phân trang) |
| **Mục đích** | Bài viết của tôi (có phân trang). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 10 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ PostResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có bài viết nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: newest, hot. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |

## 20.3. Bài viết của một người dùng (có phân trang)

| **Endpoint** | **GET /api/v1/community/users/{userId}/posts** |
|---|---|
| **Chức năng** | Bài viết của một người dùng (có phân trang) |
| **Mục đích** | Bài viết của một người dùng (có phân trang). Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 10 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ PostResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có bài viết nào |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: newest, hot. |

## 20.4. Chi tiết bài viết

| **Endpoint** | **GET /api/v1/community/posts/{postId}** |
|---|---|
| **Chức năng** | Chi tiết bài viết |
| **Mục đích** | Chi tiết bài viết: số lượt thích, số bình luận, tôi đã thích chưa, kèo / giải đấu được chia sẻ. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PostResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |

## 20.5. Đăng bài (nội dung tối đa 5000 ký tự, tối đa 10 ảnh)

| **Endpoint** | **POST /api/v1/community/posts** |
|---|---|
| **Chức năng** | Đăng bài (nội dung tối đa 5000 ký tự, tối đa 10 ảnh) |
| **Mục đích** | Đăng bài (nội dung tối đa 5000 ký tự, tối đa 10 ảnh). Có thể gắn môn thể thao, chia sẻ một kèo LFG đang mở (lfgCardId) hoặc một giải đấu (tournamentId). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CreatePostRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| content | string | Có | tối đa 5000 ký tự |
| mediaUrls | List\<string\>? | Không | Link ảnh (upload trước qua POST /api/v1/community/posts/images), tối đa 10 ảnh |
| sportCategoryId | Guid (uuid)? | Không | Môn thể thao của bài (không bắt buộc) |
| lfgCardId | Guid (uuid)? | Không | Chia sẻ một kèo LFG đang mở để rủ người vào kèo |
| tournamentId | Guid (uuid)? | Không | Chia sẻ một giải đấu |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PostResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung bài viết không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung bài viết tối đa 5000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ chia sẻ được kèo đang mở, còn suất và chưa tới giờ chơi. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy môn thể thao. |
| **404** | Không tìm thấy | Không tìm thấy kèo LFG. |
| **404** | Không tìm thấy | Không tìm thấy giải đấu. |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |

## 20.6. Sửa bài viết của mình (gửi field nào sửa field đó)

| **Endpoint** | **PUT /api/v1/community/posts/{postId}** |
|---|---|
| **Chức năng** | Sửa bài viết của mình (gửi field nào sửa field đó) |
| **Mục đích** | Sửa bài viết của mình (gửi field nào sửa field đó). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdatePostRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| content | string? | Không | tối đa 5000 ký tự |
| mediaUrls | List\<string\>? | Không | Gửi danh sách mới để thay toàn bộ ảnh; gửi \[\] để xóa hết ảnh; bỏ trống = giữ nguyên |
| sportCategoryId | Guid (uuid)? | Không | |
| clearSportCategory | bool | Không | true = bỏ môn thể thao của bài |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PostResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| authorId | Guid (uuid) | |
| authorName | string | |
| authorAvatarUrl | string? | |
| content | string | |
| mediaUrls | List\<string\> | |
| sportCategoryId | Guid (uuid)? | |
| sportName | string? | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| likeCount | int | |
| commentCount | int | |
| isLikedByMe | bool | Người xem đã thích bài chưa (false nếu chưa đăng nhập) |
| isMine | bool | |
| sharedLfg | SharedLfgCardResponse? | Kèo LFG được chia sẻ (null nếu không có hoặc kèo đã bị xóa). Cấu trúc: xem Phụ lục SharedLfgCardResponse |
| sharedTournament | SharedTournamentResponse? | Giải đấu được chia sẻ. Cấu trúc: xem Phụ lục SharedTournamentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập thông tin cần sửa. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung bài viết không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể sửa bài viết của chính mình. |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |
| **404** | Không tìm thấy | Không tìm thấy môn thể thao. |

## 20.7. Xóa bài viết của mình

| **Endpoint** | **DELETE /api/v1/community/posts/{postId}** |
|---|---|
| **Chức năng** | Xóa bài viết của mình |
| **Mục đích** | Xóa bài viết của mình. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa bài viết. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể xóa bài viết của chính mình. |
| **404** | Không tìm thấy | Không tìm thấy bài viết. |

## 20.8. Tải 1 ảnh lên để đính kèm bài viết (multipart/form-data, field "file"

| **Endpoint** | **POST /api/v1/community/posts/images** |
|---|---|
| **Chức năng** | Tải 1 ảnh lên để đính kèm bài viết (multipart/form-data, field "file" |
| **Mục đích** | Tải 1 ảnh lên để đính kèm bài viết (multipart/form-data, field "file"; JPG/PNG/WEBP, tối đa 5MB). Trả về url để đưa vào mediaUrls khi đăng / sửa bài. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | multipart/form-data |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| file | Form | file | Có | Gửi dạng multipart/form-data |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: UploadImageResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| url | string | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Tải ảnh lên thành công. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng chọn ảnh để tải lên. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ảnh không được vượt quá 5MB. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **500** | Lỗi hệ thống | Tải ảnh lên thất bại, vui lòng thử lại sau. |

## 20.9. Thích bài viết

| **Endpoint** | **POST /api/v1/community/posts/{postId}/like** |
|---|---|
| **Chức năng** | Thích bài viết |
| **Mục đích** | Thích bài viết. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã thích bài viết. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |
| **409** | Xung đột / trùng lặp | Bạn đã thích bài viết này. |

## 20.10. Bỏ thích bài viết

| **Endpoint** | **DELETE /api/v1/community/posts/{postId}/like** |
|---|---|
| **Chức năng** | Bỏ thích bài viết |
| **Mục đích** | Bỏ thích bài viết. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã bỏ thích bài viết. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Bạn chưa thích bài viết này. |

## 20.11. Bình luận của bài viết

| **Endpoint** | **GET /api/v1/community/posts/{postId}/comments** |
|---|---|
| **Chức năng** | Bình luận của bài viết |
| **Mục đích** | Bình luận của bài viết: phân trang theo bình luận gốc (cũ trước), mỗi bình luận kèm các câu trả lời. Dành cho mọi người (không cần đăng nhập). |
| **Quyền truy cập** | Không cần đăng nhập |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |
| page | Query | int | Không | Mặc định: 1 |
| pageSize | Query | int | Không | Mặc định: 20 |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ CommentResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| postId | Guid (uuid) | |
| parentCommentId | Guid (uuid)? | |
| userId | Guid (uuid) | |
| userName | string | |
| userAvatarUrl | string? | |
| content | string | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| isMine | bool | |
| replies | List\<CommentResponse\> | Các câu trả lời (chỉ có ở bình luận gốc). Cấu trúc: xem Phụ lục CommentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Chưa có bình luận nào |
| **200** | Thành công | Success |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |

## 20.12. Bình luận bài viết

| **Endpoint** | **POST /api/v1/community/posts/{postId}/comments** |
|---|---|
| **Chức năng** | Bình luận bài viết |
| **Mục đích** | Bình luận bài viết. Truyền parentCommentId để trả lời một bình luận (lồng 1 cấp). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| postId | Route | Guid (uuid) | Có | |

**Body (JSON) — CreateCommentRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| content | string | Có | tối đa 1000 ký tự |
| parentCommentId | Guid (uuid)? | Không | Trả lời một bình luận (chỉ lồng 1 cấp) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CommentResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| postId | Guid (uuid) | |
| parentCommentId | Guid (uuid)? | |
| userId | Guid (uuid) | |
| userName | string | |
| userAvatarUrl | string? | |
| content | string | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| isMine | bool | |
| replies | List\<CommentResponse\> | Các câu trả lời (chỉ có ở bình luận gốc). Cấu trúc: xem Phụ lục CommentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **201** | Tạo mới thành công | Đã bình luận. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung bình luận không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bình luận tối đa 1000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **404** | Không tìm thấy | Không tìm thấy bài viết hoặc bài đã bị gỡ. |
| **404** | Không tìm thấy | Không tìm thấy bình luận cần trả lời. |

## 20.13. Sửa bình luận của mình

| **Endpoint** | **PUT /api/v1/community/comments/{commentId}** |
|---|---|
| **Chức năng** | Sửa bình luận của mình |
| **Mục đích** | Sửa bình luận của mình. Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| commentId | Route | Guid (uuid) | Có | |

**Body (JSON) — UpdateCommentRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| content | string | Có | tối đa 1000 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CommentResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| postId | Guid (uuid) | |
| parentCommentId | Guid (uuid)? | |
| userId | Guid (uuid) | |
| userName | string | |
| userAvatarUrl | string? | |
| content | string | |
| createdAt | DateTimeOffset | |
| updatedAt | DateTimeOffset? | |
| isMine | bool | |
| replies | List\<CommentResponse\> | Các câu trả lời (chỉ có ở bình luận gốc). Cấu trúc: xem Phụ lục CommentResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã sửa bình luận. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Nội dung bình luận không được để trống. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Bình luận tối đa 1000 ký tự. |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể sửa bình luận của chính mình. |
| **404** | Không tìm thấy | Không tìm thấy bình luận. |

## 20.14. Xóa bình luận của mình, hoặc bình luận trong bài viết của mình (xóa kèm các câu trả lời)

| **Endpoint** | **DELETE /api/v1/community/comments/{commentId}** |
|---|---|
| **Chức năng** | Xóa bình luận của mình, hoặc bình luận trong bài viết của mình (xóa kèm các câu trả lời) |
| **Mục đích** | Xóa bình luận của mình, hoặc bình luận trong bài viết của mình (xóa kèm các câu trả lời). Dành cho người dùng đã đăng nhập. |
| **Quyền truy cập** | Cần đăng nhập (mọi role) |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| commentId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã xóa bình luận và {Count} câu trả lời. |
| **200** | Thành công | Đã xóa bình luận. |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn chỉ có thể xóa bình luận của mình hoặc bình luận trong bài viết của mình. |
| **404** | Không tìm thấy | Không tìm thấy bình luận. |
