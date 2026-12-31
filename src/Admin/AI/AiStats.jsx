import { useEffect, useState } from 'react'
import { getAiStats } from '../../api/admin/aiAdminApi.js'
import { formatCount, intentLabel, vnDateKey } from './aiAdminHelpers.js'

// Thống kê theo ngày Việt Nam; mặc định 30 ngày gần nhất, BE giới hạn 366 ngày.
export default function AiStats() {
  const [range, setRange] = useState(() => ({ from: vnDateKey(29), to: vnDateKey(0) }))
  const [state, setState] = useState({ key: null, data: null, error: '' })
  const key = `${range.from}|${range.to}`

  useEffect(() => {
    let cancelled = false
    getAiStats(range)
      .then(data => { if (!cancelled) setState({ key, data, error: '' }) })
      .catch(err => { if (!cancelled) setState({ key, data: null, error: err.message }) })
    return () => { cancelled = true }
  }, [range, key])
  const loading = state.key !== key
  const data = state.data
  const intents = [...(data?.intents || [])].sort((a, b) => b.count - a.count)
  const maxIntent = Math.max(1, ...intents.map(item => item.count))
  const cards = data ? [
    ['Câu hỏi', data.questions],
    ['Người hỏi', data.users],
    ['Dùng câu soạn sẵn', data.fixedAnswers],
    ['Chưa trả lời được', data.unanswered],
    ['Thích', data.likes],
    ['Chê', data.dislikes],
    ['Đang chờ xem lại (mọi thời gian)', data.pendingReview],
  ] : []

  return <section className="ai-stats" aria-label="Thống kê">
    <header className="ai-section-head">
      <div><h2>Thống kê</h2><p>Tính theo ngày Việt Nam, gồm cả ngày đầu và ngày cuối.</p></div>
      <div className="ai-range">
        <label>Từ<input type="date" value={range.from} max={range.to} onChange={event => event.target.value && setRange(current => ({ ...current, from: event.target.value }))} /></label>
        <label>Đến<input type="date" value={range.to} min={range.from} onChange={event => event.target.value && setRange(current => ({ ...current, to: event.target.value }))} /></label>
      </div>
    </header>
    {state.error && <p className="users-form-error" role="alert">{state.error}</p>}
    {loading && !data && <p className="ai-muted">Đang tải…</p>}
    {data && <>
      <dl className="ai-stat-grid" aria-busy={loading}>
        {cards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{formatCount(value)}</dd></div>)}
      </dl>
      <h3 className="ai-subhead">Số câu theo loại</h3>
      {intents.length ? <ul className="ai-intents">
        {intents.map(item => <li key={item.intent}>
          <span>{intentLabel(item.intent)}</span>
          <span className="ai-bar" aria-hidden="true"><i style={{ width: `${(item.count / maxIntent) * 100}%` }} /></span>
          <strong>{formatCount(item.count)}</strong>
        </li>)}
      </ul> : <p className="ai-muted">Chưa có câu hỏi trong khoảng này.</p>}
    </>}
  </section>
}
