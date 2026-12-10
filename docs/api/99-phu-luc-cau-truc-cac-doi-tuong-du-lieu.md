# Phụ lục. Cấu trúc các đối tượng dữ liệu

### AdminBookingSummaryResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bookingId | Guid (uuid) | Không | |
| bookingStatus | string | Không | |
| isWalkIn | bool | Không | |
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| ownerId | Guid (uuid) | Không | |
| ownerName | string | Không | |
| ownerPhone | string? | Không | |
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| sportName | string? | Không | |
| courtSlotId | Guid (uuid) | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| totalAmount | decimal | Không | |
| hostId | Guid (uuid) | Không | |
| customerName | string | Không | |
| customerPhone | string? | Không | |
| customerNote | string? | Không | |
| participantCount | int | Không | |
| checkedInCount | int | Không | |
| cancellationReason | string? | Không | |
| refundAmount | decimal? | Không | |
| penaltyAmount | decimal? | Không | |
| createdAt | DateTimeOffset | Không | |

### AdminCancellationReasonBreakdownDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Không | |
| count | int | Không | |
| totalRefunded | decimal | Không | |
| totalPenalty | decimal | Không | |

### AdminDashboardDayItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| date | DateTime | Không | |
| newUsers | int | Không | |
| bookings | int | Không | |
| bookingGrossValue | decimal | Không | |

### AdminFacilityBookingRankDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| ownerId | Guid (uuid) | Không | |
| ownerName | string | Không | |
| totalBookings | int | Không | |
| activeBookings | int | Không | |
| cancelledBookings | int | Không | |
| activeRevenue | decimal | Không | |

### AdminFacilityStatsDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| totalBookings | int | Không | |
| upcomingBookings | int | Không | Đơn chưa hủy mà giờ chơi chưa kết thúc |
| cancelledBookings | int | Không | |
| revenue | decimal | Không | Doanh thu từ đơn đã thanh toán / đã check-in |
| totalReports | int | Không | |
| openReports | int | Không | |
| totalTournaments | int | Không | |

### AdminLfgTransactionResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| userId | Guid (uuid) | Không | |
| userName | string | Không | |
| type | string | Không | |
| amount | decimal | Không | |
| status | string | Không | |
| source | string | Không | BOOKING = giao dịch của đơn đặt sân, LFG = giao dịch của kèo |
| createdAt | DateTimeOffset | Không | |

### AdminTournamentTopFacility

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string? | Không | |
| tournamentCount | int | Không | |

### AdminWalletTransactionResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| type | string | Không | DEPOSIT \| FREEZE (tạm giữ) \| PAYOUT \| REFUND \| RELEASE (tiền tạm giữ được chuyển đi) |
| amount | decimal | Không | |
| status | string | Không | |
| description | string | Không | Mô tả dễ đọc của giao dịch |
| balanceChange | decimal | Không | Số dư khả dụng thay đổi: + tiền vào, - tiền ra, 0 nếu chỉ dịch chuyển tiền đang tạm giữ |
| note | string? | Không | |
| referenceId | Guid (uuid)? | Không | |
| createdAt | DateTimeOffset | Không | |
| walletId | Guid (uuid) | Không | |
| userId | Guid (uuid) | Không | |
| fullName | string | Không | |
| roleName | string | Không | |

### AiFacilitySuggestion

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| address | string? | Không | |
| sportName | string | Không | |
| minPrice | decimal | Không | |
| slots | List\<AiSlotSuggestion\> | Không | Các ca trống phù hợp (tối đa 6), dùng courtSlotId để gọi POST /api/v1/bookings. Cấu trúc: xem Phụ lục AiSlotSuggestion |

### AiIntent

*Ý định AI hiểu được từ câu hỏi*

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| intent | string | Không | SEARCH_COURT (tìm sân trống) \| SEARCH_LFG (tìm kèo ghép) \| APP_HELP (hỏi cách dùng ứng dụng) \| OTHER |
| sportCategoryId | Guid (uuid)? | Không | |
| sport | string? | Không | |
| location | string? | Không | Khu vực / tên sân người dùng nhắc tới (vd "Quận 1", "Thủ Đức") |
| date | string? | Không | Ngày chơi yyyy-MM-dd (giờ Việt Nam) |
| timeFrom | string? | Không | Giờ bắt đầu sớm nhất HH:mm |
| timeTo | string? | Không | Giờ bắt đầu muộn nhất HH:mm |
| maxPrice | decimal? | Không | |

