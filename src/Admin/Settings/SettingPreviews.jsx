import { TriangleAlert } from 'lucide-react'
import { formatHour, formatNumber } from './settingsModel.js'

// Ba khối xem trước cho các số phụ thuộc nhau; đổi theo ô đang nhập, báo lỗi tại chỗ.

function PreviewFrame({ title, error, children }) {
  return <div className={`ss-preview${error ? ' has-error' : ''}`}>
    <h3>{title}</h3>
    {children}
    {error && <p className="ss-preview-error" role="alert"><TriangleAlert size={14} />{error}</p>}
  </div>
}

function RefundPreview({ data }) {
  return <PreviewFrame title="Xem trước: tiền hoàn khi khách hủy sân" error={data.error}>
    <ol className="ss-refund-tiers">
      {data.tiers.map((tier) => <li key={tier.label} style={{ '--ss-tier': `${Math.max(0, Math.min(100, tier.percent))}%` }}>
        <span>{tier.label}</span>
        <strong>{formatNumber(tier.percent)}%</strong>
        {tier.note && <small>{tier.note}</small>}
      </li>)}
    </ol>
  </PreviewFrame>
}

function SessionPreview({ data }) {
  const span = Math.max(1, data.end - data.start)
  return <PreviewFrame title="Xem trước: khung giờ buổi thi đấu" error={data.error}>
    <div className="ss-sessions" aria-hidden={Boolean(data.error)}>
      {data.sessions.map((session) => {
        const width = Math.max(0, session.to - session.from)
        return <div key={session.label} className={width > 0 ? '' : 'invalid'} style={{ flexGrow: width > 0 ? width / span : 0.0001 }}>
          <strong>{session.label}</strong>
          <span>{formatHour(session.from)}–{formatHour(session.to)}</span>
        </div>
      })}
    </div>
  </PreviewFrame>
}

function StarPreview({ data }) {
  return <PreviewFrame title="Xem trước: điểm Fair Play theo số sao" error={data.error}>
    <ul className="ss-stars">
      {data.stars.map((row) => <li key={row.stars}>
        <span>{'★'.repeat(row.stars)}<span className="ss-stars-empty">{'★'.repeat(5 - row.stars)}</span></span>
        <strong className={row.delta > 0 ? 'up' : row.delta < 0 ? 'down' : ''}>{row.delta > 0 ? '+' : ''}{formatNumber(row.delta)}</strong>
      </li>)}
    </ul>
  </PreviewFrame>
}

const VIEWS = { refund: RefundPreview, sessions: SessionPreview, stars: StarPreview }

export default function SettingPreview({ id, data }) {
  const View = VIEWS[id]
  return View ? <View data={data} /> : null
}
