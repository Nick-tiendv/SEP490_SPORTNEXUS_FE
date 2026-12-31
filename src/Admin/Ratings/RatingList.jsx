import { useEffect, useState } from 'react'
import { History, Search, SlidersHorizontal } from 'lucide-react'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { getRatingHistory, listRatings, setRating } from '../../api/admin/ratingApi.js'
import { getSportOptions } from '../../api/admin/facilityApi.js'
import { useRules } from '../../hooks/useRules.js'

const noop = () => {}
const PAGE_SIZE = 20
const ELO_MAX = 3000
const REASON_MAX = 500
const dateTime = value => (value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }) : '—')
const SOURCES = { MATCH: 'Trận giải', ADMIN: 'Quản trị viên', ASSESSMENT: 'Khảo sát', FEEDBACK: 'Nhận xét trình độ' }

// Lịch sử thay đổi 1 Elo: dòng đã hoàn lại (kết quả trận bị sửa) gạch ngang
function HistoryDialog({ item, onClose }) {
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ key: null, items: [], totalPages: 1, error: '' })
  useEffect(() => {
    let cancelled = false
    getRatingHistory(item.ratingId, { page, pageSize: PAGE_SIZE })
      .then(data => !cancelled && setState({ key: page, items: data.items, totalPages: data.totalPages || Math.max(1, Math.ceil(data.total / PAGE_SIZE)), error: '' }))
      .catch(err => !cancelled && setState({ key: page, items: [], totalPages: 1, error: err.message }))
    return () => { cancelled = true }
  }, [item.ratingId, page])
  const loading = state.key !== page
  return <DemoDialog title={`Lịch sử Elo · ${item.ownerName || '—'}`} onClose={onClose}>
    <p>{item.sportName} · Elo hiện tại <strong>{item.rating}</strong> ({item.rank})</p>
    {state.error && <p role="alert" className="users-form-error">{state.error}</p>}
    {loading && !state.items.length && <p>Đang tải…</p>}
    {!loading && !state.error && !state.items.length && <p>Chưa có thay đổi nào.</p>}
    {state.items.length > 0 && <div className="lfg-table-scroll"><table><thead><tr>{['Thời điểm', 'Nguồn', 'Elo', 'Thay đổi', 'Lý do / giải'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody style={loading ? { opacity: 0.5 } : undefined}>{state.items.map(row => <tr key={row.id} style={row.isReverted ? { textDecoration: 'line-through', color: 'var(--sn-gray-500)' } : undefined} title={row.isReverted ? 'Đã hoàn lại vì kết quả trận bị sửa' : undefined}>
        <td>{dateTime(row.createdAt)}</td>
        <td>{SOURCES[row.source] || row.source}{row.source === 'MATCH' && row.k ? <small>K = {row.k}</small> : null}</td>
        <td>{row.ratingBefore} → {row.ratingAfter}</td>
        <td><strong style={{ color: row.delta > 0 ? 'var(--sn-green-700)' : row.delta < 0 ? 'var(--sn-danger-text)' : undefined }}>{row.delta > 0 ? '+' : ''}{row.delta}</strong></td>
        <td>{row.tournamentName || row.reason || '—'}{row.isReverted && <small>Đã hoàn lại</small>}</td>
      </tr>)}</tbody></table></div>}
    {state.totalPages > 1 && <footer><button className="users-button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Trước</button><span>Trang {page} / {state.totalPages}</span><button className="users-button" disabled={loading || page >= state.totalPages} onClick={() => setPage(page + 1)}>Sau</button></footer>}
    <footer><button className="users-button" onClick={onClose}>Đóng</button></footer>
  </DemoDialog>
}

// Đặt lại Elo: không phải phạt (không trừ Fair Play, không khóa khảo sát); người chơi nhận thông báo kèm lý do
function SetRatingDialog({ item, onClose, onDone }) {
  const floor = useRules().EloFloor
  const [rating, setValue] = useState(String(item.rating))
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const submit = async () => {
    const value = Number(rating)
    if (!Number.isInteger(value) || value < floor || value > ELO_MAX) return setError(`Elo mới phải là số nguyên từ ${floor} đến ${ELO_MAX.toLocaleString('vi-VN')}.`)
    if (value === item.rating) return setError('Elo mới đang trùng Elo hiện tại.')
    if (!reason.trim()) return setError('Vui lòng nhập lý do.')
    setSubmitting(true); setError('')
    try {
      const { message } = await setRating(item.ratingId, { rating: value, reason: reason.trim() })
      onDone(message || `Đã đổi Elo ${item.rating} → ${value}.`)
    } catch (err) { setError(err.message); setSubmitting(false) }
  }
  return <DemoDialog title="Đặt lại Elo" onClose={submitting ? noop : onClose}>
    <p><strong>{item.ownerName || '—'}</strong> · {item.ownerType === 'TEAM' ? 'Đội' : 'Cá nhân'} · {item.sportName} · Elo hiện tại {item.rating}</p>
    <p>Đây không phải hình phạt: không trừ Fair Play, không khóa khảo sát. Phạt khai gian dùng nút ở tab Hồ sơ bị gắn cờ.{item.ownerType === 'TEAM' ? ' Khi đội đổi thành viên, Elo đội tính lại theo trung bình thành viên.' : ''}</p>
    <div className="users-form">
      <label>Elo mới ({floor} – {ELO_MAX.toLocaleString('vi-VN')})<input type="number" min={floor} max={ELO_MAX} value={rating} onChange={e => { setValue(e.target.value); setError('') }} /></label>
      <label>Lý do (bắt buộc)<textarea rows={3} maxLength={REASON_MAX} value={reason} onChange={e => { setReason(e.target.value); setError('') }} placeholder="VD: Nhập thành tích giải tỉnh" />
        <small>{item.ownerType === 'TEAM' ? 'Thành viên đội' : 'Người chơi'} đọc được lý do này trong thông báo. {reason.length} / {REASON_MAX} ký tự.</small></label>
      {error && <p role="alert" className="users-form-error">{error}</p>}
      <footer><button className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button className="users-button primary" onClick={submit} disabled={submitting}>{submitting ? 'Đang lưu…' : 'Đặt lại Elo'}</button></footer>
    </div>
  </DemoDialog>
}

// GET /api/v1/admin/ratings: tìm theo tên / email / tên đội, lọc môn, lọc người chơi hoặc đội; Elo cao trước
export default function RatingList({ onNotice }) {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [sportId, setSportId] = useState('')
  const [ownerType, setOwnerType] = useState('')
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [sports, setSports] = useState([])
  const [state, setState] = useState({ key: null, items: [], total: 0, totalPages: 1, error: '' })
  const [dialog, setDialog] = useState(null)
  const key = `${query}|${sportId}|${ownerType}|${page}|${reload}`

  useEffect(() => { getSportOptions().then(setSports).catch(() => setSports([])) }, [])
  // Ngừng gõ 0,4 giây mới tìm
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [search])
  useEffect(() => {
    let cancelled = false
    listRatings({ search: query, sportCategoryId: sportId, ownerType, page, pageSize: PAGE_SIZE })
      .then(data => !cancelled && setState({ key, items: data.items, total: data.total, totalPages: data.totalPages || Math.max(1, Math.ceil(data.total / PAGE_SIZE)), error: '' }))
      .catch(err => !cancelled && setState({ key, items: [], total: 0, totalPages: 1, error: err.message }))
    return () => { cancelled = true }
  }, [query, sportId, ownerType, page, key])
  const loading = state.key !== key
  const filter = setter => event => { setter(event.target.value); setPage(1) }
  const done = message => { setDialog(null); onNotice(message); setReload(v => v + 1) }

  return <>
    <section className="lfg-toolbar"><div className="lfg-filter-row">
      <label className="users-search"><Search size={15} /><input aria-label="Tìm người chơi hoặc đội" placeholder="Tên, email hoặc tên đội…" value={search} onChange={e => setSearch(e.target.value)} /></label>
      <label>Môn<select value={sportId} onChange={filter(setSportId)}><option value="">Tất cả môn</option>{sports.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label>Loại<select value={ownerType} onChange={filter(setOwnerType)}><option value="">Người chơi và đội</option><option value="USER">Người chơi</option><option value="TEAM">Đội</option></select></label>
    </div></section>
    <section className="lfg-table-panel"><header><h2>Danh sách Elo <span>{state.total}</span></h2></header>
      {state.error && <div className="users-notice" role="alert"><span>{state.error}</span></div>}
      <div className="lfg-table-scroll"><table><thead><tr>{['Người chơi / đội', 'Môn', 'Elo', 'Trận giải', 'Trạng thái', 'Cập nhật', ''].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody style={loading ? { opacity: 0.5 } : undefined}>{state.items.map(r => <tr key={r.ratingId}>
          <td><strong>{r.ownerName || '—'}</strong><small>{r.ownerType === 'TEAM' ? 'Đội' : r.ownerEmail || 'Cá nhân'}</small></td>
          <td>{r.sportName}</td>
          <td><strong>{r.rating}</strong><small>{r.rank}{r.position ? ` · hạng ${r.position}` : ''}</small></td>
          <td>{r.ratedMatches}{r.isProvisional && <small>Elo tạm tính</small>}</td>
          <td>{r.isFlagged || r.isAssessmentLocked ? <>{r.isFlagged && <small title={r.flagReason || undefined}>Bị gắn cờ</small>}{r.isAssessmentLocked && <small>Đã phạt, khóa khảo sát</small>}</> : '—'}</td>
          <td>{dateTime(r.updatedAt)}</td>
          <td><div style={{ display: 'flex', gap: 6 }}><button className="users-button" onClick={() => setDialog({ type: 'history', item: r })}><History size={13} />Lịch sử</button><button className="users-button" onClick={() => setDialog({ type: 'set', item: r })}><SlidersHorizontal size={13} />Đặt lại Elo</button></div></td>
        </tr>)}</tbody></table>
        {!loading && !state.error && !state.items.length && <p className="lfg-empty">Không có Elo nào khớp bộ lọc.</p>}</div>
      {state.totalPages > 1 && <footer style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, padding: 12 }}><button className="users-button" disabled={loading || page <= 1} onClick={() => setPage(page - 1)}>Trước</button><span>Trang {page} / {state.totalPages}</span><button className="users-button" disabled={loading || page >= state.totalPages} onClick={() => setPage(page + 1)}>Sau</button></footer>}
    </section>
    {dialog?.type === 'history' && <HistoryDialog item={dialog.item} onClose={() => setDialog(null)} />}
    {dialog?.type === 'set' && <SetRatingDialog item={dialog.item} onClose={() => setDialog(null)} onDone={done} />}
  </>
}