### AiLfgSuggestion

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| lfgCardId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| facilityAddress | string? | Không | |
| sportName | string | Không | |
| hostName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| remainingSlots | int | Không | |
| pricePerPerson | decimal | Không | |
| skillLevelTag | string? | Không | |

### AiMessageResponse

*Một tin nhắn trong phiên. Tin của BOT có thể kèm intent và gợi ý sân / kèo thật từ hệ thống*

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| sessionId | Guid (uuid) | Không | |
| sender | string | Không | USER \| BOT |
| message | string | Không | |
| intent | AiIntent? | Không | Cấu trúc: xem Phụ lục AiIntent |
| facilities | List\<AiFacilitySuggestion\> | Không | Cấu trúc: xem Phụ lục AiFacilitySuggestion |
| lfgCards | List\<AiLfgSuggestion\> | Không | Cấu trúc: xem Phụ lục AiLfgSuggestion |
| createdAt | DateTimeOffset | Không | |

### AiSlotSuggestion

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtSlotId | Guid (uuid) | Không | |
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| price | decimal | Không | |

### AmenityResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| name | string | Không | |
| iconCode | string? | Không | |

### AvailabilityCourtDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| categoryId | Guid (uuid) | Không | |
| sportName | string? | Không | |
| status | string | Không | |
| defaultPrice | decimal | Không | |
| isBookable | bool | Không | Sân con đang nhận đặt (không bảo trì / ngưng) |
| availableSlots | int | Không | |
| slots | List\<CourtSlotResponse\> | Không | Cấu trúc: xem Phụ lục CourtSlotResponse |

### BookingCancellationInfo

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Không | |
| refundAmount | decimal | Không | |
| penaltyAmount | decimal | Không | |
| cancelledAt | DateTimeOffset | Không | |

### BookingLfgInfo

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| lfgCardId | Guid (uuid) | Không | |
| status | string | Không | PENDING (đang mở) \| FILLED \| CANCELLED |
| totalSlots | int | Không | |
| remainingSlots | int | Không | |
| pricePerPerson | decimal | Không | |
| requireApproval | bool | Không | |
| acceptedCount | int | Không | Số người đã vào kèo (sẽ đến sân) |
| checkedInCount | int | Không | |
| cancelReason | string? | Không | |
| participants | List\<BookingLfgParticipantInfo\> | Không | Người đã vào kèo trước, sau đó tới người chờ duyệt / đã rời / bị hủy. Cấu trúc: xem Phụ lục BookingLfgParticipantInfo |

### BookingLfgParticipantInfo

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| userId | Guid (uuid) | Không | |
| fullName | string | Không | |
| phone | string? | Không | Chỉ trả về cho chủ sân và Admin |
| avatarUrl | string? | Không | |
| status | string | Không | |
| paymentStatus | string | Không | |
| amountPaid | decimal | Không | |
| isCheckedIn | bool | Không | |
| joinedAt | DateTimeOffset | Không | |

### BookingParticipantResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| userId | Guid (uuid) | Không | |
| fullName | string | Không | |
| phone | string? | Không | |
| avatarUrl | string? | Không | |
| isHost | bool | Không | |
| amountContributed | decimal | Không | |
| paymentStatus | string | Không | |
| isCheckedIn | bool | Không | |

### CalendarCourtDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| sportName | string? | Không | |
| status | string | Không | |
| slots | List\<CalendarSlotDto\> | Không | Cấu trúc: xem Phụ lục CalendarSlotDto |

### CalendarSlotDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| courtId | Guid (uuid) | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| price | decimal | Không | |
| status | string | Không | Available \| Booked \| Maintenance (khóa / bảo trì) \| Reserved (giữ cho trận đấu giải) |
| isPast | bool | Không | Ca đã tới / qua giờ bắt đầu |
| isBookable | bool | Không | Người chơi đặt được ngay: ca trống, chưa qua giờ, sân con và cơ sở đang nhận đặt |
| bookingId | Guid (uuid)? | Không | |
| bookingStatus | string? | Không | |
| customerName | string? | Không | |
| customerPhone | string? | Không | |
| isWalkIn | bool | Không | |
| tournamentId | Guid (uuid)? | Không | Giải đấu đang giữ khung giờ chứa ca này |
| tournamentName | string? | Không | |
| matchId | Guid (uuid)? | Không | Trận đấu giải đang giữ ca (Status = Reserved) |
| matchName | string? | Không | |

### CashFlowDayItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| date | DateTime | Không | |
| deposits | decimal | Không | |
| bookingGrossValue | decimal | Không | |
| refunds | decimal | Không | |
| ownerEarnings | decimal | Không | |

### CashFlowTypeItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| type | string | Không | |
| status | string | Không | |
| description | string | Không | |
| count | int | Không | |
| amount | decimal | Không | |

### CommentResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| postId | Guid (uuid) | Không | |
| parentCommentId | Guid (uuid)? | Không | |
| userId | Guid (uuid) | Không | |
| userName | string | Không | |
| userAvatarUrl | string? | Không | |
| content | string | Không | |
| createdAt | DateTimeOffset | Không | |
| updatedAt | DateTimeOffset? | Không | |
| isMine | bool | Không | |
| replies | List\<CommentResponse\> | Không | Các câu trả lời (chỉ có ở bình luận gốc). Cấu trúc: xem Phụ lục CommentResponse |

### CourtResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| facilityId | Guid (uuid) | Không | |
| categoryId | Guid (uuid) | Không | |
| categoryName | string | Không | |
| name | string | Không | |
| status | string | Không | |
| defaultPrice | decimal | Không | |

### CourtSlotResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| courtId | Guid (uuid) | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| price | decimal | Không | |
| status | string | Không | Available \| Booked \| Maintenance (khóa / bảo trì) \| Reserved (giữ cho trận đấu giải) |
| isPast | bool | Không | Ca đã tới / qua giờ bắt đầu |
| isBookable | bool | Không | Người chơi đặt được ngay: ca trống, chưa qua giờ, sân con và cơ sở đang nhận đặt |

### DashboardBookings

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| inRange | int | Không | |
| paid | int | Không | |
| checkedIn | int | Không | |
| cancelled | int | Không | |
| pending | int | Không | |
| cancelRate | decimal | Không | % đơn bị hủy trong kỳ |

### DashboardCourtItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| facilityName | string | Không | |
| bookings | int | Không | |
| revenue | decimal | Không | |
| sellableSlots | int | Không | |
| bookedSlots | int | Không | |
| occupancyRate | double | Không | |

### DashboardDayItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| date | DateTime | Không | |
| bookings | int | Không | |
| revenue | decimal | Không | |

### DashboardFacilities

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| total | int | Không | |
| approved | int | Không | |
| pending | int | Không | |
| rejected | int | Không | |
| courts | int | Không | |

### DashboardFacilityItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| bookings | int | Không | |
| revenue | decimal | Không | |

### DashboardHourItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| hour | int | Không | |
| bookings | int | Không | |

### DashboardLfg

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| createdInRange | int | Không | |
| open | int | Không | |
| filled | int | Không | |
| cancelled | int | Không | |

### DashboardPending

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityApprovals | int | Không | |
| ownerVerifications | int | Không | |
| withdrawals | int | Không | |
| withdrawalAmount | decimal | Không | |
| openReports | int | Không | |

### DashboardRevenue

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bookingGrossValue | decimal | Không | |
| platformRevenue | decimal | Không | |
| bookingCommissionRevenue | decimal | Không | |
| promotionRevenue | decimal | Không | |
| ownerBookingEarnings | decimal | Không | |
| totalDeposits | decimal | Không | |
| withdrawalsCompleted | decimal | Không | |
| totalWalletBalance | decimal | Không | |
| totalFrozenBalance | decimal | Không | |
| currentBookingFeePercent | decimal | Không | |

