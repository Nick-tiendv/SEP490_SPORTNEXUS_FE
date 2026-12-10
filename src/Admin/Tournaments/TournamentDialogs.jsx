import { useState } from 'react'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { approveTournament, cancelTournament, demoFillTournament, lockTournament, rejectTournament, unlockTournament } from '../../api/admin/tournamentApi.js'
import { money } from './tournamentData.js'

const noop = () => {}
// Chạy một thao tác API trong hộp thoại: quản lý trạng thái đang gửi và lỗi. message có thể là hàm nhận kết quả API.
function useSubmit(onDone) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const run = async (task, message) => {
    setSubmitting(true); setError('')
    try { const result = await task(); onDone(typeof message === 'function' ? message(result) : message) } catch (err) {
      // 409: trạng thái giải vừa thay đổi (vd Ban tổ chức rút form / quá hạn duyệt) → đóng hộp, báo message BE và tải lại.
      if (err.status === 409) return onDone(err.message)
      setError(err.message); setSubmitting(false)
    }
  }
  return { submitting, error, setError, run }
}

// Admin không tạo giải: chủ sân và người chơi tạo. Giải do người chơi tạo ở trạng thái chờ Admin duyệt (approve / reject).
// Admin chỉ theo dõi giải (QĐ-G): bốc thăm, tạo nhánh, nhập tỉ số, thêm người do Ban tổ chức làm; Admin chỉ duyệt / khóa / hủy.

const actions = {
  cancel: { title: 'Xác nhận hủy giải', button: 'Xác nhận hủy giải', danger: true, reason: true, task: (context, reason, extra) => cancelTournament(context.tournament.id, reason, extra.rentRefundPercent), message: context => `Đã hủy giải ${context.tournament.name}.` },
  lock: { title: 'Khóa giải đấu', button: 'Khóa giải', danger: true, reason: true, task: (context, reason) => lockTournament(context.tournament.id, reason), message: context => `Đã khóa giải ${context.tournament.name}.` },
  approve: { title: 'Duyệt giải đấu', button: 'Duyệt giải', task: context => approveTournament(context.tournament.id), message: context => `Đã duyệt giải ${context.tournament.name}.` },
  reject: { title: 'Từ chối giải đấu', button: 'Từ chối', danger: true, reason: true, task: (context, reason) => rejectTournament(context.tournament.id, reason), message: context => `Đã từ chối giải ${context.tournament.name}.` },
  unlock: { title: 'Mở khóa giải đấu', button: 'Mở khóa', task: context => unlockTournament(context.tournament.id), message: context => `Đã mở khóa giải ${context.tournament.name}.` },
}
const explanation = (type, context) => ({
  cancel: 'Hủy toàn bộ giải đấu. Việc hoàn phí cho người đã đăng ký do backend xử lý theo chính sách hiện hành.',
  lock: 'Khóa giải để tạm dừng hoạt động (ví dụ nội dung chưa rõ ràng, có báo cáo vi phạm). Ban tổ chức sẽ thấy lý do khóa.',
  approve: `Giải do ${context.tournament.organizer || 'người chơi'} tạo sẽ hiện công khai và bắt đầu nhận đăng ký.`,
  reject: 'Giải không được công khai và không nhận đăng ký. Ban tổ chức sẽ thấy lý do từ chối.',
  unlock: context.tournament.lockReason ? `Lý do khóa trước đó: ${context.tournament.lockReason}` : 'Cho phép giải hoạt động trở lại.',
}[type])

