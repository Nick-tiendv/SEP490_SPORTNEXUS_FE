# Danh sách endpoint theo Swagger

Sinh tự động từ `https://sep490-sportnexus-be.onrender.com/swagger/v1/swagger.json` ngày 17/11/2026: **362 endpoint**, **48 nhóm** (tag Swagger). Bổ sung ngày 23/11/2026: thêm 14 endpoint mới, tổng **376 endpoint**, **50 nhóm** (thêm nhóm AdminVoucher và OwnerTournament).

- File này là **nguồn đúng về method, đường dẫn, tham số và body gửi lên**. Mô tả nghiệp vụ, thông báo lỗi và cấu trúc response vẫn xem ở các file module (03–42) và Phụ lục 99.
- Swagger của BE **không mô tả response**: tên field trả về phải đối chiếu file module, Phụ lục 99, ghi chú BE ([50-cap-nhat-be-thang-11-2026.md](50-cap-nhat-be-thang-11-2026.md)) hoặc response thật.
- Cột **Docs**: ⚠ = endpoint chưa có trong các file module (95 endpoint), chỉ có thông tin ở đây.
- Tham số có dấu `?` đứng trước là query string; không có là path. ASP.NET không phân biệt hoa thường tên query (`From` = `from`).
- Field có `?` phía sau là nullable. Kiểu `string(uuid)` = Guid, `string(date-time)` = DateTime.
- Khi BE đổi API: tải lại swagger.json và nhờ Claude Code sinh lại file này (so với các file module để cập nhật cột Docs).

## Mục lục nhóm

