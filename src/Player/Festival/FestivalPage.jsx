// Trang công khai /festivals/:festivalId: thông tin, các giải, bảng tổng sắp huy chương theo đơn vị, người đấu từ 2 giải.
// canManage (BTC ngày hội / Admin): sửa, xóa, thêm / bỏ giải, xếp đơn vị. Docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 11.
import { Fragment, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { addFestivalTournament, deleteFestival, getFestival, removeFestivalTournament } from '../../api/festivalApi.js'
import { getMyTournaments } from '../../api/owner/tournamentApi.js'
import { useAuth } from '../../context/authContext.js'
import { confirmDialog } from '../../components/common/confirm.js'
import { formatDate } from '../../CourtOwner/shared.js'
import { useApi } from '../../hooks/useApi.js'
import FestivalFormModal from './FestivalFormModal.jsx'
import FestivalUnitsModal from './FestivalUnitsModal.jsx'

const STATUS = { OPEN: ['Mở đăng ký', 'blue'], IN_PROGRESS: ['Đang diễn ra', 'amber'], FINISHED: ['Đã kết thúc', 'green'], CANCELLED: ['Đã hủy', 'gray'] }
const APPROVAL = { PENDING_OWNER: 'Chờ chủ sân đồng ý', PENDING: 'Chờ Admin duyệt', REJECTED: 'Bị từ chối' }
const MEDAL = { 1: ['Vàng', '#ca8a04'], 2: ['Bạc', '#64748b'], 3: ['Đồng', '#b45309'] }
const dateRange = (start, end) => (start || end ? `${start ? formatDate(start) : '…'} – ${end ? formatDate(end) : '…'}` : '')
const isPlayerRole = (role) => /^player$/i.test(String(role || ''))
const isAdminRole = (role) => /admin/i.test(String(role || ''))

function AddTournamentModal({ festival, onClose, onAdded }) {
  const inFestival = new Set(festival.tournaments.map((item) => String(item.id)))
  const mine = useApi(() => getMyTournaments(), [], { initialData: null })
  const options = (mine.data || []).filter((item) => !inFestival.has(String(item.id))
    && String(item.status || '').toUpperCase() !== 'CANCELLED' && String(item.approvalStatus || '').toUpperCase() !== 'REJECTED')
  const [busy, setBusy] = useState('')
  const add = async (tournament) => {
    setBusy(tournament.id)
    try {
      await addFestivalTournament(festival.id, tournament.id)
      toast.success(`Đã thêm "${tournament.name}" vào ngày hội.`)
      onAdded()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy('')
    }
  }
  return (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="festival-add-title" style={{ width: 'min(620px, 100%)' }}>
        <div className="snx-modal-head">
          <div>
            <h2 id="festival-add-title" className="snx-card-title">Thêm giải vào ngày hội</h2>
            <p className="snx-card-subtitle">Chỉ thêm được giải do bạn tổ chức. Giải đang thuộc ngày hội khác cần bỏ khỏi ngày hội đó trước.</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose}><span className="material-symbols-outlined">close</span></button>
        </div>
        {mine.error && <div className="snx-alert snx-alert--error">{mine.error}</div>}
        {!mine.error && !mine.data && <p className="snx-muted">Đang tải giải của bạn…</p>}
        {mine.data && !options.length && <p className="snx-muted">Không còn giải nào của bạn để thêm.</p>}
        {options.length > 0 && (
          <div className="snx-list">
            {options.map((item) => (
              <div key={item.id} className="snx-row" style={{ gap: 10, padding: '10px 0', borderBottom: '1px solid #eef2f0' }}>
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block' }}>{item.name}</strong>
                  <span className="snx-muted" style={{ fontSize: 13 }}>{[item.categoryName, dateRange(item.startDate, item.endDate)].filter(Boolean).join(' · ')}</span>
                </div>
                <span className="snx-spacer" />
                <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => add(item)} disabled={!!busy}>{busy === item.id ? 'Đang thêm…' : 'Thêm'}</button>
              </div>
            ))}
          </div>
        )}
        <div className="snx-modal-foot"><button type="button" className="snx-btn snx-btn--ghost" onClick={onClose}>Xong</button></div>
      </div>
    </div>
  )
}

