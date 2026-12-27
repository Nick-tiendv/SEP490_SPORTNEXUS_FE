// Biên bản bốc thăm (GET /tournaments/{id}/draw, ai cũng xem được với giải công khai).
// Trước khi bốc: chỉ có commitment (mã công bố trước). Bốc xong: secret công khai và có result để mọi người tự đối chiếu.
import { useState } from 'react'
import { useApi } from '../../hooks/useApi.js'
import { getDraw } from '../../api/tournamentOpsApi.js'
import { SEEDING_LABEL, canVerify, verifyDraw } from './drawVerify.js'
import { FORMAT_LABEL, normalizeFormat } from '../../CourtOwner/Tournament/tournamentRules.js'

const mono = { fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—')

const CHECKS = [
  ['secretOk', 'Chuỗi bí mật khớp mã công bố trước (SHA-256)'],
  ['hashesOk', 'Mã của từng người khớp biên bản'],
  ['orderOk', 'Thứ tự bốc đúng theo mã (bốc ngẫu nhiên)'],
  ['finalOk', 'Đổi chỗ theo danh sách ra đúng thứ tự cuối'],
]

function VerifyBox({ draw }) {
  const [state, setState] = useState(null) // null | 'running' | { ...kết quả } | { error }
  const run = async () => {
    setState('running')
    try {
      setState(await verifyDraw(draw))
    } catch (error) {
      setState({ error: error?.message || 'Không kiểm tra được.' })
    }
  }
  if (!canVerify()) return <p className="snx-muted" style={{ fontSize: 13 }}>Trình duyệt chỉ tự kiểm tra được khi trang mở bằng HTTPS.</p>
  return (
    <div>
      <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={run} disabled={state === 'running'}>
        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>verified</span>{state === 'running' ? 'Đang kiểm tra…' : 'Tự kiểm tra'}
      </button>
      {state?.error && <div className="snx-alert snx-alert--error" style={{ marginTop: 8 }}>{state.error}</div>}
      {state && typeof state === 'object' && !state.error && (
        <ul style={{ margin: '8px 0 0', paddingLeft: 0, listStyle: 'none', fontSize: 13 }}>
          {CHECKS.map(([key, label]) => (
            <li key={key} style={{ display: 'flex', gap: 6, alignItems: 'center', color: state[key] ? '#15803d' : '#b91c1c' }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{state[key] ? 'check_circle' : 'cancel'}</span>{label}
            </li>
          ))}
          <li style={{ marginTop: 4, fontWeight: 700, color: state.ok ? '#15803d' : '#b91c1c' }}>{state.ok ? 'Kết quả bốc thăm hợp lệ.' : 'Có bước không khớp: kết quả có thể đã bị sửa.'}</li>
        </ul>
      )}
    </div>
  )
}

export default function DrawRecord({ tournamentId }) {
  const draw = useApi(() => getDraw(tournamentId), [tournamentId], { enabled: !!tournamentId })
  const data = draw.data
  if (draw.loading && !data) return <p className="snx-muted">Đang tải biên bản bốc thăm…</p>
  if (draw.error) return <div className="snx-alert snx-alert--error">{draw.error}</div>
  if (!data) return null
  if (!data.drawn) {
    return data.commitment ? (
      <div className="snx-stack" style={{ gap: 8 }}>
        <p style={{ margin: 0 }}>Giải chưa bốc thăm. Mã dưới đây được công bố trước; bốc xong sẽ có chuỗi bí mật để mọi người đối chiếu, nên Ban tổ chức không sửa được kết quả.</p>
        <div><span className="snx-label">Mã công bố (commitment)</span><div style={mono}>{data.commitment}</div></div>
      </div>
    ) : <p className="snx-muted" style={{ margin: 0 }}>Giải không có biên bản bốc thăm.</p>
  }

  const result = data.result
  const seeding = String(result.seeding).toUpperCase()
  const format = normalizeFormat(result.format)
  return (
    <div className="snx-stack" style={{ gap: 14 }}>
      <div className="snx-form-grid">
        <div><div className="snx-muted">Cách xếp</div><strong>{SEEDING_LABEL[seeding] || result.seeding}{result.seededCount ? ` · ${result.seededCount} hạt giống` : ''}</strong></div>
        <div><div className="snx-muted">Thể thức</div><strong>{FORMAT_LABEL[format] || result.format}</strong></div>
        <div><div className="snx-muted">Bốc lúc</div><strong>{dateTime(result.drawnAt)}</strong></div>
      </div>
      <div><span className="snx-label">Mã công bố trước (commitment)</span><div style={mono}>{data.commitment}</div></div>
      <div><span className="snx-label">Chuỗi bí mật (công bố sau khi bốc)</span><div style={mono}>{data.secret}</div></div>
      <VerifyBox draw={data} />

      <div>
        <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Thứ tự bốc được</h3>
        <div className="snx-table-wrap">
          <table className="snx-table">
            <thead><tr><th>#</th><th>Tên</th><th>Elo</th><th>Hạt giống</th><th>Mã</th></tr></thead>
            <tbody>
              {result.order.map((entry) => (
                <tr key={entry.competitorKey}>
                  <td>{entry.position}</td>
                  <td>{entry.name}</td>
                  <td>{entry.elo ?? '—'}</td>
                  <td>{entry.seed ?? '—'}</td>
                  <td style={{ ...mono, maxWidth: 220 }} title={entry.hash}>{String(entry.hash || '').slice(0, 16)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Đổi chỗ tránh cùng câu lạc bộ gặp sớm</h3>
        {result.swaps?.length
          ? <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>{result.swaps.map((swap, index) => <li key={index}>Vị trí {swap.positionA} ({swap.nameA}) ↔ vị trí {swap.positionB} ({swap.nameB})</li>)}</ol>
          : <p className="snx-muted" style={{ margin: 0 }}>Không cần đổi chỗ.</p>}
        {result.unavoidable?.length > 0 && (
          <div className="snx-alert snx-alert--warning" style={{ marginTop: 8, display: 'block' }}>
            Vẫn phải gặp sớm vì không còn cách tránh: {result.unavoidable.join('; ')}
          </div>
        )}
      </div>

      <div>
        <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 6 }}>Thứ tự cuối</h3>
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14 }}>{(result.finalOrder || []).map((name, index) => <li key={`${index}|${name}`}>{name}</li>)}</ol>
      </div>
    </div>
  )
}