[Accounts](#accounts) (8) · [AdminCommunity](#admincommunity) (5) · [AdminDashboard](#admindashboard) (1) · [AdminFacility](#adminfacility) (8) · [AdminFacilityReview](#adminfacilityreview) (5) · [AdminFairPlay](#adminfairplay) (11) · [AdminLfg](#adminlfg) (4) · [AdminMasterData](#adminmasterdata) (11) · [AdminNotification](#adminnotification) (5) · [AdminOwnerVerification](#adminownerverification) (4) · [AdminPromotion](#adminpromotion) (5) · [AdminSkillRating](#adminskillrating) (10) · [AdminTeam](#adminteam) (6) · [AdminTournament](#admintournament) (7) · [AdminVoucher](#adminvoucher) (5) · [AdminWallet](#adminwallet) (9) · [AdminWithdrawal](#adminwithdrawal) (3) · [AiAssistant](#aiassistant) (8) · [Auth](#auth) (22) · [Booking](#booking) (20) · [CheckIn](#checkin) (2) · [Community](#community) (16) · [Court](#court) (5) · [CourtSlot](#courtslot) (5) · [Facility](#facility) (20) · [FacilityReview](#facilityreview) (6) · [FairPlay](#fairplay) (3) · [Lfg](#lfg) (18) · [MasterData](#masterdata) (4) · [Match](#match) (4) · [Notification](#notification) (10) · [Onboarding](#onboarding) (2) · [OwnerDashboard](#ownerdashboard) (1) · [OwnerFacilityReview](#ownerfacilityreview) (5) · [OwnerTournament](#ownertournament) (2) · [OwnerVerification](#ownerverification) (3) · [Payment](#payment) (1) · [Promotion](#promotion) (3) · [Rating](#rating) (2) · [Recommendation](#recommendation) (2) · [Report](#report) (14) · [Review](#review) (3) · [Shop](#shop) (9) · [SkillRating](#skillrating) (5) · [Team](#team) (18) · [Tournament](#tournament) (39) · [Upload](#upload) (2) · [UserSport](#usersport) (2) · [Wallet](#wallet) (8) · [Withdrawal](#withdrawal) (5)

## Accounts

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/accounts` |  |  |  |
| POST | `/api/accounts` |  |  | **CreateAccountRequest** { username?: string, password?: string, fullName?: string, phone?: string, email?: string, avatarUrl?: string, fairPlayScore: number(double), isActive: boolean, roleId: string(uuid) } |
| GET | `/api/accounts/{id}` |  | id: string(uuid) |  |
| PUT | `/api/accounts/{id}` |  | id: string(uuid) | **UpdateAccountRequest** { username?: string, password?: string, fullName?: string, phone?: string, email?: string, avatarUrl?: string, fairPlayScore?: number(double), isActive?: boolean, roleId?: string(uuid) } |
| DELETE | `/api/accounts/{id}` |  | id: string(uuid) |  |
| GET | `/api/accounts/admin/by-phone` |  | ?phone: string |  |
| GET | `/api/accounts/lookup` |  | ?phone: string |  |
| PATCH | `/api/accounts/{id}/toggle-status` |  | id: string(uuid) |  |

## AdminCommunity

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/community/hidden` | ⚠ |  |  |
| PATCH | `/api/v1/admin/community/posts/{postId}/hide` | ⚠ | postId: string(uuid) | **HideContentRequest** { reason?: string } |
| PATCH | `/api/v1/admin/community/posts/{postId}/unhide` | ⚠ | postId: string(uuid) |  |
| PATCH | `/api/v1/admin/community/comments/{commentId}/hide` | ⚠ | commentId: string(uuid) | **HideContentRequest** { reason?: string } |
| PATCH | `/api/v1/admin/community/comments/{commentId}/unhide` | ⚠ | commentId: string(uuid) |  |

## AdminDashboard

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/dashboard` |  | ?fromDate: string(date-time), ?toDate: string(date-time) |  |

## AdminFacility

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/facilities` |  | ?Keyword: string, ?OwnerId: string(uuid), ?Status: string, ?ApprovalStatus: string, ?IsLocked: boolean, ?IsDeleted: boolean, ?SortBy: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/facilities/statistics` |  |  |  |
| GET | `/api/v1/admin/facilities/{facilityId}` |  | facilityId: string(uuid) |  |
| PATCH | `/api/v1/admin/facilities/{facilityId}/approve` |  | facilityId: string(uuid) |  |
| PATCH | `/api/v1/admin/facilities/{facilityId}/reject` |  | facilityId: string(uuid) | **RejectFacilityRequest** { reason: string } |
| PATCH | `/api/v1/admin/facilities/{facilityId}/lock` |  | facilityId: string(uuid) | **LockFacilityRequest** { reason: string, cancelUpcomingBookings: boolean } |
| PATCH | `/api/v1/admin/facilities/{facilityId}/unlock` |  | facilityId: string(uuid) |  |
| GET | `/api/v1/admin/facilities/{facilityId}/courts/statistics` | ⚠ | facilityId: string(uuid), ?from: string(date-time), ?to: string(date-time) |  |

## AdminFacilityReview

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/facility-reviews` |  | ?FacilityId: string(uuid), ?UserId: string(uuid), ?Rating: integer, ?Keyword: string, ?FromDate: string(date-time), ?ToDate: string(date-time), ?Status: string, ?Replied: boolean, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/facility-reviews/statistics` |  |  |  |
| GET | `/api/v1/admin/facility-reviews/{reviewId}` |  | reviewId: string(uuid) |  |
| PATCH | `/api/v1/admin/facility-reviews/{reviewId}/hide` |  | reviewId: string(uuid) | **HideFacilityReviewRequest** { reason: string } |
| PATCH | `/api/v1/admin/facility-reviews/{reviewId}/unhide` |  | reviewId: string(uuid) |  |

## AdminFairPlay

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/fair-play/statistics` |  |  |  |
| GET | `/api/v1/admin/fair-play/users` |  | ?keyword: string, ?maxScore: number(double), ?claimBlocked: boolean, ?sortBy: string, ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/admin/fair-play/users/{userId}` |  | userId: string(uuid) |  |
| POST | `/api/v1/admin/fair-play/users/{userId}/adjust` |  | userId: string(uuid) | **AdjustFairPlayRequest** { delta: number(double), reason?: string } |
| PATCH | `/api/v1/admin/fair-play/users/{userId}/claim-ban` |  | userId: string(uuid) | **ClaimBanRequest** { reason?: string, days?: integer } |
| PATCH | `/api/v1/admin/fair-play/users/{userId}/claim-unban` |  | userId: string(uuid) |  |
| GET | `/api/v1/admin/fair-play/ratings` |  | ?userId: string(uuid), ?maxStars: integer, ?hidden: boolean, ?page: integer, ?pageSize: integer |  |
| PATCH | `/api/v1/admin/fair-play/ratings/{ratingId}/hide` |  | ratingId: string(uuid) | **ReasonRequest** { reason?: string } |
| PATCH | `/api/v1/admin/fair-play/ratings/{ratingId}/unhide` |  | ratingId: string(uuid) |  |
| GET | `/api/v1/admin/fair-play/settings` |  |  |  |
| PUT | `/api/v1/admin/fair-play/settings` |  |  | **FairPlaySettingsRequest** { minClaimScore: number(double), checkInOpenBeforeMinutes?: integer } |

## AdminLfg

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/lfgs` |  | ?Status: string, ?HostId: string(uuid), ?FacilityId: string(uuid), ?CategoryId: string(uuid), ?FromDate: string(date-time), ?ToDate: string(date-time), ?Keyword: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/lfgs/statistics` |  |  |  |
| GET | `/api/v1/admin/lfgs/{cardId}` |  | cardId: string(uuid) |  |
| POST | `/api/v1/admin/lfgs/{cardId}/cancel` |  | cardId: string(uuid) | **AdminCancelLfgRequest** { reason: string, cancelBooking: boolean, bookingRefundPercentage: number(double) } |

## AdminMasterData

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/admin/master-data/court-slots/merge-to-sport-length` | ⚠ |  |  |
| GET | `/api/v1/admin/master-data/sports` |  | ?includeDeleted: boolean |  |
| POST | `/api/v1/admin/master-data/sports` |  |  | **SportCategoryRequest** { name: string, rulesDescription?: string, scoringRule?: string, defaultSlotMinutes?: integer, minTeamSize?: integer, maxTeamSize?: integer } |
| PUT | `/api/v1/admin/master-data/sports/{id}` |  | id: string(uuid) | **SportCategoryRequest** { name: string, rulesDescription?: string, scoringRule?: string, defaultSlotMinutes?: integer, minTeamSize?: integer, maxTeamSize?: integer } |
| DELETE | `/api/v1/admin/master-data/sports/{id}` |  | id: string(uuid) |  |
| PATCH | `/api/v1/admin/master-data/sports/{id}/restore` |  | id: string(uuid) |  |
| GET | `/api/v1/admin/master-data/amenities` |  | ?includeDeleted: boolean |  |
| POST | `/api/v1/admin/master-data/amenities` |  |  | **AmenityRequest** { name: string, iconCode?: string } |
| PUT | `/api/v1/admin/master-data/amenities/{id}` |  | id: string(uuid) | **AmenityRequest** { name: string, iconCode?: string } |
| DELETE | `/api/v1/admin/master-data/amenities/{id}` |  | id: string(uuid) |  |
| PATCH | `/api/v1/admin/master-data/amenities/{id}/restore` |  | id: string(uuid) |  |

## AdminNotification

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/admin/notifications/broadcast` |  |  | **CreateBroadcastRequest** { title: string, body: string, target?: string, userIds?: string(uuid)[], referenceType?: string, referenceId?: string(uuid), scheduledAt?: string(date-time) } |
| GET | `/api/v1/admin/notifications/broadcasts` |  | ?Status: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/notifications/broadcasts/{id}` |  | id: string(uuid) |  |
| DELETE | `/api/v1/admin/notifications/broadcasts/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/admin/notifications/statistics` |  | ?days: integer |  |

## AdminOwnerVerification

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/owner-verifications` |  | ?status: string, ?keyword: string, ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/admin/owner-verifications/{id}` |  | id: string(uuid) |  |
| PATCH | `/api/v1/admin/owner-verifications/{id}/approve` |  | id: string(uuid) |  |
| PATCH | `/api/v1/admin/owner-verifications/{id}/reject` |  | id: string(uuid) | **RejectOwnerVerificationRequest** { reason?: string } |

## AdminPromotion

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/promotions/packages` |  | ?targetType: string |  |
| POST | `/api/v1/admin/promotions/packages` |  |  | **PromotionPackageRequest** { name?: string, description?: string, targetType?: string, durationDays: integer, price: number(double), isActive?: boolean } |
| PUT | `/api/v1/admin/promotions/packages/{id}` |  | id: string(uuid) | **PromotionPackageRequest** { name?: string, description?: string, targetType?: string, durationDays: integer, price: number(double), isActive?: boolean } |
| DELETE | `/api/v1/admin/promotions/packages/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/admin/promotions` |  | ?targetType: string, ?activeOnly: boolean, ?page: integer, ?pageSize: integer |  |

## AdminSkillRating

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/ratings/assessments` | ⚠ | ?evidenceStatus: string, ?userId: string(uuid), ?sportCategoryId: string(uuid) |  |
| GET | `/api/v1/admin/ratings/questions` | ⚠ | ?scoringRule: string |  |
| POST | `/api/v1/admin/ratings/questions` | ⚠ |  | **SkillQuestionRequest** { code?: string, text?: string, type?: string, scoringRule?: string, maxPoints?: integer, orderIndex?: integer, isActive?: boolean, options?: SkillQuestionOptionRequest[] } |
| PUT | `/api/v1/admin/ratings/questions/{questionId}` | ⚠ | questionId: string(uuid) | **SkillQuestionRequest** { code?: string, text?: string, type?: string, scoringRule?: string, maxPoints?: integer, orderIndex?: integer, isActive?: boolean, options?: SkillQuestionOptionRequest[] } |
| DELETE | `/api/v1/admin/ratings/questions/{questionId}` | ⚠ | questionId: string(uuid) |  |
| GET | `/api/v1/admin/ratings/users/{userId}` | ⚠ | userId: string(uuid) |  |
| POST | `/api/v1/admin/ratings/assessments/{assessmentId}/review` | ⚠ | assessmentId: string(uuid) | **ReviewSkillAssessmentRequest** { approve: boolean, note?: string } |
| GET | `/api/v1/admin/ratings/flagged` | ⚠ |  |  |
| POST | `/api/v1/admin/ratings/{ratingId}/clear-flag` | ⚠ | ratingId: string(uuid) | **ClearRatingFlagRequest** { note?: string } |
| POST | `/api/v1/admin/ratings/{ratingId}/penalize` | ⚠ | ratingId: string(uuid) | **PenalizeSkillRequest** { newRating?: integer, reason?: string, reportId?: string(uuid) } |

## AdminTeam

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/teams` |  | ?Keyword: string, ?CaptainId: string(uuid), ?Status: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/teams/statistics` |  |  |  |
| GET | `/api/v1/admin/teams/{teamId}` |  | teamId: string(uuid) |  |
| DELETE | `/api/v1/admin/teams/{teamId}` |  | teamId: string(uuid) | **AdminDisbandTeamRequest** { reason?: string } |
| PATCH | `/api/v1/admin/teams/{teamId}/lock` |  | teamId: string(uuid) | **LockTeamRequest** { reason: string } |
| PATCH | `/api/v1/admin/teams/{teamId}/unlock` |  | teamId: string(uuid) |  |

## AdminTournament

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/tournaments` |  | ?keyword: string, ?status: string, ?facilityId: string(uuid), ?ownerId: string(uuid), ?isLocked: boolean, ?approvalStatus: string, ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/admin/tournaments/statistics` |  |  |  |
| PATCH | `/api/v1/admin/tournaments/{id}/lock` |  | id: string(uuid) | **ReasonRequest** { reason?: string } |
| PATCH | `/api/v1/admin/tournaments/{id}/unlock` |  | id: string(uuid) |  |
| PATCH | `/api/v1/admin/tournaments/{id}/approve` | ⚠ | id: string(uuid) |  |
| PATCH | `/api/v1/admin/tournaments/{id}/reject` | ⚠ | id: string(uuid) | **ReasonRequest** { reason?: string } |
| PATCH | `/api/v1/admin/tournaments/{id}/cancel` |  | id: string(uuid) | **ReasonRequest** { reason?: string } |

## AdminVoucher

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/vouchers` | ⚠ | ?status: string |  |
| POST | `/api/v1/admin/vouchers` | ⚠ |  | **AdminCreateVoucherRequest** { userId: string(uuid), discountPercent: integer, status?: string, expiredDate: string(date-time) } |
| GET | `/api/v1/admin/vouchers/{id}` | ⚠ | id: string(uuid) |  |
| PUT | `/api/v1/admin/vouchers/{id}` | ⚠ | id: string(uuid) | **AdminUpdateVoucherRequest** { discountPercent: integer, status?: string, expiredDate: string(date-time) } |
| DELETE | `/api/v1/admin/vouchers/{id}` | ⚠ | id: string(uuid) |  |

## AdminWallet

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/wallets/reconciliation` | ⚠ | ?userId: string(uuid), ?includeAll: boolean |  |
| GET | `/api/v1/admin/wallets` |  | ?Keyword: string, ?Role: string, ?Negative: boolean, ?SortBy: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/wallets/statistics` |  | ?from: string(date-time), ?to: string(date-time) |  |
| GET | `/api/v1/admin/wallets/transactions` |  | ?UserId: string(uuid), ?ReferenceId: string(uuid), ?MinAmount: number(double), ?Type: string, ?Status: string, ?From: string(date-time), ?To: string(date-time), ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/admin/wallets/settings/commission` |  |  |  |
| PUT | `/api/v1/admin/wallets/settings/commission` |  |  | **CommissionSettingRequest** { bookingFeePercent: number(double) } |
| POST | `/api/v1/admin/wallets/settlements/run` |  |  |  |
| GET | `/api/v1/admin/wallets/{userId}` |  | userId: string(uuid) |  |
| POST | `/api/v1/admin/wallets/{userId}/adjust` |  | userId: string(uuid) | **AdjustWalletRequest** { amount: number(double), reason: string } |

## AdminWithdrawal

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/admin/withdrawals` |  | ?Status: string, ?Keyword: string, ?UserId: string(uuid), ?Page: integer, ?PageSize: integer |  |
| PATCH | `/api/v1/admin/withdrawals/{id}/complete` |  | id: string(uuid) | **CompleteWithdrawalRequest** { bankTransactionRef?: string } |
| PATCH | `/api/v1/admin/withdrawals/{id}/reject` |  | id: string(uuid) | **RejectWithdrawalRequest** { reason?: string } |

## AiAssistant

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/ai/chat` |  |  | **AiChatRequest** { message?: string, sessionId?: string(uuid), lat?: number(double), lng?: number(double) } |
| POST | `/api/v1/ai/sessions` |  |  |  |
| GET | `/api/v1/ai/sessions` |  |  |  |
| GET | `/api/v1/ai/sessions/{id}/messages` |  | id: string(uuid) |  |
| POST | `/api/v1/ai/sessions/{id}/chat` |  | id: string(uuid) | **AiChatRequest** { message?: string, sessionId?: string(uuid), lat?: number(double), lng?: number(double) } |
| POST | `/api/v1/ai/messages/{messageId}/book` | ⚠ | messageId: string(uuid) | **AiConfirmBookingRequest** { courtSlotId: string(uuid) } |
| POST | `/api/v1/ai/messages/{messageId}/lfg` | ⚠ | messageId: string(uuid) | **AiConfirmLfgRequest** { courtSlotId: string(uuid), slotsNeeded?: integer, skillLevelTag?: string, description?: string } |
| DELETE | `/api/v1/ai/sessions/{id}` |  | id: string(uuid) |  |

## Auth

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/auth/register` |  |  | **RegisterRequest** { username?: string, password?: string, fullName?: string, phone?: string, email?: string, role?: string, otpCode?: string, firebaseIdToken?: string, sports?: SportProfileItem[] } |
| POST | `/api/auth/register-admin` |  |  | **RegisterRequest** { username?: string, password?: string, fullName?: string, phone?: string, email?: string, role?: string, otpCode?: string, firebaseIdToken?: string, sports?: SportProfileItem[] } |
| POST | `/api/auth/login` |  |  | **LoginRequest** { username?: string, password?: string } |
| POST | `/api/auth/send-otp` |  |  | **SendOtpRequest** { phone: string, type: string } |
| GET | `/api/auth/check-phone` | ⚠ | ?phone: string |  |
| POST | `/api/auth/verify-otp` |  |  | **VerifyOtpRequest** { phone: string, otpCode?: string, firebaseIdToken?: string, type: string } |
| POST | `/api/auth/forgot-password` |  |  | **ForgotPasswordRequest** { identifier: string } |
| POST | `/api/auth/reset-password` |  |  | **ResetPasswordRequest** { phone: string, otpCode?: string, firebaseIdToken?: string, newPassword: string, confirmPassword: string } |
| POST | `/api/auth/refresh-token` |  |  | **RefreshTokenRequest** { refreshToken: string } |
| POST | `/api/auth/google` |  |  | **SocialLoginRequest** { token?: string, role?: string, confirmCreate: boolean } |
| POST | `/api/auth/facebook` |  |  | **SocialLoginRequest** { token?: string, role?: string, confirmCreate: boolean } |
| POST | `/api/auth/me/phone` |  |  | **AddPhoneRequest** { phone?: string, otpCode?: string, firebaseIdToken?: string } |
| POST | `/api/auth/set-password` |  |  | **SetPasswordRequest** { newPassword?: string, confirmPassword?: string } |
| POST | `/api/auth/me/email/send-otp` | ⚠ |  |  |
| POST | `/api/auth/me/email/verify` | ⚠ |  | **VerifyEmailRequest** { otpCode: string } |
| POST | `/api/auth/change-password` |  |  | **ChangePasswordRequest** { oldPassword: string, newPassword: string, confirmPassword: string } |
| POST | `/api/auth/logout` |  |  | **LogoutRequest** { refreshToken?: string, deviceToken?: string } |
| POST | `/api/auth/logout-all` | ⚠ |  |  |
| GET | `/api/auth/me` |  |  |  |
| PUT | `/api/auth/me` |  |  | **UpdateProfileRequest** { fullName?: string, avatarUrl?: string, username?: string, bio?: string } |
| DELETE | `/api/auth/me` |  |  | **DeleteMyAccountRequest** { password?: string, reason?: string } |
| POST | `/api/auth/me/avatar` |  |  |  (multipart/form-data) { file: string(binary) } |

## Booking

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/bookings` |  |  | **CreateBookingRequest** { courtSlotId?: string(uuid), numberOfSlots: integer, courtSlotIds?: string(uuid)[], totalAmount?: number(double), isSplitPayment: boolean, participantIds?: string(uuid)[] } |
| POST | `/api/v1/bookings/{bookingId}/pay-remaining` |  | bookingId: string(uuid) |  |
| POST | `/api/v1/bookings/{bookingId}/join` |  | bookingId: string(uuid) |  |
| POST | `/api/v1/bookings/{bookingId}/participants` |  | bookingId: string(uuid) | **AddBookingParticipantsRequest** { participantIds?: string(uuid)[] } |
| GET | `/api/v1/bookings/{bookingId}/qr-ticket` |  | bookingId: string(uuid) |  |
| GET | `/api/v1/bookings/my-bookings` |  | ?status: string |  |
| GET | `/api/v1/bookings/upcoming` |  |  |  |
| GET | `/api/v1/bookings/{bookingId}` |  | bookingId: string(uuid) |  |
| GET | `/api/v1/bookings/cancellation-reasons` |  |  |  |
| POST | `/api/v1/bookings/{bookingId}/cancel` |  | bookingId: string(uuid) | **CancelBookingRequest** { reasonCode?: integer, reason?: string } |
| GET | `/api/v1/bookings/owner` |  | ?FacilityId: string(uuid), ?CourtId: string(uuid), ?Date: string(date-time), ?DateFrom: string(date-time), ?DateTo: string(date-time), ?Status: string, ?Search: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/bookings/owner/{bookingId}` |  | bookingId: string(uuid) |  |
| POST | `/api/v1/bookings/owner/walk-in` |  |  | **CreateWalkInBookingRequest** { courtSlotId?: string(uuid), numberOfSlots: integer, courtSlotIds?: string(uuid)[], customerAccountId?: string(uuid), customerName?: string, customerPhone?: string, note?: string, autoCheckIn: boolean } |
| POST | `/api/v1/bookings/owner/{bookingId}/cancel` |  | bookingId: string(uuid) | **OwnerCancelBookingRequest** { cancelReasonId?: integer, reason?: string, lockSlotAfterCancel: boolean } |
| POST | `/api/v1/bookings/owner/{bookingId}/check-in` |  | bookingId: string(uuid) | **OwnerManualCheckInRequest** { participantUserId?: string(uuid), checkInAllParticipants: boolean } |
| POST | `/api/v1/bookings/owner/{bookingId}/end` | ⚠ | bookingId: string(uuid) |  |
| GET | `/api/v1/bookings/admin` |  | ?FacilityId: string(uuid), ?OwnerId: string(uuid), ?CourtId: string(uuid), ?HostId: string(uuid), ?IsWalkIn: boolean, ?Date: string(date-time), ?DateFrom: string(date-time), ?DateTo: string(date-time), ?Status: string, ?Search: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/bookings/admin/statistics` |  | ?FacilityId: string(uuid), ?OwnerId: string(uuid), ?DateFrom: string(date-time), ?DateTo: string(date-time) |  |
| GET | `/api/v1/bookings/admin/{bookingId}` |  | bookingId: string(uuid) |  |
| POST | `/api/v1/bookings/admin/{bookingId}/cancel` |  | bookingId: string(uuid) | **AdminCancelBookingRequest** { reason?: string, refundPercentage: number(double), lockSlotAfterCancel: boolean } |

## CheckIn

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/checkin/scan` |  | ?facilityId: string(uuid), ?qrCode: string |  |
| GET | `/api/v1/checkin/history` | ⚠ | ?type: string, ?page: integer, ?pageSize: integer |  |

## Community

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/community/posts` |  | ?SportCategoryId: string(uuid), ?AuthorId: string(uuid), ?Keyword: string, ?SortBy: string, ?Page: integer, ?PageSize: integer, ?IncludeRemoved: boolean |  |
| POST | `/api/v1/community/posts` |  |  | **CreatePostRequest** { content: string, mediaUrls?: string[], sportCategoryId?: string(uuid), lfgCardId?: string(uuid), tournamentId?: string(uuid) } |
| GET | `/api/v1/community/my-posts` |  | ?page: integer, ?pageSize: integer, ?includeRemoved: boolean |  |
| GET | `/api/v1/community/users/{userId}/posts` |  | userId: string(uuid), ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/community/posts/{postId}` |  | postId: string(uuid) |  |
| PUT | `/api/v1/community/posts/{postId}` |  | postId: string(uuid) | **UpdatePostRequest** { content?: string, mediaUrls?: string[], sportCategoryId?: string(uuid), clearSportCategory: boolean } |
| DELETE | `/api/v1/community/posts/{postId}` |  | postId: string(uuid) |  |
| GET | `/api/v1/community/posts/{postId}/edits` | ⚠ | postId: string(uuid) |  |
| GET | `/api/v1/community/comments/{commentId}/edits` | ⚠ | commentId: string(uuid) |  |
| POST | `/api/v1/community/posts/images` |  |  |  (multipart/form-data) { file: string(binary) } |
| POST | `/api/v1/community/posts/{postId}/like` |  | postId: string(uuid) |  |
| DELETE | `/api/v1/community/posts/{postId}/like` |  | postId: string(uuid) |  |
| GET | `/api/v1/community/posts/{postId}/comments` |  | postId: string(uuid), ?page: integer, ?pageSize: integer |  |
| POST | `/api/v1/community/posts/{postId}/comments` |  | postId: string(uuid) | **CreateCommentRequest** { content: string, parentCommentId?: string(uuid) } |
| PUT | `/api/v1/community/comments/{commentId}` |  | commentId: string(uuid) | **UpdateCommentRequest** { content: string } |
| DELETE | `/api/v1/community/comments/{commentId}` |  | commentId: string(uuid) |  |

## Court

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/facilities/{facilityId}/courts` |  | facilityId: string(uuid) |  |
| POST | `/api/v1/facilities/{facilityId}/courts` |  | facilityId: string(uuid) | **CreateCourtRequest** { categoryId: string(uuid), name?: string, defaultPrice: number(double), courtType?: string, isIndoor?: boolean, surfaceType?: string, maxPlayers?: integer, teamSize?: integer, slotMinutes?: integer } |
| GET | `/api/v1/facilities/{facilityId}/courts/{courtId}` |  | facilityId: string(uuid), courtId: string(uuid) |  |
| PUT | `/api/v1/facilities/{facilityId}/courts/{courtId}` |  | facilityId: string(uuid), courtId: string(uuid) | **UpdateCourtRequest** { categoryId?: string(uuid), name?: string, status?: string, defaultPrice?: number(double), courtType?: string, isIndoor?: boolean, clearIsIndoor?: boolean, surfaceType?: string, maxPlayers?: integer, teamSize?: integer, slotMinutes?: integer } |
| DELETE | `/api/v1/facilities/{facilityId}/courts/{courtId}` |  | facilityId: string(uuid), courtId: string(uuid) |  |

## CourtSlot

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/courts/{courtId}/slots` |  | courtId: string(uuid), ?date: string(date-time) |  |
| POST | `/api/v1/courts/{courtId}/slots/generate` |  | courtId: string(uuid) | **GenerateCourtSlotsRequest** { dateFrom: string(date-time), dateTo: string(date-time), openTime?: string(date-span), closeTime?: string(date-span), durationMinutes?: integer, price?: number(double), priceRules?: SlotPriceRule[] } |
| POST | `/api/v1/courts/{courtId}/slots/regenerate-from` | ⚠ | courtId: string(uuid) | **RegenerateSlotsRequest** { fromDate?: string(date-time) } |
| DELETE | `/api/v1/slots/{slotId}` |  | slotId: string(uuid) |  |
| PUT | `/api/v1/slots/{slotId}/status` |  | slotId: string(uuid) | **UpdateSlotStatusRequest** { status: CourtSlotStatus (enum 0/1/2/3/4), price?: number(double) } |

## Facility

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/facilities` |  | ?lat: number(double), ?lng: number(double), ?radius: number(double), ?categoryId: string(uuid), ?amenityId: string(uuid), ?status: string |  |
| POST | `/api/v1/facilities` |  |  | **CreateFacilityRequest** { name?: string, address?: string, latitude?: number(double), longitude?: number(double), description?: string, phone?: string, openTime?: string(date-span), closeTime?: string(date-span), province?: string, district?: string, rules?: string, autoGenerateSlots?: boolean, amenityIds?: string(uuid)[], imageUrls?: string[] } |
| GET | `/api/v1/facilities/search` |  | ?Keyword: string, ?Lat: number(double), ?Lng: number(double), ?RadiusKm: number(double), ?CategoryId: string(uuid), ?AmenityIds: string(uuid)[], ?Province: string, ?District: string, ?MinPrice: number(double), ?MaxPrice: number(double), ?MinRating: number(double), ?Date: string(date-time), ?FromTime: string, ?ToTime: string, ?SortBy: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/facilities/locations` | ⚠ |  |  |
| GET | `/api/v1/facilities/{facilityId}/reviews` |  | facilityId: string(uuid), ?rating: integer, ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/facilities/my-facilities` |  |  |  |
| GET | `/api/v1/facilities/{id}` |  | id: string(uuid) |  |
| PUT | `/api/v1/facilities/{id}` |  | id: string(uuid) | **UpdateFacilityRequest** { name?: string, address?: string, latitude?: number(double), longitude?: number(double), description?: string, phone?: string, openTime?: string(date-span), closeTime?: string(date-span), province?: string, district?: string, rules?: string, autoGenerateSlots?: boolean, status?: string, amenityIds?: string(uuid)[], imageUrls?: string[] } |
| DELETE | `/api/v1/facilities/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/facilities/{facilityId}/bookings` |  | facilityId: string(uuid), ?date: string(date-time), ?status: string |  |
| POST | `/api/v1/facilities/{id}/images` |  | id: string(uuid) |  (multipart/form-data) { files: string(binary)[] } |
| DELETE | `/api/v1/facilities/{id}/images/{imageId}` |  | id: string(uuid), imageId: string(uuid) |  |
| PATCH | `/api/v1/facilities/{id}/images/{imageId}/thumbnail` |  | id: string(uuid), imageId: string(uuid) |  |
| PUT | `/api/v1/facilities/{id}/amenities` |  | id: string(uuid) | **UpdateFacilityAmenitiesRequest** { amenityIds?: string(uuid)[] } |
| GET | `/api/v1/facilities/{id}/slots` |  | id: string(uuid), ?date: string(date-time) |  |
| GET | `/api/v1/facilities/{id}/slots/range` |  | id: string(uuid), ?from: string(date-time), ?to: string(date-time) |  |
| GET | `/api/v1/facilities/{id}/availability` |  | id: string(uuid), ?date: string(date-time), ?categoryId: string(uuid) |  |
| POST | `/api/v1/facilities/{id}/slots/generate` |  | id: string(uuid) | **GenerateFacilitySlotsRequest** { dateFrom: string(date-time), dateTo: string(date-time), openTime?: string(date-span), closeTime?: string(date-span), durationMinutes?: integer, price?: number(double), priceRules?: SlotPriceRule[], courtIds?: string(uuid)[] } |
| PUT | `/api/v1/facilities/{id}/slots/bulk` |  | id: string(uuid) | **BulkUpdateSlotsRequest** { courtIds?: string(uuid)[], dateFrom: string(date-time), dateTo: string(date-time), startTime?: string(date-span), endTime?: string(date-span), daysOfWeek?: DayOfWeek (enum 0/1/2/3/4/5/6)[], action?: string, price?: number(double) } |
| POST | `/api/v1/facilities/{id}/slots/bulk-delete` |  | id: string(uuid) | **BulkSlotFilterRequest** { courtIds?: string(uuid)[], dateFrom: string(date-time), dateTo: string(date-time), startTime?: string(date-span), endTime?: string(date-span), daysOfWeek?: DayOfWeek (enum 0/1/2/3/4/5/6)[] } |

## FacilityReview

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/facility-reviews/eligibility/{facilityId}` |  | facilityId: string(uuid) |  |
| POST | `/api/v1/facility-reviews` |  |  | **CreateFacilityReviewRequest** { facilityId: string(uuid), rating: integer, comment?: string } |
| GET | `/api/v1/facility-reviews/my-reviews` |  | ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/facility-reviews/{reviewId}` |  | reviewId: string(uuid) |  |
| PUT | `/api/v1/facility-reviews/{reviewId}` |  | reviewId: string(uuid) | **UpdateFacilityReviewRequest** { rating?: integer, comment?: string } |
| DELETE | `/api/v1/facility-reviews/{reviewId}` |  | reviewId: string(uuid) |  |

## FairPlay

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/fair-play/me` | ⚠ | ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/fair-play/my-given-ratings` | ⚠ | ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/fair-play/pending-ratings` | ⚠ |  |  |

## Lfg

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/lfgs` |  | ?CategoryId: string(uuid), ?Keyword: string, ?Lat: number(double), ?Lng: number(double), ?RadiusKm: number(double), ?FromTime: string(date-time), ?ToTime: string(date-time), ?SkillLevelTag: string, ?MaxPricePerPerson: number(double), ?SideSize: integer, ?MinRemainingSlots: integer, ?SortBy: string, ?Page: integer, ?PageSize: integer |  |
| POST | `/api/v1/lfgs` |  |  | **CreateLfgRequest** { courtSlotId: string(uuid), numberOfSlots: integer, slotsNeeded: integer, sideSize?: integer, friendIds?: string(uuid)[], friendPayMode?: string, pricePerPerson?: number(double), skillLevelTag?: string, description?: string, requireApproval: boolean, hostTeamId?: string(uuid) } |
| GET | `/api/v1/lfgs/recommended` | ⚠ | ?limit: integer |  |
| GET | `/api/v1/lfgs/my-cards` |  | ?status: string |  |
| GET | `/api/v1/lfgs/joined` |  | ?status: string, ?sort: string |  |
| GET | `/api/v1/lfgs/{cardId}` |  | cardId: string(uuid) |  |
| PUT | `/api/v1/lfgs/{cardId}` |  | cardId: string(uuid) | **UpdateLfgRequest** { totalSlots?: integer, skillLevelTag?: string, description?: string, requireApproval?: boolean } |
| POST | `/api/v1/lfgs/{cardId}/cancel` |  | cardId: string(uuid) | **CancelLfgRequest** { reason?: string } |
| POST | `/api/v1/lfgs/{cardId}/participants/{userId}/approve` |  | cardId: string(uuid), userId: string(uuid) |  |
| POST | `/api/v1/lfgs/{cardId}/participants/{userId}/reject` |  | cardId: string(uuid), userId: string(uuid) |  |
| DELETE | `/api/v1/lfgs/{cardId}/participants/{userId}` |  | cardId: string(uuid), userId: string(uuid) |  |
| POST | `/api/v1/lfgs/{cardId}/claim` |  | cardId: string(uuid) | **ClaimLfgRequest** { friendIds?: string(uuid)[], friendPayMode?: string, side?: string, challengerTeamId?: string(uuid) } |
| POST | `/api/v1/lfgs/{cardId}/invitation/accept` | ⚠ | cardId: string(uuid) |  |
| POST | `/api/v1/lfgs/{cardId}/invitation/decline` | ⚠ | cardId: string(uuid) |  |
| DELETE | `/api/v1/lfgs/{cardId}/group/{friendId}` | ⚠ | cardId: string(uuid), friendId: string(uuid) |  |
| POST | `/api/v1/lfgs/{cardId}/leave` |  | cardId: string(uuid) | **LeaveLfgRequest** { reason?: string } |
| GET | `/api/v1/lfgs/cancel-reasons` | ⚠ |  |  |
| GET | `/api/v1/lfgs/{cardId}/qr-ticket` |  | cardId: string(uuid) |  |

## MasterData

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/master-data/sports` |  |  |  |
| GET | `/api/v1/master-data/amenities` |  |  |  |
| GET | `/api/v1/master-data/provinces` | ⚠ |  |  |
| GET | `/api/v1/master-data/provinces/{provinceCode}/wards` | ⚠ | provinceCode: string |  |

## Match

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/matches/{matchId}` |  | matchId: string(uuid) |  |
| PUT | `/api/v1/matches/{matchId}/score` |  | matchId: string(uuid), ?scoreP1: integer, ?scoreP2: integer, ?winnerId: string(uuid) | **UpdateMatchScoreRequest** { sets?: MatchSetScoreDto[], scoreP1?: integer, scoreP2?: integer, winnerId?: string(uuid), tiebreakP1?: integer, tiebreakP2?: integer, resultType?: string } |
| PUT | `/api/v1/matches/{matchId}/officials` | ⚠ | matchId: string(uuid) | **SetMatchOfficialsRequest** { staffIds?: string(uuid)[] } |
| PUT | `/api/v1/matches/{matchId}/assign-court` |  | matchId: string(uuid) | **AssignMatchCourtRequest** { courtSlotId: string(uuid) } |

## Notification

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/notifications` |  | ?Type: string, ?UnreadOnly: boolean, ?Page: integer, ?PageSize: integer |  |
| DELETE | `/api/v1/notifications` |  |  |  |
| POST | `/api/v1/notifications/devices` | ⚠ |  | **RegisterDeviceTokenRequest** { token?: string, platform?: string } |
| DELETE | `/api/v1/notifications/devices` | ⚠ |  | **UnregisterDeviceTokenRequest** { token?: string } |
| GET | `/api/v1/notifications/unread-count` |  |  |  |
| PUT | `/api/v1/notifications/{id}/read` |  | id: string(uuid) |  |
| PUT | `/api/v1/notifications/read-all` |  | ?type: string |  |
| DELETE | `/api/v1/notifications/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/notifications/settings` |  |  |  |
| PUT | `/api/v1/notifications/settings` |  |  | **UpdateNotificationSettingsRequest** { disabledTypes?: string[] } |

## Onboarding

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/auth/me/onboarding` | ⚠ |  |  |
| PUT | `/api/auth/me/onboarding` | ⚠ |  | **OnboardingRequest** { gender?: string, sports?: OnboardingSportItem[], availability?: AvailabilityItem[], latitude?: number(double), longitude?: number(double), radiusKm?: integer, maxPricePerHour?: number(double), goal?: string, frequency?: string } |

## OwnerDashboard

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/owner/dashboard` |  | ?FacilityId: string(uuid), ?From: string(date-time), ?To: string(date-time) |  |

## OwnerFacilityReview

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/owner/facility-reviews` |  | ?FacilityId: string(uuid), ?Rating: integer, ?Replied: boolean, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/owner/facility-reviews/statistics` |  | ?facilityId: string(uuid) |  |
| POST | `/api/v1/owner/facility-reviews/{reviewId}/reply` |  | reviewId: string(uuid) | **ReplyFacilityReviewRequest** { reply: string } |
| PUT | `/api/v1/owner/facility-reviews/{reviewId}/reply` |  | reviewId: string(uuid) | **ReplyFacilityReviewRequest** { reply: string } |
| DELETE | `/api/v1/owner/facility-reviews/{reviewId}/reply` |  | reviewId: string(uuid) |  |

## OwnerTournament

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| PATCH | `/api/v1/owner/tournaments/{id}/approve` | ⚠ | id: string(uuid) | **OwnerTournamentReviewRequest** { note?: string } |
| PATCH | `/api/v1/owner/tournaments/{id}/reject` | ⚠ | id: string(uuid) | **OwnerTournamentReviewRequest** { note?: string } |

## OwnerVerification

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/owner/verification` |  |  |  |
| POST | `/api/v1/owner/verification` |  |  | **SubmitOwnerVerificationRequest** { fullName?: string, idNumber?: string, dateOfBirth: string(date-time), address?: string, idFrontImageUrl?: string, idBackImageUrl?: string, selfieImageUrl?: string, businessLicenseUrl?: string } |
| POST | `/api/v1/owner/verification/images` |  |  |  (multipart/form-data) { file: string(binary) } |

## Payment

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/payments/payos/webhook` |  |  |  |

## Promotion

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/promotions/packages` |  | ?targetType: string |  |
| POST | `/api/v1/promotions` |  |  | **PurchasePromotionRequest** { packageId: string(uuid), targetId: string(uuid) } |
| GET | `/api/v1/promotions/mine` |  | ?activeOnly: boolean, ?page: integer, ?pageSize: integer |  |

## Rating

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/ratings/me` | ⚠ |  |  |
| GET | `/api/v1/ratings/leaderboard` | ⚠ | ?sportCategoryId: string(uuid), ?ratingType: string, ?page: integer, ?pageSize: integer |  |

## Recommendation

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/recommendations/courts` | ⚠ | ?limit: integer |  |
| GET | `/api/v1/recommendations/tournaments` | ⚠ | ?limit: integer |  |

## Report

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/reports/reasons` |  | ?targetType: string |  |
| POST | `/api/v1/reports` |  |  | **CreateReportRequest** { targetType?: string, bookingId?: string(uuid), facilityId?: string(uuid), targetUserId?: string(uuid), targetObjectId?: string(uuid), reason?: string, description?: string, evidenceImageUrls?: string[], requestedRefundPercentage?: integer } |
| GET | `/api/v1/reports/my-reports` |  | ?status: string, ?targetType: string |  |
| GET | `/api/v1/reports/{reportId}` |  | reportId: string(uuid) |  |
| PUT | `/api/v1/reports/{reportId}` |  | reportId: string(uuid) | **UpdateReportRequest** { reason?: string, description?: string, evidenceImageUrls?: string[], requestedRefundPercentage?: integer } |
| POST | `/api/v1/reports/{reportId}/withdraw` |  | reportId: string(uuid) | **WithdrawReportRequest** { note?: string } |
| GET | `/api/v1/reports/owner` |  | ?FacilityId: string(uuid), ?CourtId: string(uuid), ?Status: string, ?TargetType: string, ?FromDate: string(date-time), ?ToDate: string(date-time), ?SearchKeyword: string, ?PageIndex: integer, ?PageSize: integer |  |
| GET | `/api/v1/reports/owner/{reportId}` |  | reportId: string(uuid) |  |
| POST | `/api/v1/reports/owner/{reportId}/respond` |  | reportId: string(uuid) | **OwnerRespondReportRequest** { ownerResponse?: string, ownerEvidenceUrls?: string[] } |
| POST | `/api/v1/reports/owner/{reportId}/accept-refund` |  | reportId: string(uuid) | **OwnerAcceptRefundReportRequest** { ownerResponse?: string, ownerEvidenceUrls?: string[], refundPercentage?: integer, lockSlotForMaintenance: boolean } |
| GET | `/api/v1/reports/admin` |  | ?FacilityId: string(uuid), ?OwnerId: string(uuid), ?ReporterId: string(uuid), ?TargetUserId: string(uuid), ?Status: string, ?TargetType: string, ?HasOwnerResponded: boolean, ?FromDate: string(date-time), ?ToDate: string(date-time), ?SearchKeyword: string, ?PageIndex: integer, ?PageSize: integer |  |
| GET | `/api/v1/reports/admin/statistics` |  | ?FacilityId: string(uuid), ?FromDate: string(date-time), ?ToDate: string(date-time) |  |
| GET | `/api/v1/reports/admin/{reportId}` |  | reportId: string(uuid) |  |
| POST | `/api/v1/reports/admin/{reportId}/resolve` |  | reportId: string(uuid) | **AdminResolveReportRequest** { decision?: string, adminNote?: string, refundPercentage?: integer, lockSlotForMaintenance: boolean, deductTargetUserFairPlayPoints?: number(double), deleteCommunityPost: boolean } |

## Review

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/reviews/fair-play` |  |  | **RateFairPlayDto** { revieweeId: string(uuid), contextId: string(uuid), score: integer, comment?: string, reasonId?: integer } |
| GET | `/api/v1/reviews/fair-play/reasons` | ⚠ |  |  |
| POST | `/api/v1/reviews/facility` |  |  | **RateFacilityDto** { facilityId: string(uuid), rating: integer, comment?: string } |

## Shop

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/shop/facilities/{facilityId}/products` | ⚠ | facilityId: string(uuid), ?includeInactive: boolean |  |
| POST | `/api/v1/shop/facilities/{facilityId}/products` | ⚠ | facilityId: string(uuid) | **UpsertProductRequest** { name?: string, description?: string, price: number(double), stock: integer, imageUrl?: string, isActive: boolean } |
| PUT | `/api/v1/shop/products/{productId}` | ⚠ | productId: string(uuid) | **UpsertProductRequest** { name?: string, description?: string, price: number(double), stock: integer, imageUrl?: string, isActive: boolean } |
| DELETE | `/api/v1/shop/products/{productId}` | ⚠ | productId: string(uuid) |  |
| POST | `/api/v1/shop/orders` | ⚠ |  | **CreateProductOrderRequest** { productId: string(uuid), quantity: integer, note?: string } |
| GET | `/api/v1/shop/orders/me` | ⚠ |  |  |
| POST | `/api/v1/shop/orders/{orderId}/cancel` | ⚠ | orderId: string(uuid) |  |
| GET | `/api/v1/shop/facilities/{facilityId}/orders` | ⚠ | facilityId: string(uuid), ?status: string |  |
| PATCH | `/api/v1/shop/orders/{orderId}/status` | ⚠ | orderId: string(uuid) | **UpdateProductOrderStatusRequest** { status?: string } |

## SkillRating

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/ratings/assessments/questions/{sportCategoryId}` | ⚠ | sportCategoryId: string(uuid) |  |
| GET | `/api/v1/ratings/assessments/me` | ⚠ |  |  |
| GET | `/api/v1/ratings/assessments/me/history` | ⚠ | ?sportCategoryId: string(uuid) |  |
| POST | `/api/v1/ratings/assessments/{sportCategoryId}` | ⚠ | sportCategoryId: string(uuid) | **SubmitSkillAssessmentRequest** { answers?: object, techniques?: object, evidenceUrls?: string[] } |
| POST | `/api/v1/ratings/feedback` | ⚠ |  | **SkillFeedbackRequest** { revieweeId: string(uuid), contextId: string(uuid), verdict?: string } |

## Team

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/teams` |  |  | **CreateTeamRequest** { name?: string, description?: string, logoUrl?: string, sportCategoryId: string(uuid), skillLevel?: string, memberAccountIds?: string(uuid)[], memberPhones?: string[] } |
| GET | `/api/v1/teams` |  | ?keyword: string, ?page: integer, ?pageSize: integer |  |
| GET | `/api/v1/teams/my-teams` |  |  |  |
| GET | `/api/v1/teams/{id}` |  | id: string(uuid) |  |
| PUT | `/api/v1/teams/{id}` |  | id: string(uuid) | **UpdateTeamRequest** { name?: string, description?: string, logoUrl?: string, sportCategoryId?: string(uuid), skillLevel?: string } |
| DELETE | `/api/v1/teams/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/teams/{id}/members` |  | id: string(uuid) |  |
| DELETE | `/api/v1/teams/{id}/members/{accountId}` |  | id: string(uuid), accountId: string(uuid) |  |
| PUT | `/api/v1/teams/{id}/captain` |  | id: string(uuid) | **TransferCaptainRequest** { newCaptainId: string(uuid) } |
| POST | `/api/v1/teams/{id}/leave` |  | id: string(uuid) |  |
| POST | `/api/v1/teams/{id}/logo` |  | id: string(uuid) |  (multipart/form-data) { file: string(binary) } |
| GET | `/api/v1/teams/{id}/tournaments` |  | id: string(uuid) |  |
| POST | `/api/v1/teams/{id}/invitations` |  | id: string(uuid) | **CreateTeamInvitationRequest** { accountId?: string(uuid), phone?: string, message?: string } |
| GET | `/api/v1/teams/{id}/invitations` |  | id: string(uuid), ?status: string |  |
| GET | `/api/v1/teams/invitations/me` |  | ?status: string |  |
| POST | `/api/v1/teams/invitations/{invitationId}/accept` |  | invitationId: string(uuid) |  |
| POST | `/api/v1/teams/invitations/{invitationId}/decline` |  | invitationId: string(uuid) |  |
| DELETE | `/api/v1/teams/invitations/{invitationId}` |  | invitationId: string(uuid) |  |

## Tournament

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/tournaments` |  |  | **CreateTournamentRequest** { facilityId: string(uuid), categoryId: string(uuid), name?: string, startDate?: string(date-time), endDate?: string(date-time), registrationDeadline?: string(date-time), imageUrl?: string, rules?: string, tier?: string, purpose?: string, minRating?: integer, maxRating?: integer, minRatedMatches?: integer, children?: TournamentChildDto[] } |
| GET | `/api/v1/tournaments` |  | ?facilityId: string(uuid), ?categoryId: string(uuid), ?status: string |  |
| POST | `/api/v1/tournaments/{id}/court-blocks` |  | id: string(uuid) | **TournamentCourtBlockRequest** { courtIds?: string(uuid)[], dateFrom?: string(date-time), dateTo?: string(date-time), startTime?: string(date-span), endTime?: string(date-span) } |
| POST | `/api/v1/tournaments/{id}/court-blocks/release` |  | id: string(uuid) | **TournamentCourtReleaseRequest** { courtIds?: string(uuid)[], dateFrom?: string(date-time), dateTo?: string(date-time), startTime?: string(date-span), endTime?: string(date-span) } |
| GET | `/api/v1/tournaments/{id}/court-schedule` |  | id: string(uuid) |  |
| GET | `/api/v1/tournaments/my-tournaments` |  | ?scope: string |  |
| GET | `/api/v1/facilities/{facilityId}/tournaments` |  | facilityId: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/execute-random-pairing` |  | id: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/generate-bracket` |  | id: string(uuid), ?format: string |  |
| POST | `/api/v1/tournaments/{id}/participants` |  | id: string(uuid) | **AddTournamentParticipantRequest** { userId?: string(uuid), phone?: string, teamId?: string(uuid), message?: string } |
| GET | `/api/v1/tournaments/{id}/participants` |  | id: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/invitations` | ⚠ | id: string(uuid) | **AddTournamentParticipantRequest** { userId?: string(uuid), phone?: string, teamId?: string(uuid), message?: string } |
| GET | `/api/v1/tournaments/{id}/invitations` | ⚠ | id: string(uuid) |  |
| DELETE | `/api/v1/tournaments/invitations/{invitationId}` | ⚠ | invitationId: string(uuid) |  |
| GET | `/api/v1/tournaments/my-invitations` | ⚠ | ?status: string |  |
| POST | `/api/v1/tournaments/invitations/{invitationId}/respond` | ⚠ | invitationId: string(uuid) | **RespondTournamentInvitationRequest** { accept: boolean } |
| DELETE | `/api/v1/tournaments/{id}/participants/{participantId}` |  | id: string(uuid), participantId: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/check-in` |  | id: string(uuid) | **CheckInTournamentRequest** { participantId?: string(uuid), qrCode?: string } |
| GET | `/api/v1/tournaments/search` | ⚠ | ?Keyword: string, ?FacilityId: string(uuid), ?CategoryId: string(uuid), ?Status: string, ?RegistrationOpen: boolean, ?SortBy: string, ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/tournaments/my-matches` | ⚠ | ?from: string(date-time), ?to: string(date-time) |  |
| PUT | `/api/v1/tournaments/{id}` | ⚠ | id: string(uuid) | **UpdateTournamentInfoRequest** { name?: string, startDate?: string(date-time), endDate?: string(date-time), registrationDeadline?: string(date-time), imageUrl?: string, rules?: string, entryFee?: number(double) } |
| GET | `/api/v1/tournaments/{id}` |  | id: string(uuid) |  |
| DELETE | `/api/v1/tournaments/{id}` |  | id: string(uuid) |  |
| GET | `/api/v1/tournaments/my-registrations` |  |  |  |
| GET | `/api/v1/tournaments/{id}/qr-ticket` |  | id: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/join` |  | id: string(uuid), ?teamId: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/cancel` |  | id: string(uuid) |  |
| PATCH | `/api/v1/tournaments/{id}/cancel-tournament` |  | id: string(uuid) | **ReasonRequest** { reason?: string } |
| POST | `/api/v1/tournaments/{id}/staff` | ⚠ | id: string(uuid) | **AddTournamentStaffRequest** { fullName?: string, phone?: string, role?: string, accountId?: string(uuid), note?: string } |
| GET | `/api/v1/tournaments/{id}/staff` | ⚠ | id: string(uuid) |  |
| PUT | `/api/v1/tournaments/{id}/staff/{staffId}` | ⚠ | id: string(uuid), staffId: string(uuid) | **AddTournamentStaffRequest** { fullName?: string, phone?: string, role?: string, accountId?: string(uuid), note?: string } |
| DELETE | `/api/v1/tournaments/{id}/staff/{staffId}` | ⚠ | id: string(uuid), staffId: string(uuid) |  |
| POST | `/api/v1/tournaments/{id}/registration-decision` | ⚠ | id: string(uuid) | **RegistrationDecisionRequest** { decision?: string, newDeadline?: string(date-time), reason?: string } |
| POST | `/api/v1/tournaments/{id}/auto-schedule` | ⚠ | id: string(uuid) |  |
| GET | `/api/v1/tournaments/my-staff-matches` | ⚠ |  |  |
| GET | `/api/v1/tournaments/{id}/match-complaints` | ⚠ | id: string(uuid), ?status: string |  |
| POST | `/api/v1/match-complaints/{complaintId}/resolve` | ⚠ | complaintId: string(uuid) | **ResolveMatchComplaintRequest** { action?: string, score: UpdateMatchScoreRequest, note?: string } |
| GET | `/api/v1/tournaments/{id}/standings` | ⚠ | id: string(uuid) |  |
| GET | `/api/v1/tournaments/{id}/bracket` |  | id: string(uuid) |  |

## Upload

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| POST | `/api/v1/uploads/images` | ⚠ | ?purpose: string |  (multipart/form-data) { file: string(binary) } |
| POST | `/api/v1/uploads/documents` | ⚠ |  |  (multipart/form-data) { file: string(binary) } |

## UserSport

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/auth/me/sports` |  |  |  |
| PUT | `/api/auth/me/sports` |  |  | **UpdateUserSportsRequest** { sports?: SportProfileItem[] } |

## Wallet

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/wallet` |  |  |  |
| GET | `/api/v1/wallet/deposits/{orderCode}` |  | orderCode: string |  |
| POST | `/api/v1/wallet/deposits/{orderCode}/cancel` |  | orderCode: string |  |
| POST | `/api/v1/wallet/deposit` |  |  | **DepositRequest** { amount: number(double), platform?: string, returnUrl?: string, cancelUrl?: string } |
| GET | `/api/v1/wallet/transactions` |  | ?Type: string, ?Status: string, ?From: string(date-time), ?To: string(date-time), ?Page: integer, ?PageSize: integer |  |
| GET | `/api/v1/wallet/vouchers` | ⚠ | ?status: string |  |
| GET | `/api/v1/wallet/transactions/{transactionId}` | ⚠ | transactionId: string(uuid) |  |
| GET | `/api/v1/wallet/owner/earnings` |  | ?from: string(date-time), ?to: string(date-time) |  |

## Withdrawal

| Method | Path | Docs | Tham số | Body gửi lên |
|---|---|---|---|---|
| GET | `/api/v1/wallet/bank-account` |  |  |  |
| PUT | `/api/v1/wallet/bank-account` |  |  | **BankAccountRequest** { bankName?: string, bankAccountNumber?: string, bankAccountHolder?: string } |
| POST | `/api/v1/wallet/withdrawals` |  |  | **CreateWithdrawalRequest** { amount: number(double) } |
| GET | `/api/v1/wallet/withdrawals` |  | ?page: integer, ?pageSize: integer |  |
| POST | `/api/v1/wallet/withdrawals/{id}/cancel` |  | id: string(uuid) |  |
