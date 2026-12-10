import { useEffect, useState } from 'react'
import { getMyGivenRatings, getMyFacilityReviews } from '../../api/player/reviewApi.js'
import { reviewPlayLine } from '../../utils/facilityReview.js'

// Đánh giá tôi đã viết: đánh giá sân (GET /api/v1/facility-reviews/my-reviews)
// và Fair Play đã chấm cho người chơi cùng (GET /api/v1/fair-play/my-given-ratings)
const PAGE_SIZE = 10
const when = (v) => (v ? new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }) : '')
const clock = (v) => (v ? new Date(v).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }) : '')

const cardStyle = { background: '#fff', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '16px 18px' }
const emptyStyle = { background: '#fff', borderRadius: '16px', border: '1.5px dashed #CBD5E1', padding: '32px', textAlign: 'center', color: '#64748B' }
const headingStyle = { margin: '8px 0 0', fontSize: '15px', fontWeight: 800, color: '#0F172A' }

const Stars = ({ score }) => (
  <span aria-label={`${score} sao`} style={{ color: '#EAB308', fontSize: '16px', whiteSpace: 'nowrap' }}>{'★'.repeat(score)}<span style={{ color: '#CBD5E1' }}>{'★'.repeat(Math.max(0, 5 - score))}</span></span>
)

// Tải 1 danh sách có phân trang; trả về state + điều khiển trang
function usePagedList(fetchPage, errorText) {
  const [page, setPage] = useState(1)
  const [state, setState] = useState({ page: 0, data: null, error: '' })

  useEffect(() => {
    let cancelled = false
    fetchPage(page)
      .then((data) => !cancelled && setState({ page, data, error: '' }))
      .catch((error) => !cancelled && setState({ page, data: null, error: error.message || errorText }))
    return () => { cancelled = true }
  }, [page, fetchPage, errorText])

  return {
    page,
    setPage,
    state,
    items: state.data?.items || [],
    totalPages: Math.max(1, Math.ceil((state.data?.totalItems || 0) / PAGE_SIZE)),
    loading: state.page !== page,
  }
}

const fetchFacilityPage = (page) => getMyFacilityReviews({ page, pageSize: PAGE_SIZE })
const fetchFairPlayPage = (page) => getMyGivenRatings(page, PAGE_SIZE)

function Pager({ list }) {
  if (list.totalPages <= 1) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
      <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={list.page <= 1 || list.loading} onClick={() => list.setPage((p) => p - 1)}>Trước</button>
      <span style={{ fontSize: '13px', color: '#475569' }}>Trang {list.page}/{list.totalPages}</span>
      <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={list.page >= list.totalPages || list.loading} onClick={() => list.setPage((p) => p + 1)}>Sau</button>
    </div>
  )
}

function Status({ list, emptyText }) {
  return (
    <>
      {list.state.error && <div className="snx-alert snx-alert--error" role="alert">{list.state.error}</div>}
      {list.loading && !list.state.data && <p style={{ textAlign: 'center', color: '#64748B' }}>Đang tải…</p>}
      {list.state.data && list.items.length === 0 && <div style={emptyStyle}>{emptyText}</div>}
    </>
  )
}

export default function MyGivenRatings() {
  const facility = usePagedList(fetchFacilityPage, 'Không tải được đánh giá sân đã viết.')
  const fairPlay = usePagedList(fetchFairPlayPage, 'Không tải được đánh giá đã viết.')

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <h3 style={headingStyle}>Đánh giá sân{facility.state.data ? ` (${facility.state.data.totalItems ?? facility.items.length})` : ''}</h3>
      <Status list={facility} emptyText="Bạn chưa đánh giá sân nào." />
      {facility.items.map((r) => (
        <article key={r.id} style={{ ...cardStyle, opacity: facility.loading ? 0.5 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {r.facilityThumbnailUrl
              ? <img src={r.facilityThumbnailUrl} alt="" style={{ width: 40, height: 40, borderRadius: '10px', objectFit: 'cover' }} />
              : <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: '10px', background: '#E0F2FE', color: '#0284C7', display: 'grid', placeItems: 'center' }}><span className="material-symbols-outlined" style={{ fontSize: '20px' }}>stadium</span></div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ color: '#0F172A' }}>{r.facilityName || 'Cơ sở'}</strong>
              {r.facilityAddress && <div style={{ fontSize: '12.5px', color: '#64748B' }}>{r.facilityAddress}</div>}
              {reviewPlayLine(r) && <div style={{ fontSize: '12.5px', color: '#475569', fontWeight: 600 }}>{reviewPlayLine(r)}</div>}
            </div>
            <Stars score={r.rating} />
          </div>
          {r.comment && <p style={{ margin: '10px 0 0', color: '#1F2937', fontSize: '14px' }}>{r.comment}</p>}
          {r.ownerReply && (
            <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '12px', background: '#F1F5F9', fontSize: '13px', color: '#334155' }}>
              <strong>Chủ sân phản hồi</strong>{r.repliedAt ? ` • ${when(r.repliedAt)}` : ''}
              <div style={{ marginTop: '4px' }}>{r.ownerReply}</div>
            </div>
          )}
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#94A3B8' }}>
            Đã đánh giá lúc {when(r.createdAt)}
            {r.isHidden && <span style={{ marginLeft: 8, color: '#B91C1C', fontWeight: 700 }}>• Đã bị Admin ẩn{r.hiddenReason ? `: ${r.hiddenReason}` : ''}</span>}
          </div>
        </article>
      ))}
      <Pager list={facility} />

      <h3 style={headingStyle}>Fair Play bạn chơi{fairPlay.state.data ? ` (${fairPlay.state.data.totalItems})` : ''}</h3>
      <Status list={fairPlay} emptyText="Bạn chưa đánh giá người chơi nào." />
      {fairPlay.items.map((r) => (
        <article key={r.id} style={{ ...cardStyle, opacity: fairPlay.loading ? 0.5 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {r.revieweeAvatarUrl
              ? <img src={r.revieweeAvatarUrl} alt="" style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover' }} />
              : <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: '50%', background: '#DCFCE7', color: '#15803D', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{(r.revieweeName || '?').charAt(0)}</div>}
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ color: '#0F172A' }}>{r.revieweeName || 'Người chơi'}</strong>
              <div style={{ fontSize: '12.5px', color: '#64748B' }}>
                {[r.sportName, r.facilityName && `${r.facilityName}${r.courtName ? ` – ${r.courtName}` : ''}`, r.startTime && `${clock(r.startTime)} – ${clock(r.endTime)} ${new Date(r.startTime).toLocaleDateString('vi-VN')}`, r.contextType === 'LFG' ? 'Kèo LFG' : r.contextType === 'BOOKING' ? 'Đặt sân' : null].filter(Boolean).join(' • ')}
              </div>
            </div>
            <Stars score={r.score} />
          </div>
          {r.comment && <p style={{ margin: '10px 0 0', color: '#1F2937', fontSize: '14px' }}>{r.comment}</p>}
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#94A3B8' }}>
            Đã chấm lúc {when(r.createdAt)}
            {r.isHidden && <span style={{ marginLeft: 8, color: '#B91C1C', fontWeight: 700 }}>• Đã bị Admin ẩn{r.hiddenReason ? `: ${r.hiddenReason}` : ''}</span>}
          </div>
        </article>
      ))}
      <Pager list={fairPlay} />
    </div>
  )
}
