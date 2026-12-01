# 38. Admin - Quản lý ví & dòng tiền

*Admin quản lý ví: xem mọi ví và giao dịch, điều chỉnh số dư (bắt buộc lý do), thống kê dòng tiền, chạy ngay việc chuyển tiền đặt sân đến hạn cho chủ sân*

| **Method** | **Đường dẫn** | **Chức năng** |
|---|---|---|
| GET | /api/v1/admin/wallets | Danh sách ví |
| GET | /api/v1/admin/wallets/statistics | Thống kê dòng tiền (from / to theo giờ Việt Nam, mặc định 30 ngày) |
| GET | /api/v1/admin/wallets/transactions | Mọi giao dịch |
| GET | /api/v1/admin/wallets/settings/commission | % hoa hồng nền tảng trên đơn đặt sân (mặc định 5%) |
| PUT | /api/v1/admin/wallets/settings/commission | Đổi % hoa hồng (0 - 50) |
| POST | /api/v1/admin/wallets/settlements/run | Chạy ngay việc chuyển tiền đặt sân đến hạn cho chủ sân (worker vẫn tự chạy định kỳ) |
| GET | /api/v1/admin/wallets/{userId} | Chi tiết ví của 1 tài khoản |
| POST | /api/v1/admin/wallets/{userId}/adjust | Điều chỉnh số dư (amount dương = cộng, âm = trừ), bắt buộc lý do |

## 38.1. Danh sách ví

| **Endpoint** | **GET /api/v1/admin/wallets** |
|---|---|
| **Chức năng** | Danh sách ví |
| **Mục đích** | Danh sách ví. Lọc: keyword (tên / email / SĐT), role (Player \| Owner \| Admin), negative (ví âm). sortBy: balance_desc \| balance_asc \| frozen_desc \| recent. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| keyword | Query | string? | Không | Tìm theo tên / email / SĐT |
| role | Query | string? | Không | Player \| Owner \| Admin |
| negative | Query | bool? | Không | true: chỉ ví đang âm |
| sortBy | Query | string? | Không | balance_desc (mặc định) \| balance_asc \| frozen_desc \| recent |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminWalletListItemResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| walletId | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string | |
| email | string? | |
| phone | string? | |
| roleName | string | |
| isActive | bool | |
| balance | decimal | |
| frozenBalance | decimal | |
| transactionCount | int | |
| lastTransactionAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có ví nào phù hợp |
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | sortBy chỉ nhận: balance_desc, balance_asc, frozen_desc, recent |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.2. Thống kê dòng tiền (from / to theo giờ Việt Nam, mặc định 30 ngày)

| **Endpoint** | **GET /api/v1/admin/wallets/statistics** |
|---|---|
| **Chức năng** | Thống kê dòng tiền (from / to theo giờ Việt Nam, mặc định 30 ngày) |
| **Mục đích** | Thống kê dòng tiền (from / to theo giờ Việt Nam, mặc định 30 ngày): tổng số dư / tiền tạm giữ, tiền đặt sân đang giữ, nạp tiền, giá trị đặt sân, hoàn tiền, tiền chủ sân nhận, doanh thu nền tảng, phí giải, tiền thưởng, theo ngày và theo loại giao dịch. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| from | Query | DateTime? | Không | |
| to | Query | DateTime? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminCashFlowStatisticsResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| from | DateTime | |
| to | DateTime | |
| walletCount | int | |
| totalBalance | decimal | |
| totalFrozenBalance | decimal | |
| negativeWallets | int | Số ví đang âm (chủ sân nợ do hoàn tiền sau khi đã nhận tiền) |
| negativeAmount | decimal | |
| bookingEscrowHeld | decimal | Tiền đặt sân nền tảng đang giữ, chưa chuyển cho chủ sân |
| prizeFundsHeld | decimal | |
| totalDeposits | decimal | |
| bookingGrossValue | decimal | Tổng giá trị đơn đặt sân qua ví (GMV, không tính đơn tại quầy) |
| bookingRefunds | decimal | |
| ownerBookingEarnings | decimal | |
| platformRevenue | decimal | Doanh thu nền tảng = hoa hồng đơn đặt sân + tiền bán gói đẩy tin |
| bookingCommissionRevenue | decimal | |
| promotionRevenue | decimal | |
| currentBookingFeePercent | decimal | |
| withdrawalsCompleted | decimal | Tiền đã chuyển khoản cho người rút trong kỳ |
| withdrawalsPending | decimal | Tổng tiền các yêu cầu rút đang chờ Admin xử lý |
| pendingDeposits | decimal | Tổng tiền các lần nạp qua PayOS đang chờ chuyển khoản |
| tournamentFeesToOwners | decimal | |
| prizesPaid | decimal | |
| adminAdjustments | decimal | |
| byDay | List\<CashFlowDayItem\> | Cấu trúc: xem Phụ lục CashFlowDayItem |
| byTransactionType | List\<CashFlowTypeItem\> | Cấu trúc: xem Phụ lục CashFlowTypeItem |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Ngày bắt đầu không được sau ngày kết thúc |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Chỉ xem được tối đa 366 ngày mỗi lần |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.3. Mọi giao dịch