### DashboardTournaments

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| total | int | Không | |
| open | int | Không | |
| inProgress | int | Không | |
| finished | int | Không | |
| cancelled | int | Không | |
| locked | int | Không | |

### DashboardUsers

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| total | int | Không | |
| players | int | Không | |
| owners | int | Không | |
| admins | int | Không | |
| locked | int | Không | |
| newInRange | int | Không | |
| claimBanned | int | Không | |
| belowFairPlayThreshold | int | Không | |

### DashboardWeekdayItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| dayOfWeek | DayOfWeek | Không | |
| bookings | int | Không | |

### FacilityAreaStatItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| area | string | Không | |
| count | int | Không | |

### FacilityBookingParticipantDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| userId | Guid (uuid) | Không | |
| fullName | string | Không | |
| phone | string? | Không | |
| amountContributed | decimal | Không | |
| paymentStatus | string | Không | |
| isCheckedIn | bool | Không | |

### FacilityCalendarResponse

*Lịch toàn bộ sân con của cơ sở trong 1 ngày (màn quản lý của chủ sân)*

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| date | DateTime | Không | |
| totalSlots | int | Không | |
| bookedSlots | int | Không | |
| availableSlots | int | Không | |
| lockedSlots | int | Không | |
| reservedSlots | int | Không | Ca đang giữ cho trận đấu giải |
| courts | List\<CalendarCourtDto\> | Không | Cấu trúc: xem Phụ lục CalendarCourtDto |

### FacilityImageResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| url | string | Không | |
| isThumbnail | bool | Không | |

### FacilityRankItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| ownerName | string | Không | |
| revenue | decimal | Không | |
| averageRating | double | Không | |
| reviewCount | int | Không | |
| reportCount | int | Không | |

### FacilityReviewStatisticsItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| totalReviews | int | Không | |
| averageRating | double | Không | |
| unrepliedCount | int | Không | |
| ratingDistribution | Dictionary\<int, int\> | Không | |

### FairPlayAdjustmentItemResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| delta | decimal | Không | |
| reason | string | Không | |
| source | string | Không | |
| referenceId | Guid (uuid)? | Không | |
| createdById | Guid (uuid)? | Không | |
| createdByName | string? | Không | |
| createdAt | DateTimeOffset | Không | |

### FairPlayRatingItemResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| reviewerId | Guid (uuid) | Không | |
| reviewerName | string? | Không | |
| revieweeId | Guid (uuid) | Không | |
| revieweeName | string? | Không | |
| contextId | Guid (uuid) | Không | |
| score | int | Không | |
| comment | string? | Không | |
| isHidden | bool | Không | |
| hiddenReason | string? | Không | |
| createdAt | DateTimeOffset | Không | |

### LfgParticipantResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| userId | Guid (uuid) | Không | |
| fullName | string | Không | |
| avatarUrl | string? | Không | |
| fairPlayScore | decimal | Không | |
| status | string | Không | PENDING \| ACCEPTED \| REJECTED \| LEFT \| REMOVED \| CANCELLED |
| paymentStatus | string | Không | PENDING \| HELD (đang tạm giữ trong ví người chơi) \| RELEASED (đã chuyển cho chủ kèo) \| REFUNDED |
| amountPaid | decimal | Không | |
| settledAt | DateTimeOffset? | Không | Thời điểm tiền tạm giữ được chuyển cho chủ kèo hoặc hoàn lại |
| isCheckedIn | bool | Không | |
| joinedAt | DateTimeOffset | Không | |

### LfgSportStatisticsItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| sportCategoryId | Guid (uuid) | Không | |
| sportName | string | Không | |
| cardCount | int | Không | |
| filledCount | int | Không | |

### MatchSetScoreDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| setNumber | int | Không | |
| scoreP1 | int | Không | |
| scoreP2 | int | Không | |

### MyTournamentOwnerResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| name | string | Không | |
| status | string | Không | |
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| categoryId | Guid (uuid) | Không | |
| categoryName | string? | Không | |
| totalChildren | int | Không | |
| totalParticipants | int | Không | |
| children | List\<TournamentChildResponse\> | Không | Cấu trúc: xem Phụ lục TournamentChildResponse |

### NotificationDailyStatItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| date | string | Không | Ngày theo giờ Việt Nam (yyyy-MM-dd) |
| sent | int | Không | |
| read | int | Không | |

### NotificationTypeSetting

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| type | string | Không | |
| enabled | bool | Không | |
| mandatory | bool | Không | Nhóm bắt buộc, không tắt được |

### NotificationTypeStatItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| type | string | Không | |
| total | int | Không | |
| read | int | Không | |
| readRate | double | Không | |

### OwnerBookingSummaryResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| bookingId | Guid (uuid) | Không | |
| bookingStatus | string | Không | |
| isWalkIn | bool | Không | |
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| sportName | string? | Không | |
| courtSlotId | Guid (uuid) | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| totalAmount | decimal | Không | |
| hostId | Guid (uuid) | Không | |
| customerName | string | Không | |
| customerPhone | string? | Không | |
| customerNote | string? | Không | |
| participantCount | int | Không | |
| checkedInCount | int | Không | |
| createdAt | DateTimeOffset | Không | |

### OwnerEarningFacilityItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| bookingEarnings | decimal | Không | |
| cancellationFeeEarnings | decimal | Không | |
| pendingBookingAmount | decimal | Không | |

### PrizeDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| position | string | Không | |
| rewardAmount | decimal | Không | |

### ReportDetailResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| reporterId | Guid (uuid) | Không | |
| reporterName | string | Không | |
| targetType | string | Không | |
| bookingId | Guid (uuid)? | Không | |
| facilityId | Guid (uuid)? | Không | |
| facilityName | string? | Không | |
| courtName | string? | Không | |
| bookingStartTime | DateTimeOffset? | Không | |
| bookingEndTime | DateTimeOffset? | Không | |
| bookingTotalAmount | decimal? | Không | |
| targetUserId | Guid (uuid)? | Không | |
| targetUserName | string? | Không | |
| targetObjectId | Guid (uuid)? | Không | |
| reason | string | Không | |
| description | string | Không | |
| evidenceImageUrls | List\<string\> | Không | |
| requestedRefundPercentage | int? | Không | |
| status | string | Không | |
| hasOwnerResponded | bool | Không | |
| appliedRefundPercentage | int? | Không | |
| refundedAmount | decimal? | Không | |
| createdAt | DateTimeOffset | Không | |
| updatedAt | DateTimeOffset? | Không | |
| reporterEmail | string? | Không | |
| reporterPhone | string? | Không | |
| bookingStatus | string? | Không | |
| facilityAddress | string? | Không | |
| ownerResponse | string? | Không | |
| ownerEvidenceUrls | List\<string\> | Không | |
| ownerRespondedAt | DateTimeOffset? | Không | |
| adminNote | string? | Không | |
| resolvedByAdminId | Guid (uuid)? | Không | |
| resolvedByAdminName | string? | Không | |
| resolvedAt | DateTimeOffset? | Không | |

### ReportReasonCountDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| reason | string | Không | |
| count | int | Không | |

### ReportTargetTypeCountDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| targetType | string | Không | |
| count | int | Không | |

### SharedLfgCardResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| facilityName | string | Không | |
| courtName | string | Không | |
| sportName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| totalSlots | int | Không | |
| remainingSlots | int | Không | |
| pricePerPerson | decimal | Không | |
| skillLevelTag | string? | Không | |
| status | string | Không | PENDING (đang mở) \| FILLED \| CANCELLED |
| isJoinable | bool | Không | Còn nhận người: đang mở, còn suất và chưa tới giờ chơi |

### SharedTournamentResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| name | string | Không | |
| facilityName | string | Không | |
| status | string | Không | |
| entryFee | decimal | Không | |
| maxParticipants | int | Không | |

### SlotPriceRule

