import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import { closeTournamentCourt, reopenTournamentCourt, shiftTournamentCourt } from '../../api/tournamentOpsApi.js'

// Thao tác trên 1 sân khi giải đang diễn ra (Trung tâm sự cố + bảng điều phối dùng chung).
// close / shift trả { data: { courtId, unplaced, moved[] }, message }: message của BE đã gồm số trận đổi lịch / chưa có chỗ.
const report = ({ data, message }, fallback) => {
  const text = message || fallback
  if (data?.unplaced > 0) toast.warning(text)
  else toast.success(text)
  return data || null
}

// Trả kết quả (moved / unplaced) hoặc null khi BTC hủy / lỗi
export async function closeCourtAction(tournamentId, court) {
  const ok = await confirmDialog(
    `Ngưng dùng ${court.courtName || 'sân này'} cho giải? Các trận chưa bắt đầu trên sân được chuyển sang chỗ trống sớm nhất ở sân khác và hai bên được báo đổi lịch. Trận đang đá trên sân không bị chuyển.`,
    { title: 'Ngưng sân', confirmLabel: 'Ngưng sân', danger: true },
  )
  if (!ok) return null
  try {
    return report(await closeTournamentCourt(tournamentId, court.courtId), 'Đã ngưng dùng sân cho giải này.')
  } catch (error) {
    toast.error(error.message)
    return null
  }
}

export async function reopenCourtAction(tournamentId, court) {
  if (!(await confirmDialog(`Dùng lại ${court.courtName || 'sân này'} cho giải?`, { title: 'Dùng lại sân', confirmLabel: 'Dùng lại', danger: false }))) return false
  try {
    const { message } = await reopenTournamentCourt(tournamentId, court.courtId)
    toast.success(message || 'Đã dùng lại sân.')
    return true
  } catch (error) {
    toast.error(error.message)
    return false
  }
}

// resumeAt: ISO hoặc rỗng (= chờ trận đang đá trên sân xong). Lỗi ném ra để hộp thoại giữ nguyên
export async function shiftCourtAction(tournamentId, court, resumeAt) {
  return report(await shiftTournamentCourt(tournamentId, court.courtId, resumeAt || undefined), 'Đã lùi lịch trên sân.')
}