| **Endpoint** | **GET /api/v1/admin/wallets/transactions** |
|---|---|
| **Chức năng** | Mọi giao dịch |
| **Mục đích** | Mọi giao dịch. Lọc: userId, referenceId (mã đơn / giải / kèo), type, status, minAmount, from / to. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| type | Query | string? | Không | DEPOSIT \| FREEZE \| PAYOUT \| REFUND \| RELEASE |
| status | Query | string? | Không | Lọc theo trạng thái (vd BOOKING_EARNING, TOURNAMENT_FEE, ADMIN_ADJUST) |
| from | Query | DateTime? | Không | Khoảng ngày (giờ Việt Nam) |
| to | Query | DateTime? | Không | |
| page | Query | int | Không | |
| pageSize | Query | int | Không | |
| userId | Query | Guid (uuid)? | Không | |
| referenceId | Query | Guid (uuid)? | Không | Mã đơn / giải / kèo liên quan |
| minAmount | Query | decimal? | Không | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: PagedResponse — { page, pageSize, totalItems, totalPages, items: \[ AdminWalletTransactionResponse \] }

| **Trường (items\[\])** | **Kiểu** | **Mô tả** |
|---|---|---|
| id | Guid (uuid) | |
| type | string | DEPOSIT \| FREEZE (tạm giữ) \| PAYOUT \| REFUND \| RELEASE (tiền tạm giữ được chuyển đi) |
| amount | decimal | |
| status | string | |
| description | string | Mô tả dễ đọc của giao dịch |
| balanceChange | decimal | Số dư khả dụng thay đổi: + tiền vào, - tiền ra, 0 nếu chỉ dịch chuyển tiền đang tạm giữ |
| note | string? | |
| referenceId | Guid (uuid)? | |
| createdAt | DateTimeOffset | |
| walletId | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string | |
| roleName | string | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có giao dịch nào phù hợp |
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.4. % hoa hồng nền tảng trên đơn đặt sân (mặc định 5%)

| **Endpoint** | **GET /api/v1/admin/wallets/settings/commission** |
|---|---|
| **Chức năng** | % hoa hồng nền tảng trên đơn đặt sân (mặc định 5%) |
| **Mục đích** | % hoa hồng nền tảng trên đơn đặt sân (mặc định 5%). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CommissionSettingResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingFeePercent | decimal | |
| updatedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.5. Đổi % hoa hồng (0 - 50)

| **Endpoint** | **PUT /api/v1/admin/wallets/settings/commission** |
|---|---|
| **Chức năng** | Đổi % hoa hồng (0 - 50) |
| **Mục đích** | Đổi % hoa hồng (0 - 50); áp dụng cho các đơn được chuyển tiền cho chủ sân từ thời điểm này. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

**Body (JSON) — CommissionSettingRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bookingFeePercent | decimal | Không | % hoa hồng nền tảng trên mỗi đơn đặt sân (0 - 50) |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: CommissionSettingResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| bookingFeePercent | decimal | |
| updatedAt | DateTimeOffset? | |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | % hoa hồng phải từ 0 đến 50 |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.6. Chạy ngay việc chuyển tiền đặt sân đến hạn cho chủ sân (worker vẫn tự chạy định kỳ)

| **Endpoint** | **POST /api/v1/admin/wallets/settlements/run** |
|---|---|
| **Chức năng** | Chạy ngay việc chuyển tiền đặt sân đến hạn cho chủ sân (worker vẫn tự chạy định kỳ) |
| **Mục đích** | Chạy ngay việc chuyển tiền đặt sân đến hạn cho chủ sân (worker vẫn tự chạy định kỳ). Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