*Giá riêng cho 1 khung giờ khi sinh ca (giờ vàng, cuối tuần...)*

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| daysOfWeek | List\<DayOfWeek\>? | Không | Thứ áp dụng: 0 = Chủ nhật, 1 = Thứ 2 ... 6 = Thứ 7. Bỏ trống = mọi ngày |
| startTime | TimeSpan | Không | Ca bắt đầu trong \[StartTime, EndTime) (giờ Việt Nam) sẽ dùng giá này |
| endTime | TimeSpan | Không | |
| price | decimal | Không | |

### SportCategoryResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| name | string | Không | |
| rulesDescription | string? | Không | |

### SportProfileItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| sportCategoryId | Guid (uuid) | Không | |
| skillLevel | string | Không | BEGINNER \| INTERMEDIATE \| ADVANCED \| PROFESSIONAL |

### TeamMemberResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| accountId | Guid (uuid) | Không | |
| fullName | string | Không | |
| phone | string? | Không | |
| avatarUrl | string? | Không | |
| joinedAt | DateTimeOffset | Không | |

### TeamTournamentHistoryResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| participantId | Guid (uuid) | Không | |
| tournamentId | Guid (uuid) | Không | |
| tournamentName | string | Không | |
| parentTournamentId | Guid (uuid)? | Không | |
| parentTournamentName | string? | Không | |
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| tournamentStatus | string | Không | |
| paymentStatus | string | Không | |
| isCheckedIn | bool | Không | |
| entryFee | decimal | Không | |

### TopReportedFacilityDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| facilityId | Guid (uuid) | Không | |
| facilityName | string | Không | |
| ownerId | Guid (uuid) | Không | |
| totalReportCount | int | Không | |
| pendingOrRespondedCount | int | Không | |
| resolvedRefundedCount | int | Không | |
| totalRefundedAmount | decimal | Không | |

### TournamentChildDto

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| name | string | Không | |
| categoryType | TournamentCategoryType | Không | |
| maxParticipants | int | Không | |
| entryFee | decimal | Không | |
| prizes | List\<PrizeDto\> | Không | Cấu trúc: xem Phụ lục PrizeDto |

### TournamentChildResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| name | string | Không | |
| categoryType | string | Không | |
| categoryTypeName | string | Không | |
| registrationGuide | string | Không | |
| format | string | Không | |
| maxParticipants | int | Không | |
| currentParticipants | int | Không | |
| entryFee | decimal | Không | |
| status | string | Không | |
| prizes | List\<TournamentPrizeResponse\> | Không | Cấu trúc: xem Phụ lục TournamentPrizeResponse |

### TournamentCourtBlockItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| slotCount | int | Không | |

### TournamentCourtConflictItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| slotId | Guid (uuid) | Không | |
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |
| reason | string | Không | |
| bookingId | Guid (uuid)? | Không | Đơn của khách đang chiếm ca (để chủ sân hủy / hoàn tiền nếu muốn) |

### TournamentMatchCourtItem

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| matchId | Guid (uuid) | Không | |
| roundName | string | Không | |
| status | string | Không | |
| courtId | Guid (uuid) | Không | |
| courtName | string | Không | |
| startTime | DateTimeOffset | Không | |
| endTime | DateTimeOffset | Không | |

### TournamentPrizeResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| position | string | Không | |
| rewardAmount | decimal | Không | |

### UserSportResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| sportCategoryId | Guid (uuid) | Không | |
| sportName | string | Không | |
| skillLevel | string | Không | BEGINNER \| INTERMEDIATE \| ADVANCED \| PROFESSIONAL |

### WalletTransactionResponse

| **Trường** | **Kiểu** | **Bắt buộc** | **Mô tả** |
|---|---|---|---|
| id | Guid (uuid) | Không | |
| type | string | Không | DEPOSIT \| FREEZE (tạm giữ) \| PAYOUT \| REFUND \| RELEASE (tiền tạm giữ được chuyển đi) |
| amount | decimal | Không | |
| status | string | Không | |
| description | string | Không | Mô tả dễ đọc của giao dịch |
| balanceChange | decimal | Không | Số dư khả dụng thay đổi: + tiền vào, - tiền ra, 0 nếu chỉ dịch chuyển tiền đang tạm giữ |
| note | string? | Không | |
| referenceId | Guid (uuid)? | Không | |
| createdAt | DateTimeOffset | Không | |
