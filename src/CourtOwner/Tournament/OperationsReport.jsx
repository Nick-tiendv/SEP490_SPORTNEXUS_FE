// Báo cáo vận hành của giải: GET /tournaments/{id}/report (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 10.2).
// BTC / Admin nhận cả giải kèm giải cùng môn liền trước (previous) để so sánh, sự cố và trọng tài.
// Chủ sân (ownerView) chỉ nhận phần ở cơ sở của mình: previous = null, incidents / referees rỗng → ẩn 3 khối này.
import { getOperationsReport } from '../../api/tournamentOpsApi.js'
import RankBarChart from '../../components/charts/RankBarChart.jsx'
import { useApi } from '../../hooks/useApi.js'
import { formatDate, formatVND } from '../shared.js'

const INCIDENT_LABEL = {
  LATE_CHECKIN: 'Chưa điểm danh',
  COURT_LOST: 'Mất sân',
  OVERRUN: 'Quá giờ',
  SCORE_DISPUTE: 'Tỉ số không khớp',
  COMPLAINT: 'Khiếu nại',
}

const number = (value) => Number(value || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const minutesText = (value) => {
  const total = Math.round(Number(value) || 0)
  if (total < 60) return `${total} phút`
  const rest = total % 60
  return rest ? `${Math.floor(total / 60)} giờ ${rest} phút` : `${Math.floor(total / 60)} giờ`
}
// Trễ âm = bắt đầu sớm hơn lịch ban đầu
const delayText = (value) => (value < 0 ? `Sớm ${number(-value)} phút` : `${number(value)} phút`)

// better: chiều nào là tốt hơn để tô màu mức tăng giảm; null = chỉ nêu số, không khen chê
const METRICS = [
  { key: 'competitors', label: 'Đấu thủ', better: 'up', show: number },
  { key: 'playedMatches', label: 'Trận đã đấu', better: 'up', show: (value, s) => `${number(value)} / ${number(s.totalMatches)}` },
  { key: 'walkovers', label: 'Trận xử thắng', better: 'down', show: number },
  { key: 'averageMatchMinutes', label: 'Thời lượng TB mỗi trận', better: null, show: (value) => `${number(value)} phút` },
  { key: 'averageDelayMinutes', label: 'Trễ trung bình so với lịch', better: 'down', show: delayText },
  { key: 'courtUsePercent', label: 'Tỉ lệ dùng sân', better: 'up', show: (value) => `${number(value)}%` },
  { key: 'rentPaid', label: 'Tiền thuê sân', better: null, show: formatVND },
  { key: 'complaints', label: 'Khiếu nại', better: 'down', show: number },
]

function Delta({ metric, current, previous }) {
  if (current == null || previous == null) return null
  const diff = Math.round((Number(current) - Number(previous)) * 10) / 10
  if (diff === 0) return <div className="snx-stat-sub" style={{ color: 'var(--snx-text-muted)' }}>Bằng giải trước</div>
  const good = metric.better && (diff > 0) === (metric.better === 'up')
  const color = !metric.better ? 'var(--snx-text-muted)' : good ? '#15803d' : '#b91c1c'
  const amount = metric.key === 'rentPaid' ? formatVND(Math.abs(diff)) : metric.key === 'courtUsePercent' ? `${number(Math.abs(diff))} điểm %` : number(Math.abs(diff))
  return (
    <div className="snx-stat-sub" style={{ color }}>
      <span className="material-symbols-outlined" style={{ fontSize: 15, verticalAlign: -3 }}>{diff > 0 ? 'arrow_upward' : 'arrow_downward'}</span>
      {amount} so với giải trước
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section style={{ marginTop: 22 }}>
      <h3 className="snx-card-title" style={{ fontSize: 15, marginBottom: 8 }}>{title}</h3>
      {children}
    </section>
  )
}

export default function OperationsReport({ tournamentId, ownerView = false }) {
  const report = useApi(() => getOperationsReport(tournamentId), [tournamentId])
  const data = report.data
  if (report.error) return <div className="snx-alert snx-alert--error">{report.error}</div>
  if (!data) return <p className="snx-muted">Đang tải báo cáo…</p>

  const { summary, previous } = data
  const facilities = data.facilities || []
  const courts = data.courts || []
  const multiFacility = new Set(courts.map((court) => court.facilityId)).size > 1
  const courtItems = courts.map((court) => ({
    name: multiFacility ? `${court.facilityName} – ${court.courtName}` : court.courtName,
    value: court.usePercent,
    hint: `${minutesText(court.usedMinutes)} / ${minutesText(court.heldMinutes)} · ${court.matches} trận`,
  }))

  return (
    <div>
      <div className="snx-row" style={{ marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
        <h3 className="snx-card-title" style={{ fontSize: 15 }}>Báo cáo vận hành</h3>
        <span className="snx-spacer" />
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" onClick={report.refresh} disabled={report.loading}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>{report.loading ? 'Đang tải…' : 'Tải lại'}
        </button>
      </div>
      {ownerView && <p className="snx-muted" style={{ margin: '0 0 12px', fontSize: 13 }}>Số liệu chỉ tính các trận, ca sân và tiền thuê ở cơ sở của bạn. Riêng số đấu thủ là của cả giải.</p>}
      {previous && <p className="snx-muted" style={{ margin: '0 0 12px', fontSize: 13 }}>So với giải cùng môn liền trước: <strong>{previous.tournamentName}</strong>{previous.startDate ? ` (${formatDate(previous.startDate)})` : ''}.</p>}

      <div className="snx-stats">
        {METRICS.map((metric) => {
          const value = summary[metric.key]
          return (
            <div key={metric.key} className="snx-stat">
              <div className="snx-stat-label">{metric.label}</div>
              {/* null (vd không trận nào bấm Bắt đầu) là chưa có dữ liệu, không phải 0 */}
              <div className="snx-stat-value" style={value == null ? { fontSize: 15 } : undefined}>{value == null ? 'Chưa có dữ liệu' : metric.show(value, summary)}</div>
              {metric.key === 'averageDelayMinutes' && summary.maxDelayMinutes != null && <div className="snx-stat-sub">Trễ nhiều nhất {number(summary.maxDelayMinutes)} phút</div>}
              {previous && <Delta metric={metric} current={value} previous={previous[metric.key]} />}
            </div>
          )
        })}
      </div>

      <Section title="Tỉ lệ dùng sân">
        {courtItems.length
          ? <RankBarChart items={courtItems} unit="%" valueLabel="Dùng sân" max={100} suffix="%" />
          : <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Giải chưa giữ ca sân nào.</p>}
        <p className="snx-muted" style={{ margin: '6px 0 0', fontSize: 12.5 }}>Tỉ lệ = phút sân có trận đấu / phút sân đã giữ cho giải.</p>
      </Section>

      {facilities.length > 0 && (
        <Section title="Theo cơ sở">
          <div className="snx-table-wrap">
            <table className="snx-table">
              <thead>
                <tr><th>Cơ sở</th><th>Giờ đã giữ</th><th>Giờ có trận</th><th>Số trận</th><th>Dùng sân</th><th>Tiền thuê</th>{ownerView && <th>Đã về ví</th>}</tr>
              </thead>
              <tbody>
                {facilities.map((facility) => (
                  <tr key={facility.facilityId}>
                    <td>{facility.facilityName}</td>
                    <td>{minutesText(facility.heldMinutes)}</td>
                    <td>{minutesText(facility.usedMinutes)}</td>
                    <td>{number(facility.matches)}</td>
                    <td>{number(facility.usePercent)}%</td>
                    <td>{formatVND(facility.rentPaid)}</td>
                    {ownerView && <td>{formatVND(facility.rentReceived)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {ownerView && <p className="snx-muted" style={{ margin: '6px 0 0', fontSize: 12.5 }}>"Đã về ví" là tiền thuê đã chuyển vào ví của bạn, sau khi trừ phí nền tảng.</p>}
        </Section>
      )}

      {!ownerView && (
        <Section title="Sự cố">
          {data.incidents?.length ? (
            <div className="snx-table-wrap">
              <table className="snx-table">
                <thead><tr><th>Loại</th><th>Số lần</th><th>Còn mở</th><th>Thời gian xử lý TB</th></tr></thead>
                <tbody>
                  {data.incidents.map((item) => (
                    <tr key={item.type}>
                      <td>{INCIDENT_LABEL[item.type] || item.type}</td>
                      <td>{number(item.count)}</td>
                      <td>{item.open > 0 ? <span className="snx-badge snx-badge--amber">{item.open}</span> : 0}</td>
                      <td>{item.averageMinutesToResolve == null ? 'Chưa xử lý xong' : minutesText(item.averageMinutesToResolve)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Giải không có sự cố nào.</p>}
        </Section>
      )}

      {!ownerView && (
        <Section title="Trọng tài">
          {data.referees?.length ? (
            <div className="snx-table-wrap">
              <table className="snx-table">
                <thead><tr><th>Trọng tài</th><th>Trận đã bắt</th><th>Phiếu chấm</th><th>Điểm trung bình</th></tr></thead>
                <tbody>
                  {data.referees.map((referee) => (
                    <tr key={referee.staffId}>
                      <td>{referee.fullName}</td>
                      <td>{number(referee.matches)}</td>
                      <td>{number(referee.ratings)}</td>
                      <td>{referee.averageScore == null ? 'Chưa có phiếu' : `${number(referee.averageScore)} / 5`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Giải không có trọng tài.</p>}
        </Section>
      )}
    </div>
  )
}
