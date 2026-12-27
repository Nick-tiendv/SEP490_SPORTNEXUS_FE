// Trang công khai /tournaments/:tournamentId/athletes/:userId: thẻ thành tích của 1 vận động viên trong giải
// (GET /tournaments/{id}/athletes/{userId}/card, khách xem được với giải công khai).
// achievement null: chỉ hiện số trận. bestUpset null: ẩn khối. eloPending: Elo chỉ tính sau hạn khiếu nại.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { useAuth } from '../../context/authContext.js'
import { getAthleteCard } from '../../api/tournamentOpsApi.js'
import { drawAthleteCard } from './athleteCardImage.js'

const RESULT = { WIN: ['Thắng', 'green'], LOSS: ['Thua', 'red'], DRAW: ['Hòa', 'gray'] }
const RESULT_TYPE = { WALKOVER: 'xử thắng', RETIRED: 'bỏ cuộc' }
const date = (value) => (value ? new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '')
const signed = (value) => (value > 0 ? `+${value}` : String(value))

export default function AthleteCardPage() {
  const { tournamentId, userId } = useParams()
  const { isAuthenticated } = useAuth()
  const card = useApi(() => getAthleteCard(tournamentId, userId), [tournamentId, userId])
  const [saving, setSaving] = useState(false)
  const c = card.data

  const saveImage = async () => {
    setSaving(true)
    try {
      const blob = await drawAthleteCard(c)
      const name = `the-thanh-tich-${String(c.fullName || 'vdv').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-')}.png`
      const file = new File([blob], name, { type: 'image/png' })
      // Điện thoại: mở bảng chia sẻ của máy; máy tính: tải ảnh về
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${c.fullName} · ${c.tournamentName}` }).catch(() => {})
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch (error) {
      toast.error(error?.message || 'Không lưu được ảnh.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="snx-page" style={{ maxWidth: 820, margin: '0 auto', padding: '24px 16px' }}>
      <div className="snx-page-header">
        <div>
          <span className="snx-page-eyebrow">SportNexus</span>
          <h1 className="snx-page-title">Thẻ thành tích</h1>
          {c && <p className="snx-page-subtitle">{c.tournamentName}</p>}
        </div>
        <div className="snx-row" style={{ gap: 8 }}>
          {c && <button type="button" className="snx-btn snx-btn--primary" onClick={saveImage} disabled={saving}><span className="material-symbols-outlined">download</span>{saving ? 'Đang tạo ảnh…' : 'Lưu ảnh'}</button>}
          <Link className="snx-btn snx-btn--ghost" to={isAuthenticated ? '/tournament' : '/login'}>{isAuthenticated ? 'Về trang giải đấu' : 'Đăng nhập'}</Link>
        </div>
      </div>

      {card.loading && !c && <p className="snx-muted">Đang tải…</p>}
      {card.error && <div className="snx-alert snx-alert--error">{card.error}</div>}
      {c && (
        <div className="snx-stack" style={{ gap: 16 }}>
          <section className="snx-card" style={{ textAlign: 'center' }}>
            {c.avatarUrl
              ? <img src={c.avatarUrl} alt="" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover' }} />
              : <span className="material-symbols-outlined" style={{ fontSize: 96, color: '#94A3B8' }} aria-hidden="true">account_circle</span>}
            <h2 style={{ margin: '8px 0 0', fontSize: 24 }}>{c.fullName}</h2>
            {c.teamName && <div className="snx-muted">{c.teamName}</div>}
            {c.achievement
              ? <div style={{ marginTop: 10, fontSize: 28, fontWeight: 800, color: c.rank === 1 ? '#b45309' : '#1d4ed8' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 30, verticalAlign: 'middle', marginRight: 6 }} aria-hidden="true">emoji_events</span>{c.achievement}
              </div>
              : <div className="snx-muted" style={{ marginTop: 10 }}>{c.played} trận đã đấu</div>}
            <div className="snx-row" style={{ justifyContent: 'center', gap: 32, marginTop: 16 }}>
              {[['Thắng', c.won], ['Hòa', c.drawn], ['Thua', c.lost]].map(([label, value]) => (
                <div key={label}><div style={{ fontSize: 32, fontWeight: 800 }}>{value}</div><div className="snx-muted">{label}</div></div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontWeight: 600 }}>
              {c.eloPending
                ? <span className="snx-muted">Elo đang chờ tính (Elo chỉ tính sau hạn khiếu nại)</span>
                : c.eloBefore != null && c.eloAfter != null && <>Elo {c.eloBefore} → {c.eloAfter} <span style={{ color: c.eloAfter >= c.eloBefore ? '#15803d' : '#b91c1c' }}>({signed(c.eloAfter - c.eloBefore)})</span></>}
            </div>
          </section>

          {c.bestUpset && (
            <section className="snx-card">
              <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Trận thắng ấn tượng nhất</h3>
              <div>{c.bestUpset.roundName}: thắng <strong>{c.bestUpset.opponentName || 'đối thủ'}</strong> {c.bestUpset.myScore}–{c.bestUpset.opponentScore}</div>
              {c.bestUpset.opponentEloGap > 0 && <div className="snx-muted">Đối thủ có Elo cao hơn {c.bestUpset.opponentEloGap} điểm trước trận.</div>}
            </section>
          )}

          <section className="snx-card">
            <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Các trận</h3>
            {!c.matches?.length ? <p className="snx-muted" style={{ margin: 0 }}>Chưa có trận nào kết thúc.</p> : (
              <div className="snx-list">
                {c.matches.map((m) => {
                  const [label, tone] = RESULT[String(m.result).toUpperCase()] || [m.result, 'gray']
                  const type = RESULT_TYPE[String(m.resultType).toUpperCase()]
                  return (
                    <div key={m.matchId} className="snx-list-item" style={{ gap: 10 }}>
                      <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ fontSize: 14 }}>{m.roundName}: {m.opponentName || 'Chờ xác định'}</strong>
                        <div className="snx-muted" style={{ fontSize: 13 }}>{[date(m.finishedAt), type].filter(Boolean).join(' · ')}</div>
                      </div>
                      <strong>{m.myScore}–{m.opponentScore}</strong>
                      {m.eloChange != null && <span style={{ fontSize: 13, color: m.eloChange >= 0 ? '#15803d' : '#b91c1c', minWidth: 40, textAlign: 'right' }}>{signed(m.eloChange)}</span>}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
