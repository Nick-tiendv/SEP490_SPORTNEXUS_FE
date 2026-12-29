import { useEffect, useState } from 'react'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import { previewEloSettings } from '../../api/admin/systemSettingApi.js'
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

// Xem trước ảnh hưởng của nhóm Elo: BE tính (POST elo-preview), không lưu gì.
// values: các key nhóm ELO đang sửa (hợp lệ); ngừng gõ 0,5 giây thì gọi lại. Lỗi 400 thì hiện câu của BE, giữ số xem trước cũ.
export function EloPreview({ values }) {
  const signature = JSON.stringify(values)
  const [reload, setReload] = useState(0)
  const [state, setState] = useState({ data: null, error: '', loading: true })
  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      setState((current) => ({ ...current, loading: true }))
      previewEloSettings(JSON.parse(signature))
        .then((data) => !cancelled && setState({ data, error: '', loading: false }))
        .catch((err) => !cancelled && setState((current) => ({ data: current.data, error: err.message, loading: false })))
    }, 500)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [signature, reload])
  const data = state.data
  const delta = (before, after) => (after === before ? '' : ` (${after > before ? '+' : ''}${formatNumber(after - before)})`)
  return <div className={`ss-preview${state.error ? ' has-error' : ''}`} aria-busy={state.loading}>
    <div className="ss-preview-head">
      <h3>Xem trước: ảnh hưởng của cấu hình Elo</h3>
      <button type="button" className="ss-button" onClick={() => setReload((v) => v + 1)} disabled={state.loading}><RefreshCw size={13} className={state.loading ? 'ss-spinner' : ''} />Cập nhật xem trước</button>
    </div>
    {state.error && <p className="ss-preview-error" role="alert"><TriangleAlert size={14} />{state.error}</p>}
    {!data && state.loading && <p className="ss-rule-meta">Đang tính…</p>}
    {data && <>
      <p className="ss-rule-meta">
        {data.playersChanged || data.teamsChanged
          ? `${formatNumber(data.playersChanged)} Elo người chơi và ${formatNumber(data.teamsChanged)} Elo đội sẽ đổi hạng.`
          : 'Không Elo nào đổi hạng.'} Mỗi môn của một người chơi là 1 Elo riêng.
      </p>
      <table className="ss-confirm-table ss-elo-table">
        <thead><tr><th scope="col">Hạng</th><th scope="col">Từ</th><th scope="col">Elo người chơi</th><th scope="col">Elo đội</th></tr></thead>
        <tbody>{(data.ranks || []).map((rank) => <tr key={rank.rank}>
          <td>{rank.rank}</td>
          <td>{formatNumber(rank.from)} Elo</td>
          <td>{formatNumber(rank.playersBefore)} → <strong>{formatNumber(rank.playersAfter)}</strong>{delta(rank.playersBefore, rank.playersAfter)}</td>
          <td>{formatNumber(rank.teamsBefore)} → <strong>{formatNumber(rank.teamsAfter)}</strong>{delta(rank.teamsBefore, rank.teamsAfter)}</td>
        </tr>)}</tbody>
      </table>
      {(data.samples || []).length > 0 && <>
        <p className="ss-rule-meta">Elo cộng / trừ sau 1 trận loại trực tiếp, khi cả hai bên đã hết giai đoạn tạm tính:</p>
        <table className="ss-confirm-table ss-elo-table">
          <thead><tr><th scope="col">Chênh lệch</th><th scope="col">Bên mạnh thắng</th><th scope="col">Bên mạnh thắng thì</th><th scope="col">Bên yếu thắng thì</th></tr></thead>
          <tbody>{data.samples.map((row) => <tr key={row.gap}>
            <td>{formatNumber(row.gap)} Elo</td>
            <td>{formatNumber(row.favoriteWinPercent)}%</td>
            <td>±{formatNumber(row.favoriteWinDelta)}</td>
            <td>±{formatNumber(row.underdogWinDelta)}</td>
          </tr>)}</tbody>
        </table>
      </>}
    </>}
  </div>
}
