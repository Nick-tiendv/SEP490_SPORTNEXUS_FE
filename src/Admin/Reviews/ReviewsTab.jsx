import { useCallback, useEffect, useMemo, useState } from 'react'
import { Star, Search, EyeOff, Eye, MessageSquare, Building2, Users, ChevronLeft, ChevronRight, X } from 'lucide-react'
import StatCard from '../components/StatCard.jsx'
import { DemoDialog } from '../Users/UserDialogs.jsx'
import { useDebounced, usePagedList } from '../components/listHooks.js'
import { getFacilityReview, getFacilityReviewStatistics, hideFacilityReview, listFacilityReviews, unhideFacilityReview } from '../../api/admin/facilityReviewApi.js'
import { getFairPlayReasons, getFairPlayStatistics, hideFairPlayRating, listFairPlayRatings, unhideFairPlayRating } from '../../api/admin/fairPlayApi.js'
import { AdjustDialog } from '../Users/FairPlayTab.jsx'
import { reviewPlayLine } from '../../utils/facilityReview.js'

const PAGE_SIZE = 20
const number = value => (Number.isFinite(value) ? value.toLocaleString('vi-VN') : '—')
const decimal = value => (Number.isFinite(value) ? value.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : '—')
const percent = value => (Number.isFinite(value) ? `${(value <= 1 ? value * 100 : value).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—')
const date = value => (value ? new Date(value).toLocaleDateString('vi-VN') : '—')
const stars = value => (Number.isFinite(value) ? '★'.repeat(Math.round(value)) + '☆'.repeat(Math.max(0, 5 - Math.round(value))) : '—')
const noop = () => {}

// Tab "Đánh giá & Phản hồi": đánh giá cơ sở (/admin/facility-reviews) và đánh giá fair-play giữa người chơi (/admin/fair-play/ratings).
// focus = { userId, name }: mở sẵn Đánh giá Fair Play của một người (từ phiếu nghi đánh hội đồng).
// onReportsChanged: ẩn đánh giá cơ sở có thể tự đóng báo cáo FACILITY_REVIEW → trang cha tải lại số đếm báo cáo.
export default function ReviewsTab({ focus = null, onReportsChanged }) {
  const [kind, setKind] = useState(focus ? 'fairplay' : 'facility')
  return <>
    <div className="admin-segmented" role="tablist" aria-label="Loại đánh giá" style={{ marginBottom: 18 }}>{[['facility', 'Đánh giá cơ sở'], ['fairplay', 'Đánh giá Fair Play']].map(([value, text]) => <button key={value} type="button" role="tab" aria-selected={kind === value} className={kind === value ? 'selected' : ''} onClick={() => setKind(value)}>{text}</button>)}</div>
    {kind === 'facility' ? <FacilityReviews onReportsChanged={onReportsChanged} /> : <FairPlayRatings focus={focus} />}
  </>
}

// Hộp chi tiết bo góc giữa màn hình (giống tab Báo cáo): nền mờ bấm để đóng, Esc đóng khi không mở hộp thoại con.
function useEscapeClose(active, onClose) {
  useEffect(() => {
    if (!active) return undefined
    const onKey = event => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onClose])
}
function DetailModal({ label, onClose, children }) {
  return <>
    <div className="rr-drawer-backdrop" aria-hidden="true" onClick={onClose} />
    <aside className="rr-inspector rr-drawer" role="dialog" aria-label={label}>{children}</aside>
  </>
}

function useStats(loader, reload) {
  const [state, setState] = useState({ key: -1, value: {}, error: '' })
  useEffect(() => {
    let cancelled = false
    loader().then(value => !cancelled && setState({ key: reload, value, error: '' })).catch(error => !cancelled && setState(previous => ({ ...previous, key: reload, error: error.message })))
    return () => { cancelled = true }
  }, [loader, reload])
  return { ...state, loading: state.key !== reload }
}

function Pager({ page, list, onPage }) {
  const pages = Math.max(1, list.totalPages)
  return <footer className="rr-pagination"><span>Trang {page} / {pages} · {number(list.total)} kết quả</span><div><button className="rr-button" aria-label="Trang trước" disabled={list.loading || page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} /></button><button className="rr-button" aria-label="Trang sau" disabled={list.loading || page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={15} /></button></div></footer>
}

function ListState({ list, empty }) {
  if (list.loading && !list.items.length) return <div className="rr-empty"><Search size={28} /><h3>Đang tải…</h3></div>
  if (list.error) return <div className="rr-empty" role="alert"><h3>Không tải được dữ liệu</h3><p>{list.error}</p></div>
  if (!list.items.length) return <div className="rr-empty"><Star size={28} /><h3>{empty}</h3></div>
  return null
}

function VisibilityBadge({ hidden }) {
  return <span className={`rr-badge ${hidden ? 'rr-hidden' : 'rr-published'}`}>{hidden ? 'Đã ẩn' : 'Đang hiển thị'}</span>
}

function FacilityReviews({ onReportsChanged }) {
  const [filters, setFilters] = useState({ search: '', rating: '', replied: '', from: '', to: '' })
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const keyword = useDebounced(filters.search.trim())
  const params = useMemo(() => ({ Keyword: keyword, Rating: filters.rating, Replied: filters.replied, FromDate: filters.from, ToDate: filters.to, Page: page, PageSize: PAGE_SIZE }), [keyword, filters.rating, filters.replied, filters.from, filters.to, page])
  const list = usePagedList(listFacilityReviews, params, reload)
  const stats = useStats(getFacilityReviewStatistics, reload)
  const s = stats.value
  const listItem = list.items.find(item => item.id === selectedId)
  // Chi tiết (email người viết, chủ sân, người ẩn): GET /api/v1/admin/facility-reviews/{id}; trong lúc tải dùng dòng danh sách.
  const [detail, setDetail] = useState({ key: '', value: null })
  const detailKey = selectedId ? `${selectedId}#${reload}` : ''
  useEffect(() => {
    if (!detailKey) return undefined
    let cancelled = false
    getFacilityReview(detailKey.split('#')[0]).then(value => !cancelled && setDetail({ key: detailKey, value })).catch(() => !cancelled && setDetail({ key: detailKey, value: null }))
    return () => { cancelled = true }
  }, [detailKey])
  const review = listItem && detail.key === detailKey && detail.value ? { ...listItem, ...detail.value } : listItem
  const change = (key, value) => { setFilters(previous => ({ ...previous, [key]: value })); setPage(1) }
  const closeDetail = useCallback(() => setSelectedId(null), [])
  useEscapeClose(Boolean(review) && !dialog, closeDetail)

  return <>
    <div className="rr-stats">{[
      ['Tổng đánh giá', number(s.totalReviews), MessageSquare, `${number(s.newReviewsLast30Days)} đánh giá trong 30 ngày`],
      ['Điểm trung bình', decimal(s.averageRating), Star, stars(s.averageRating)],
      ['Đang hiển thị', number(s.visibleReviews), Eye, 'Người chơi nhìn thấy'],
      ['Đã ẩn', number(s.hiddenReviews), EyeOff, 'Bị quản trị viên ẩn'],
      ['Chủ sân phản hồi', percent(s.ownerReplyRate), Building2, 'Tỷ lệ đánh giá được trả lời'],
    ].map(([title, value, icon, supporting]) => <StatCard key={title} label={title} value={stats.loading ? '…' : value} icon={icon} supporting={supporting} />)}</div>
    {!stats.loading && s.totalReviews > 0 && <p className="rr-demo-note">Phân bổ sao: {s.distribution.map(item => `${item.star}★ ${number(item.count)}`).join(' · ')}{s.lowestRated.length ? ` · Điểm thấp nhất: ${s.lowestRated.slice(0, 3).map(item => `${item.name} (${decimal(item.rating)})`).join(', ')}` : ''}</p>}
    <div className="rr-content rr-content--full"><section className="rr-list"><div className="rr-toolbar"><label className="rr-search"><Search size={16} /><input aria-label="Tìm đánh giá" placeholder="Tìm theo nội dung, người đánh giá, cơ sở…" value={filters.search} onChange={event => change('search', event.target.value)} /></label>
      <div className="rr-filters" style={{ marginTop: 12 }}><label>Số sao<select value={filters.rating} onChange={event => change('rating', event.target.value)}><option value="">Tất cả</option>{[5, 4, 3, 2, 1].map(star => <option key={star} value={star}>{star} sao</option>)}</select></label><label>Chủ sân phản hồi<select value={filters.replied} onChange={event => change('replied', event.target.value)}><option value="">Tất cả</option><option value="true">Đã phản hồi</option><option value="false">Chưa phản hồi</option></select></label><label>Từ ngày<input type="date" value={filters.from} onChange={event => change('from', event.target.value)} /></label><label>Đến ngày<input type="date" value={filters.to} onChange={event => change('to', event.target.value)} /></label></div></div>
      <div className="rr-table-scroll"><table><thead><tr>{['Người đánh giá', 'Cơ sở', 'Số sao', 'Nội dung', 'Phản hồi', 'Hiển thị', 'Ngày'].map(text => <th key={text}>{text}</th>)}</tr></thead><tbody style={list.loading ? { opacity: 0.5 } : undefined}>{list.items.map(item => <tr key={item.id} className={selectedId === item.id ? 'selected' : ''} onClick={() => setSelectedId(item.id)}><td><button className="rr-row-button" onClick={() => setSelectedId(item.id)}>{item.user}</button>{reviewPlayLine(item) && <small style={{ display: 'block' }}>{reviewPlayLine(item)}</small>}</td><td>{item.facility}</td><td><span className={`rr-table-rating ${item.rating <= 2 ? 'low' : ''}`}><Star size={12} fill="currentColor" />{item.rating ?? '—'}</span></td><td className="rr-excerpt" title={item.comment}>{item.comment || '—'}</td><td>{item.reply ? 'Đã phản hồi' : '—'}</td><td><VisibilityBadge hidden={item.hidden} /></td><td>{date(item.createdAt)}</td></tr>)}</tbody></table></div>
      <ListState list={list} empty="Chưa có đánh giá cơ sở nào" /><Pager page={page} list={list} onPage={setPage} /></section>
      {review && <DetailModal label="Chi tiết đánh giá cơ sở" onClose={closeDetail}>
        <header><h2><Star size={17} />Chi tiết đánh giá</h2><button className="rr-button" aria-label="Đóng" onClick={() => setSelectedId(null)}><X size={14} /></button></header>
        <div className="rr-reviewer"><div className="rr-card-title"><small>NGƯỜI ĐÁNH GIÁ</small><VisibilityBadge hidden={review.hidden} /></div><div className="rr-person"><span className="rr-avatar">{review.user.slice(0, 1)}</span><div><strong>{review.user}</strong>{reviewPlayLine(review) && <small>{reviewPlayLine(review)}</small>}<small>{[review.userEmail, date(review.createdAt)].filter(Boolean).join(' · ')}</small></div></div></div>
        <div className="rr-target"><small>CƠ SỞ</small><div><Building2 size={16} /><strong>{review.facility}</strong></div>{review.ownerName && <small>Chủ sân: {review.ownerName}</small>}</div>
        <div className="rr-rating"><span>{stars(review.rating)}</span><strong>{review.rating ?? '—'}<small> / 5</small></strong></div>
        <blockquote>{review.comment || 'Không có nội dung.'}</blockquote>
        {review.reply && <div className="rr-note"><small>Chủ sân phản hồi · {date(review.repliedAt)}</small><p>{review.reply}</p></div>}
        {review.hidden && (review.hiddenReason || review.hiddenBy) && <div className="rr-warning">Lý do ẩn: {review.hiddenReason || '—'}{review.hiddenBy ? ` · bởi ${review.hiddenBy}` : ''}{review.hiddenAt ? ` · ${date(review.hiddenAt)}` : ''}</div>}
        <div className="rr-actions" style={{ marginTop: 16 }}><button className="rr-button" onClick={() => setDialog({ item: review, hide: !review.hidden })}>{review.hidden ? <><Eye size={14} />Hiện lại</> : <><EyeOff size={14} />Ẩn đánh giá</>}</button></div>
      </DetailModal>}</div>
    {dialog && <VisibilityDialog {...dialog} noun="đánh giá cơ sở" requireReason onHide={hideFacilityReview} onUnhide={unhideFacilityReview} onClose={() => setDialog(null)} onDone={() => { setDialog(null); setReload(value => value + 1); onReportsChanged?.() }} />}
  </>
}

