import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '../../components/common/confirm.js'
import {
  checkFacilityReviewEligibility,
  createFacilityReview,
  deleteFacilityReview,
  getFacilityReviewById,
  updateFacilityReview,
} from '../../api/player/reviewApi.js'
import { canEditReview, reviewPlayLine, REVIEW_DELETE_CONFIRM, REVIEW_EDIT_ONCE_NOTE } from '../../utils/facilityReview.js'
import { hasTextLetters } from './fairPlayReasons.js'

const COMMENT_MAX = 1000
const RATING_LABELS = { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Tốt', 5: 'Tuyệt vời' }

// Nút đánh giá sân cho 1 lượt chơi. target: đúng 1 trong { bookingId } | { lfgCardId } | { tournamentId }.
// GET /facility-reviews/eligibility: canReview → "Đánh giá sân"; có existingReviewId → "Xem/Sửa đánh giá";
// còn lại hiện reason của BE (ví dụ "Bạn chỉ được đánh giá sau khi đã check-out").
export default function FacilityReviewAction({ target, subject, onChanged }) {
  const targetKey = JSON.stringify(target || {})
  const [state, setState] = useState({ key: '', isEligible: false, message: '', existingReviewId: null })
  const [reload, setReload] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    checkFacilityReviewEligibility(JSON.parse(targetKey)).then((result) => {
      if (!cancelled) setState({ key: `${targetKey}|${reload}`, ...result })
    })
    return () => { cancelled = true }
  }, [targetKey, reload])

  if (state.key !== `${targetKey}|${reload}`) return null
  const refresh = () => { setReload((value) => value + 1); onChanged?.() }

  return (
    <>
      {state.existingReviewId ? (
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={() => setOpen(true)}>
          <span className="material-symbols-outlined">rate_review</span>Xem/Sửa đánh giá
        </button>
      ) : state.isEligible ? (
        <button type="button" className="snx-btn snx-btn--amber snx-btn--sm" onClick={() => setOpen(true)}>
          <span className="material-symbols-outlined">star</span>Đánh giá sân
        </button>
      ) : state.message ? (
        <span className="snx-muted">{state.message}</span>
      ) : null}
      {open && (
        <FacilityReviewModal
          target={JSON.parse(targetKey)}
          reviewId={state.existingReviewId}
          subject={subject}
          onClose={() => setOpen(false)}
          onChanged={refresh}
        />
      )}
    </>
  )
}

function Stars({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="snx-row" style={{ gap: 4, alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={`${star} sao`}
          disabled={!onChange}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => onChange && setHover(star)}
          onMouseLeave={() => setHover(0)}
          style={{ border: 0, padding: 0, background: 'none', cursor: onChange ? 'pointer' : 'default', color: (hover || value) >= star ? '#EAB308' : '#CBD5E1' }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 30, fontVariationSettings: "'FILL' 1" }}>star</span>
        </button>
      ))}
      <strong style={{ marginLeft: 6, fontSize: 14 }}>{RATING_LABELS[hover || value] || ''}</strong>
    </div>
  )
}