// approve / reject / cancel / lock / unlock (PATCH /api/v1/admin/tournaments/{id}/…).
export function TournamentActionDialog({ type, context, onClose, onDone }) {
  const action = actions[type]
  const [reason, setReason] = useState('')
  const [rentRefund, setRentRefund] = useState('100')
  const { submitting, error, setError, run } = useSubmit(onDone)
  const name = context.tournament.name
  const confirm = () => {
    if (action.reason && !reason.trim()) return setError('Vui lòng nhập lý do.')
    const rentRefundPercent = rentRefund === '' ? null : Number(rentRefund)
    if (type === 'cancel' && rentRefundPercent != null && (!Number.isFinite(rentRefundPercent) || rentRefundPercent < 0 || rentRefundPercent > 100)) return setError('Phần trăm hoàn tiền thuê sân phải từ 0 đến 100.')
    run(() => action.task(context, reason.trim(), { rentRefundPercent }), action.message(context))
  }
  return <DemoDialog title={action.title} onClose={submitting ? noop : onClose}>
    <p><strong>{name}</strong></p>
    <p className="tournaments-dialog-explanation">{explanation(type, context)}</p>
    {action.reason && <div className="users-form"><label>Lý do<textarea rows={3} maxLength={500} value={reason} onChange={event => setReason(event.target.value)} placeholder={type === 'lock' || type === 'reject' ? 'Ví dụ: Nội dung giới thiệu giải chưa rõ ràng…' : 'Ví dụ: Không đủ người đăng ký…'} /></label>
      {type === 'cancel' && <label>% hoàn tiền thuê sân cho Ban tổ chức<input type="number" min={0} max={100} step={1} value={rentRefund} onChange={event => setRentRefund(event.target.value)} /><small>Chỉ áp dụng cho giải do người ngoài thuê sân tổ chức: hoàn cho các ca chưa đá, ca đã qua giờ vẫn về chủ sân.</small></label>}
    </div>}
    {error && <p className="users-form-error" role="alert">{error}</p>}
    <footer><button className="users-button" onClick={onClose} disabled={submitting}>Giữ nguyên</button><button className={`users-button ${action.danger ? 'users-danger' : 'primary'}`} onClick={confirm} disabled={submitting}>{submitting ? 'Đang xử lý…' : action.button}</button></footer>
  </DemoDialog>
}

// Demo: lấp suất trống của giải (POST /api/v1/admin/tournaments/{id}/demo-fill). Người chơi / đội đăng ký qua luồng thật nên bị trừ lệ phí.
export function TournamentDemoFillDialog({ context, onClose, onDone }) {
  const [count, setCount] = useState('')
  const [createTeams, setCreateTeams] = useState(true)
  const { submitting, error, setError, run } = useSubmit(onDone)
  const { tournament, targetId, entryFee } = context
  const confirm = () => {
    const value = count.trim() ? Number(count) : undefined
    if (value !== undefined && (!Number.isInteger(value) || value < 1)) return setError('Số lượng phải là số nguyên từ 1 trở lên, hoặc để trống để lấp đủ.')
    run(() => demoFillTournament(targetId, { count: value, createTeams }), result => result?.message || `Đã lấp người cho giải ${tournament.name}.`)
  }
  return <DemoDialog title="Lấp người demo" onClose={submitting ? noop : onClose}>
    <p><strong>{tournament.name}</strong></p>
    <p className="tournaments-dialog-explanation">Kéo người chơi (giải đội: kéo đội) vào các suất còn trống. Mỗi lượt đi qua đúng luồng đăng ký thật: {entryFee > 0 ? `trừ lệ phí ${money(entryFee)} vào ví người đăng ký (giải đội: ví đội trưởng)` : 'giải miễn phí'}, kiểm tra Elo và hạn đăng ký; ai không đủ điều kiện hoặc không đủ tiền thì bỏ qua.</p>
    <div className="users-form">
      <label>Số lượng cần thêm<input type="number" min={1} value={count} onChange={event => setCount(event.target.value)} placeholder="Để trống = lấp đủ suất còn trống" /></label>
      <label style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={createTeams} onChange={event => setCreateTeams(event.target.checked)} />Thiếu thì tự tạo tài khoản người chơi (ví nạp sẵn 2.000.000 Điểm, mật khẩu Demo@123) và lập đội mới</label>
    </div>
    {error && <p className="users-form-error" role="alert">{error}</p>}
    <footer><button className="users-button" onClick={onClose} disabled={submitting}>Đóng</button><button className="users-button primary" onClick={confirm} disabled={submitting}>{submitting ? 'Đang lấp người…' : 'Lấp người'}</button></footer>
  </DemoDialog>
}
