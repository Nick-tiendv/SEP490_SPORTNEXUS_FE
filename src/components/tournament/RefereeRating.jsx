// Chấm trọng tài sau trận (GET /matches/{id}/referees, POST /matches/{id}/referee-ratings): người thi đấu trận đó chấm 1–5 sao,
// 1–2 sao phải ghi nhận xét. Gửi lại là sửa phiếu. Hết hạn (rateUntil, mặc định 24 giờ sau trận) thì điểm trung bình
// của trận cộng / trừ vào Fair Play của trọng tài. canRate = false thì ẩn khối (lý do nằm ở message của BE).
import { useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { getMatchReferees, rateReferee } from '../../api/tournamentLiveApi.js'

const LABELS = ['', 'Rất tệ', 'Chưa tốt', 'Tạm được', 'Tốt', 'Rất tốt']
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '')

function RefereeRow({ matchId, referee, onSaved }) {
  const [score, setScore] = useState(referee.myScore || 0)
  const [comment, setComment] = useState(referee.myComment || '')
  const [hover, setHover] = useState(0)
  const [busy, setBusy] = useState(false)
  const rated = referee.myScore != null
  const dirty = score !== (referee.myScore || 0) || comment.trim() !== (referee.myComment || '')
  const needComment = score > 0 && score <= 2

  const submit = async (event) => {
    event.preventDefault()
    if (!score) { toast.error('Chọn số sao.'); return }
    if (needComment && !comment.trim()) { toast.error('Chấm 1 – 2 sao vui lòng ghi lý do.'); return }
    setBusy(true)
    try {
      await rateReferee(matchId, { staffId: referee.staffId, score, comment: comment.trim() })
      toast.success(rated ? 'Đã sửa đánh giá trọng tài.' : 'Đã ghi nhận đánh giá trọng tài.')
      onSaved()
    } catch (error) {
      toast.error(error.message)
      if (error.status === 409) onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="snx-list-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
      <div className="snx-row" style={{ gap: 8 }}>
        {referee.avatarUrl
          ? <img src={referee.avatarUrl} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
          : <span className="material-symbols-outlined" style={{ fontSize: 32, color: '#94A3B8' }} aria-hidden="true">sports</span>}
        <strong style={{ fontSize: 14 }}>{referee.fullName}</strong>
        {rated && <span className="snx-badge snx-badge--green">Đã chấm</span>}
      </div>
      <div className="snx-row" style={{ gap: 2 }} role="radiogroup" aria-label={`Chấm trọng tài ${referee.fullName}`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button key={star} type="button" role="radio" aria-checked={score === star} aria-label={`${star} sao`}
            onClick={() => setScore(star)} onMouseEnter={() => setHover(star)} onMouseLeave={() => setHover(0)}
            style={{ border: 0, padding: 0, background: 'none', cursor: 'pointer', color: (hover || score) >= star ? '#EAB308' : '#CBD5E1' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 28, fontVariationSettings: "'FILL' 1" }}>star</span>
          </button>
        ))}
        <strong style={{ marginLeft: 6, fontSize: 14 }}>{LABELS[hover || score]}</strong>
      </div>
      {score > 0 && (
        <textarea className="snx-input" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)}
          placeholder={needComment ? 'Lý do (bắt buộc khi chấm 1 – 2 sao)' : 'Nhận xét (không bắt buộc)'} aria-label="Nhận xét về trọng tài" />
      )}
      {score > 0 && (
        <div className="snx-row">
          <span className="snx-spacer" />
          <button type="submit" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busy || !dirty || (needComment && !comment.trim())}>
            {busy ? 'Đang gửi…' : rated ? 'Sửa đánh giá' : 'Gửi đánh giá'}
          </button>
        </div>
      )}
    </form>
  )
}

export default function RefereeRating({ matchId }) {
  const data = useApi(() => getMatchReferees(matchId), [matchId], { enabled: !!matchId })
  const info = data.data
  if (!info?.canRate || !info.referees?.length) return null
  return (
    <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
      <div className="snx-row" style={{ marginBottom: 6 }}>
        <h3 className="snx-card-title" style={{ fontSize: 15 }}>Chấm trọng tài</h3>
        <span className="snx-spacer" />
        {info.rateUntil && <span className="snx-muted" style={{ fontSize: 13 }}>Chấm hoặc sửa trước {dateTime(info.rateUntil)}</span>}
      </div>
      <p className="snx-muted" style={{ margin: '0 0 8px', fontSize: 13 }}>Hết hạn chấm, điểm trung bình được tính vào điểm Fair Play của trọng tài.</p>
      <div className="snx-list">
        {info.referees.map((referee) => (
          <RefereeRow key={`${referee.staffId}|${referee.myScore ?? ''}|${referee.myComment ?? ''}`} matchId={matchId} referee={referee} onSaved={data.refresh} />
        ))}
      </div>
    </div>
  )
}