// Hộp thoại: tạo mới (chưa có reviewId) hoặc xem → sửa (1 lần, trong 48 giờ) / xóa.
function FacilityReviewModal({ target, reviewId, subject, onClose, onChanged }) {
  const [review, setReview] = useState(reviewId ? null : {})
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(!reviewId)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!reviewId) return undefined
    let cancelled = false
    getFacilityReviewById(reviewId)
      .then((data) => { if (!cancelled) setReview(data || {}) })
      .catch((error) => { if (!cancelled) setLoadError(error?.message || 'Không tải được đánh giá.') })
    return () => { cancelled = true }
  }, [reviewId])

  const startEdit = () => {
    setRating(Number(review?.rating) || 5)
    setComment(review?.comment || '')
    setEditing(true)
  }

  // Chấm 1 - 2 sao cần nhận xét (tối thiểu 10 ký tự) để chủ sân biết cần cải thiện gì.
  const needsComment = rating <= 2
  const commentMissing = needsComment && (comment.trim().length < 10 || !hasTextLetters(comment))

  const submit = async (event) => {
    event.preventDefault()
    if (commentMissing) return toast.error(`Chấm ${rating} sao cần viết nhận xét (tối thiểu 10 ký tự).`)
    if (reviewId && !(await confirmDialog(`${REVIEW_EDIT_ONCE_NOTE} Lưu thay đổi?`, { title: 'Sửa đánh giá', confirmLabel: 'Lưu', danger: false }))) return
    setBusy(true)
    try {
      if (reviewId) await updateFacilityReview(reviewId, { rating, comment })
      else await createFacilityReview({ ...target, rating, comment })
      toast.success(reviewId ? 'Đã sửa đánh giá.' : 'Đã gửi đánh giá sân. Cảm ơn bạn!')
      onChanged()
      onClose()
    } catch (error) {
      toast.error(error?.message || 'Không gửi được đánh giá.')
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!(await confirmDialog(REVIEW_DELETE_CONFIRM, { title: 'Xóa đánh giá', confirmLabel: 'Xóa đánh giá' }))) return
    setBusy(true)
    try {
      await deleteFacilityReview(reviewId)
      toast.success('Đã xóa đánh giá.')
      onChanged()
      onClose()
    } catch (error) {
      toast.error(error?.message || 'Không xóa được đánh giá.')
      setBusy(false)
    }
  }

  const playLine = review ? reviewPlayLine(review) : ''
  const editable = review && canEditReview(review)

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="facility-review-title" onSubmit={submit}>
        <div className="snx-modal-head">
          <div>
            <h2 id="facility-review-title" className="snx-card-title">{!reviewId ? 'Đánh giá sân' : editing ? 'Sửa đánh giá' : 'Đánh giá của bạn'}</h2>
            {(review?.facilityName || subject) && <p className="snx-card-subtitle">{[review?.facilityName || subject, playLine].filter(Boolean).join(' · ')}</p>}
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose} disabled={busy}><span className="material-symbols-outlined">close</span></button>
        </div>

        {loadError ? (
          <p className="snx-muted" role="alert">{loadError}</p>
        ) : !review ? (
          <p className="snx-muted">Đang tải đánh giá…</p>
        ) : editing ? (
          <div className="snx-stack">
            {reviewId && <div className="snx-alert snx-alert--warning">{REVIEW_EDIT_ONCE_NOTE}</div>}
            <Stars value={rating} onChange={setRating} />
            <label className="snx-field">
              Nhận xét{needsComment ? ' (bắt buộc khi chấm 1 - 2 sao)' : ' (không bắt buộc)'}
              <textarea className="snx-textarea" rows={4} maxLength={COMMENT_MAX} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Mặt sân, ánh sáng, vệ sinh, thái độ phục vụ…" />
            </label>
            <span className="snx-muted">{comment.length}/{COMMENT_MAX} ký tự</span>
          </div>
        ) : (
          <div className="snx-stack">
            {review.isHidden && <div className="snx-alert snx-alert--warning">Đánh giá đã bị Quản trị viên ẩn{review.hiddenReason ? `: ${review.hiddenReason}` : '.'}</div>}
            <Stars value={Number(review.rating) || 0} />
            {review.comment ? <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{review.comment}</p> : <p className="snx-muted">Không có nhận xét.</p>}
            {review.ownerReply && <div className="snx-alert snx-alert--info"><strong>Chủ sân phản hồi:</strong> {review.ownerReply}</div>}
            <span className="snx-muted">{editable ? `Còn sửa được 1 lần, tới ${new Date(review.editableUntil).toLocaleString('vi-VN')}.` : 'Đánh giá đã sửa hoặc đã quá 48 giờ nên không sửa được nữa.'}</span>
          </div>
        )}

        <div className="snx-modal-foot">
          {editing ? (
            <>
              <button type="button" className="snx-btn snx-btn--secondary" onClick={reviewId ? () => setEditing(false) : onClose} disabled={busy}>Hủy</button>
              <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || commentMissing}>{busy ? 'Đang gửi…' : reviewId ? 'Lưu thay đổi' : 'Gửi đánh giá'}</button>
            </>
          ) : review && !loadError ? (
            <>
              <button type="button" className="snx-btn snx-btn--danger" onClick={remove} disabled={busy}>Xóa</button>
              {editable && <button type="button" className="snx-btn snx-btn--primary" onClick={startEdit} disabled={busy}>Sửa</button>}
            </>
          ) : null}
        </div>
      </form>
    </div>
  )
}