export default function FestivalPage() {
  const { festivalId } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  const festival = useApi(() => getFestival(festivalId), [festivalId])
  const [modal, setModal] = useState('')
  const [openUnit, setOpenUnit] = useState('')
  const data = festival.data

  // Mở giải: BTC vào màn quản lý, người chơi mở chi tiết giải, khách xem trực tiếp khi giải đang diễn ra
  const tournamentLink = (item) => {
    const id = encodeURIComponent(item.id)
    if (data.canManage && !isAdminRole(role)) return isPlayerRole(role) ? `/tournament?tab=organize&tournamentId=${id}` : `/owner/tournament?tournamentId=${id}`
    if (isPlayerRole(role)) return `/tournament?tournamentId=${id}`
    return String(item.status).toUpperCase() === 'IN_PROGRESS' ? `/live/${id}` : null
  }

  const remove = async (item) => {
    if (!(await confirmDialog(`Bỏ giải "${item.name}" khỏi ngày hội? Giải vẫn giữ nguyên, chỉ không còn tính vào bảng tổng sắp.`, { confirmLabel: 'Bỏ khỏi ngày hội', danger: true }))) return
    try {
      await removeFestivalTournament(data.id, item.id)
      toast.success('Đã bỏ giải khỏi ngày hội.')
      festival.refresh()
    } catch (error) {
      toast.error(error.message)
    }
  }
  const destroy = async () => {
    if (!(await confirmDialog(`Xóa ngày hội "${data.name}"? Các giải vẫn giữ nguyên.`, { confirmLabel: 'Xóa ngày hội' }))) return
    try {
      await deleteFestival(data.id)
      toast.success('Đã xóa ngày hội, các giải vẫn giữ nguyên.')
      navigate('/festivals')
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <div className="snx-page" style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-row" style={{ marginBottom: 12 }}>
        <Link className="snx-btn snx-btn--ghost snx-btn--sm" to="/festivals"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>Các ngày hội</Link>
        <span className="snx-spacer" />
        {!isAuthenticated && <Link className="snx-btn snx-btn--ghost snx-btn--sm" to="/login">Đăng nhập</Link>}
      </div>
      {festival.error && <div className="snx-alert snx-alert--error">{festival.error}</div>}
      {!festival.error && !data && <p className="snx-muted">Đang tải ngày hội…</p>}
      {data && (
        <>
          <header className="snx-card" style={{ padding: 0, overflow: 'hidden', marginBottom: 16 }}>
            {data.imageUrl && <img src={data.imageUrl} alt="" style={{ display: 'block', width: '100%', maxHeight: 240, objectFit: 'cover' }} />}
            <div style={{ padding: '16px 20px' }}>
              <div className="snx-row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <span className="snx-page-eyebrow">Ngày hội đa môn</span>
                  <h1 className="snx-page-title" style={{ margin: '4px 0' }}>{data.name}</h1>
                  <p className="snx-muted" style={{ margin: 0, fontSize: 14 }}>
                    {[dateRange(data.startDate, data.endDate), `Ban tổ chức: ${data.organizerName}`, `${data.tournaments.length} giải`, `${data.athletes} vận động viên`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="snx-spacer" />
                {data.canManage && (
                  <div className="snx-row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setModal('units')}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>groups</span>Xếp đơn vị</button>
                    <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setModal('edit')}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>edit</span>Sửa</button>
                    <button type="button" className="snx-btn snx-btn--danger snx-btn--sm" onClick={destroy}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>Xóa</button>
                  </div>
                )}
              </div>
              {data.description && <p style={{ margin: '12px 0 0', whiteSpace: 'pre-line', fontSize: 14 }}>{data.description}</p>}
            </div>
          </header>

          <section className="snx-card" style={{ marginBottom: 16 }}>
            <div className="snx-row" style={{ marginBottom: 10 }}>
              <h2 className="snx-card-title" style={{ fontSize: 16 }}>Bảng tổng sắp huy chương</h2>
            </div>
            {!data.medals.length
              ? <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Chưa có huy chương. Huy chương được tính khi các giải kết thúc{data.canManage ? ', theo đơn vị bạn xếp cho từng người' : ''}.</p>
              : (
                <div className="snx-table-wrap">
                  <table className="snx-table">
                    <thead><tr><th>Hạng</th><th>Đơn vị</th><th>Vàng</th><th>Bạc</th><th>Đồng</th><th>Tổng</th></tr></thead>
                    <tbody>
                      {data.medals.map((row) => {
                        const open = openUnit === row.unitName
                        return (
                          <Fragment key={row.unitName}>
                            <tr>
                              <td><strong>{row.rank}</strong></td>
                              <td>
                                <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" aria-expanded={open} onClick={() => setOpenUnit(open ? '' : row.unitName)} style={{ padding: '2px 6px' }}>
                                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{open ? 'expand_less' : 'expand_more'}</span>{row.unitName}
                                </button>
                              </td>
                              <td style={{ color: MEDAL[1][1], fontWeight: 700 }}>{row.gold}</td>
                              <td style={{ color: MEDAL[2][1], fontWeight: 700 }}>{row.silver}</td>
                              <td style={{ color: MEDAL[3][1], fontWeight: 700 }}>{row.bronze}</td>
                              <td>{row.gold + row.silver + row.bronze}</td>
                            </tr>
                            {open && (
                              <tr>
                                <td />
                                <td colSpan={5}>
                                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                                    {row.details.map((medal, index) => (
                                      <li key={`${medal.tournamentId}-${index}`}>
                                        <strong style={{ color: MEDAL[medal.rank]?.[1] }}>{MEDAL[medal.rank]?.[0] || `Hạng ${medal.rank}`}</strong> · {medal.tournamentName}{medal.winnerName ? ` · ${medal.winnerName}` : ''}
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            <p className="snx-muted" style={{ margin: '8px 0 0', fontSize: 12.5 }}>Xếp theo số vàng, rồi bạc, rồi đồng. Mỗi giải loại trực tiếp có 1 vàng, 1 bạc, 2 đồng. Huy chương của đội tính cho đơn vị của đội trưởng.</p>
          </section>

          <section className="snx-card" style={{ marginBottom: 16 }}>
            <div className="snx-row" style={{ marginBottom: 10 }}>
              <h2 className="snx-card-title" style={{ fontSize: 16 }}>Các giải</h2>
              <span className="snx-spacer" />
              {data.canManage && <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setModal('add')}><span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>Thêm giải</button>}
            </div>
            {!data.tournaments.length
              ? <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>{data.canManage ? 'Ngày hội chưa có giải. Bấm "Thêm giải" để thêm các giải bạn tổ chức.' : 'Ngày hội chưa có giải công khai.'}</p>
              : (
                <div className="snx-list">
                  {data.tournaments.map((item) => {
                    const [label, tone] = STATUS[String(item.status).toUpperCase()] || [item.status, 'gray']
                    const approval = APPROVAL[String(item.approvalStatus).toUpperCase()]
                    const link = tournamentLink(item)
                    return (
                      <div key={item.id} className="snx-row" style={{ gap: 10, padding: '10px 0', borderBottom: '1px solid #eef2f0', flexWrap: 'wrap' }}>
                        <div style={{ minWidth: 0 }}>
                          {link ? <Link to={link} style={{ fontWeight: 700 }}>{item.name}</Link> : <strong>{item.name}</strong>}
                          <span className="snx-muted" style={{ display: 'block', fontSize: 13 }}>{[item.sportName, dateRange(item.startDate, item.endDate), `${item.competitors} đấu thủ`].filter(Boolean).join(' · ')}</span>
                        </div>
                        <span className="snx-spacer" />
                        {approval && <span className="snx-badge snx-badge--amber">{approval}</span>}
                        <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                        {data.canManage && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => remove(item)}>Bỏ khỏi ngày hội</button>}
                      </div>
                    )
                  })}
                </div>
              )}
          </section>

          <section className="snx-card">
            <h2 className="snx-card-title" style={{ fontSize: 16, marginBottom: 10 }}>Vận động viên đa môn</h2>
            {!data.multiSportAthletes.length
              ? <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Chưa có ai thi đấu từ 2 giải trở lên.</p>
              : (
                <div className="snx-table-wrap">
                  <table className="snx-table">
                    <thead><tr><th>Vận động viên</th><th>Đơn vị</th><th>Số giải</th><th>Huy chương</th></tr></thead>
                    <tbody>
                      {data.multiSportAthletes.map((athlete) => (
                        <tr key={athlete.userId}>
                          <td>{isAuthenticated ? <Link to={`/athletes/${encodeURIComponent(athlete.userId)}`}>{athlete.fullName}</Link> : athlete.fullName}</td>
                          <td>{athlete.unitName || '—'}</td>
                          <td>{athlete.tournaments}</td>
                          <td>{athlete.medals}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </section>

          {modal === 'edit' && <FestivalFormModal festival={data} onClose={() => setModal('')} onSaved={() => { setModal(''); festival.refresh() }} />}
          {modal === 'units' && <FestivalUnitsModal festivalId={data.id} onClose={() => setModal('')} onSaved={() => { setModal(''); festival.refresh() }} />}
          {modal === 'add' && <AddTournamentModal festival={data} onClose={() => setModal('')} onAdded={festival.refresh} />}
        </>
      )}
    </div>
  )
}