*Không có tham số.*

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: đối tượng kết quả (thường chứa id / thông tin vừa xử lý), hoặc null. Xem ví dụ thực tế trên Swagger.

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Không có đơn nào đến hạn chuyển tiền |
| **200** | Thành công | Đã chuyển tiền cho chủ sân của {settled} đơn |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |

## 38.7. Chi tiết ví của 1 tài khoản

| **Endpoint** | **GET /api/v1/admin/wallets/{userId}** |
|---|---|
| **Chức năng** | Chi tiết ví của 1 tài khoản |
| **Mục đích** | Chi tiết ví của 1 tài khoản: số dư, tổng nạp, tổng tiền vào / ra, 20 giao dịch gần nhất. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | — |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: AdminWalletDetailResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| walletId | Guid (uuid) | |
| userId | Guid (uuid) | |
| fullName | string | |
| email | string? | |
| phone | string? | |
| roleName | string | |
| isActive | bool | |
| balance | decimal | |
| frozenBalance | decimal | |
| transactionCount | int | |
| lastTransactionAt | DateTimeOffset? | |
| totalDeposited | decimal | |
| totalIn | decimal | Tổng tiền vào ví (mọi loại) |
| totalOut | decimal | Tổng tiền ra khỏi số dư (mọi loại) |
| recentTransactions | List\<AdminWalletTransactionResponse\> | Cấu trúc: xem Phụ lục AdminWalletTransactionResponse |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Success |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |

## 38.8. Điều chỉnh số dư (amount dương = cộng, âm = trừ), bắt buộc lý do

| **Endpoint** | **POST /api/v1/admin/wallets/{userId}/adjust** |
|---|---|
| **Chức năng** | Điều chỉnh số dư (amount dương = cộng, âm = trừ), bắt buộc lý do |
| **Mục đích** | Điều chỉnh số dư (amount dương = cộng, âm = trừ), bắt buộc lý do; người dùng nhận thông báo. Dành cho Admin. |
| **Quyền truy cập** | Role: Admin |
| **Content-Type** | application/json |

**Dữ liệu đầu vào**

| **Tham số** | **Vị trí** | **Kiểu** | **Bắt buộc** | **Ghi chú** |
|---|---|---|---|---|
| userId | Route | Guid (uuid) | Có | |

**Body (JSON) — AdjustWalletRequest:**

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| amount | decimal | Không | Số tiền cộng (dương) hoặc trừ (âm) |
| reason | string | Có | tối đa 500 ký tự |

**Dữ liệu đầu ra**

*Định dạng chung: { "statusCode": số, "message": chuỗi, "data": ... } — phần data:*

data: WalletResponse

| **Trường** | **Kiểu** | **Mô tả** |
|---|---|---|
| walletId | Guid (uuid) | |
| balance | decimal | |
| frozenBalance | decimal | Tiền đang tạm giữ (kèo LFG, phí giải đấu...), không dùng được cho tới khi được hoàn hoặc chuyển đi |
| availableBalance | decimal | Số dư khả dụng = Balance (FrozenBalance đã được tách riêng khỏi Balance). |
| totalBalance | decimal | Tổng tiền trong ví = Balance + FrozenBalance |

**Mã trạng thái & thông báo**

| **Mã** | **Ý nghĩa** | **Thông báo (message) từ hệ thống** |
|---|---|---|
| **200** | Thành công | Đã điều chỉnh số dư |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Vui lòng nhập lý do điều chỉnh |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số tiền điều chỉnh phải khác 0 và không vượt quá 100.000.000đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | Số dư hiện tại ({Balance}đ) không đủ để trừ {request}đ |
| **400** | Dữ liệu không hợp lệ / vi phạm nghiệp vụ | (Lỗi định dạng JSON / thiếu trường bắt buộc) — trả về dạng ValidationProblem: { title: "One or more validation errors occurred.", errors: {...} } |
| **401** | Chưa đăng nhập / token không hợp lệ | Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập để tiếp tục. |
| **403** | Không có quyền | Bạn không có quyền truy cập vào tài nguyên này. |
| **404** | Không tìm thấy | Không tìm thấy tài khoản |