function FairPlayRatings({ focus }) {
  const [filters, setFilters] = useState({ maxStars: focus ? '2' : '', hidden: '' })
  const [user, setUser] = useState(focus?.userId ? focus : null)
  const [page, setPage] = useState(1)
  const [reload, setReload] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [adjusting, setAdjusting] = useState(null) // { user, hide, comment }: điều chỉnh điểm sau khi ẩn / hiện đánh giá trận đã chốt
  const params = useMemo(() => ({ userId: user?.userId, maxStars: filters.maxStars, hidden: filters.hidden, page, pageSize: PAGE_SIZE }), [user, filters.maxStars, filters.hidden, page])
  const list = usePagedList(listFairPlayRatings, params, reload)
  const stats = useStats(getFairPlayStatistics, reload)
  const s = stats.value
  const rating = list.items.find(item => item.id === selectedId)
  const closeDetail = useCallback(() => setSelectedId(null), [])
  useEscapeClose(Boolean(rating) && !dialog, closeDetail)
  const change = (key, value) => { setFilters(previous => ({ ...previous, [key]: value })); setPage(1) }
  // Tên lý do chấm 1–2 sao: BE chỉ trả reasonId, tra theo GET /reviews/fair-play/reasons.
  const [reasons, setReasons] = useState([])
  useEffect(() => {
    let cancelled = false
    getFairPlayReasons().then(list => !cancelled && setReasons(list)).catch(() => {})
    return () => { cancelled = true }
  }, [])
  const reasonText = item => item.reasonName || (item.reasonId != null ? reasons.find(reason => String(reason.id) === String(item.reasonId))?.label || `Lý do #${item.reasonId}` : '')

  return <>
    <div className="rr-stats">{[
      ['Tổng đánh giá Fair Play', number(s.totalRatings), MessageSquare, `${number(s.ratingsLast30Days)} đánh giá trong 30 ngày`],
      ['Đã ẩn', number(s.hiddenRatings), EyeOff, 'Bị quản trị viên ẩn'],
      ['Điểm Fair Play TB', decimal(s.averageScore), Star, `Trên ${number(s.totalUsers)} người chơi`],
      ['Dưới ngưỡng', number(s.belowThresholdUsers), Users, `Ngưỡng nhận slot: ${number(s.minClaimScore)} điểm`],
      ['Bị cấm nhận slot', number(s.claimBannedUsers), Users, 'Quản lý ở trang Người dùng → Fair Play'],
    ].map(([title, value, icon, supporting]) => <StatCard key={title} label={title} value={stats.loading ? '…' : value} icon={icon} supporting={supporting} />)}</div>
    <div className="rr-content rr-content--full"><section className="rr-list"><div className="rr-toolbar"><div className="rr-filters"><label>Số sao tối đa<select value={filters.maxStars} onChange={event => change('maxStars', event.target.value)}><option value="">Tất cả</option>{[1, 2, 3, 4].map(star => <option key={star} value={star}>Từ {star} sao trở xuống</option>)}</select></label><label>Hiển thị<select value={filters.hidden} onChange={event => change('hidden', event.target.value)}><option value="">Tất cả</option><option value="false">Đang hiển thị</option><option value="true">Đã ẩn</option></select></label></div>
        {user && <p className="rr-demo-note"><Users size={14} />Đang xem đánh giá dành cho <strong>{user.name}</strong>. BE chưa lọc được theo trận nên danh sách gồm mọi trận của người này.<button type="button" className="rr-reset" onClick={() => { setUser(null); setPage(1) }}>Bỏ lọc người chơi</button></p>}</div>
      <div className="rr-table-scroll"><table><thead><tr>{['Người đánh giá', 'Người được đánh giá', 'Số sao', 'Lý do', 'Nhận xét', 'Hiển thị', 'Ngày'].map(text => <th key={text}>{text}</th>)}</tr></thead><tbody style={list.loading ? { opacity: 0.5 } : undefined}>{list.items.map(item => <tr key={item.id} className={selectedId === item.id ? 'selected' : ''} onClick={() => setSelectedId(item.id)}><td><button className="rr-row-button" onClick={() => setSelectedId(item.id)}>{item.rater}</button></td><td>{item.target}</td><td><span className={`rr-table-rating ${item.stars <= 2 ? 'low' : ''}`}><Star size={12} fill="currentColor" />{item.stars ?? '—'}</span></td><td className="rr-excerpt" title={reasonText(item)}>{reasonText(item) || '—'}</td><td className="rr-excerpt" title={item.comment}>{item.comment || '—'}</td><td><VisibilityBadge hidden={item.hidden} /></td><td>{date(item.createdAt)}</td></tr>)}</tbody></table></div>
      <ListState list={list} empty="Chưa có đánh giá Fair Play nào" /><Pager page={page} list={list} onPage={setPage} /></section>
      {rating && <DetailModal label="Chi tiết đánh giá Fair Play" onClose={closeDetail}>
        <header><h2><Star size={17} />Đánh giá Fair Play</h2><button className="rr-button" aria-label="Đóng" onClick={() => setSelectedId(null)}><X size={14} /></button></header>
        <div className="rr-reviewer"><div className="rr-card-title"><small>NGƯỜI ĐÁNH GIÁ</small><VisibilityBadge hidden={rating.hidden} /></div><div className="rr-person"><span className="rr-avatar">{rating.rater.slice(0, 1)}</span><div><strong>{rating.rater}</strong><small>{date(rating.createdAt)}{rating.context ? ` · ${rating.context}` : ''}</small></div></div></div>
        <div className="rr-target"><small>NGƯỜI ĐƯỢC ĐÁNH GIÁ</small><div><Users size={16} /><strong>{rating.target}</strong></div></div>
        <div className="rr-rating"><span>{stars(rating.stars)}</span><strong>{rating.stars ?? '—'}<small> / 5</small></strong></div>
        {reasonText(rating) && <p className="rr-demo-note">Lý do: <strong>{reasonText(rating)}</strong></p>}
        <blockquote>{rating.comment || 'Không có nhận xét.'}</blockquote>
        {rating.hidden && (rating.hiddenReason || rating.hiddenByName) && <div className="rr-warning">Lý do ẩn: {rating.hiddenReason || '—'}{rating.hiddenByName ? ` · ẩn bởi ${rating.hiddenByName}` : ''}{rating.hiddenAt ? ` lúc ${date(rating.hiddenAt)}` : ''}</div>}
        <p className="rr-demo-note">Đánh giá bị ẩn sẽ không được tính vào điểm Fair Play của người được đánh giá.</p>
        <div className="rr-actions"><button className="rr-button" onClick={() => setDialog({ item: rating, hide: !rating.hidden })}>{rating.hidden ? <><Eye size={14} />Hiện lại</> : <><EyeOff size={14} />Ẩn đánh giá</>}</button></div>
      </DetailModal>}</div>
    {dialog && <VisibilityDialog {...dialog} noun="đánh giá Fair Play" onHide={hideFairPlayRating} onUnhide={unhideFairPlayRating} onClose={() => setDialog(null)} onDone={result => {
      const item = dialog.item
      setDialog(null); setReload(value => value + 1)
      // Trận đã chốt điểm: ẩn / hiện không tự đổi điểm → mở sẵn hộp điều chỉnh điểm cho người bị đánh giá
      if (result?.contextSettled && item.targetId) setAdjusting({ user: { userId: item.targetId, name: item.target }, hide: dialog.hide, comment: item.comment })
    }} />}
    {adjusting && <AdjustDialog
      user={adjusting.user}
      initialDirection={adjusting.hide ? 'add' : 'subtract'}
      initialReason={adjusting.hide ? `Gỡ đánh giá ác ý: ${adjusting.comment || 'đánh giá đã bị ẩn'}`.slice(0, 500) : 'Hiện lại đánh giá Fair Play đã ẩn'}
      onClose={() => setAdjusting(null)}
      onDone={() => setAdjusting(null)}
    />}
  </>
}

function VisibilityDialog({ item, hide, noun, requireReason, onHide, onUnhide, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const confirm = async () => {
    if (hide && requireReason && !reason.trim()) return setError('Vui lòng nhập lý do ẩn.')
    setSubmitting(true); setError('')
    try {
      onDone(hide ? await onHide(item.id, reason.trim()) : await onUnhide(item.id))
    } catch (err) {
      setError(err.message); setSubmitting(false)
    }
  }
  return <DemoDialog title={hide ? `Ẩn ${noun}` : `Hiện lại ${noun}`} onClose={submitting ? noop : onClose}>
    <p>{hide ? `Ẩn ${noun} này khỏi người dùng?` : `Cho ${noun} này hiển thị trở lại?`}</p>
    {item.comment && <blockquote className="rr-note"><p>{item.comment}</p></blockquote>}
    {hide && <div className="users-form"><label>Lý do ẩn{requireReason ? '' : ' (không bắt buộc)'}<textarea rows={3} maxLength={500} value={reason} onChange={event => setReason(event.target.value)} placeholder="Ví dụ: Ngôn từ xúc phạm, nội dung không liên quan…" /></label></div>}
    {error && <p className="users-form-error" role="alert">{error}</p>}
    <footer><button className="users-button" onClick={onClose} disabled={submitting}>Hủy</button><button className={`users-button ${hide ? 'users-danger' : 'primary'}`} onClick={confirm} disabled={submitting}>{submitting ? 'Đang xử lý…' : 'Xác nhận'}</button></footer>
  </DemoDialog>
}
