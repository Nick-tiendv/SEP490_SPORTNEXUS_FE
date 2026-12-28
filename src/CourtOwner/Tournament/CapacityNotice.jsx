// Báo đủ / thiếu giờ sân: số trận cần đá × phút mỗi trận so với giờ sân đang giữ (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 2).
// Chỉ là cảnh báo, không chặn tạo giải. Đủ: dòng xanh. Thiếu: hộp vàng với message của BE và các thể thức thay thế
// (alternatives[], ít giờ sân nhất trước). Thể thức BE trả dạng 'GroupKnockout' → normalizeFormat.
import { FORMAT_LABEL, normalizeFormat } from './tournamentRules.js'

const hours = (minutes) => `${(Number(minutes || 0) / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`

// capacity: TournamentCapacityResponse; onPickFormat(format): có thì hiện nút đổi thể thức (màn tạo giải)
export default function CapacityNotice({ capacity, error, loading, note, onPickFormat, style }) {
  if (error) return <div className="snx-alert snx-alert--warning" style={style}>Chưa tính được giờ sân cần dùng: {error}</div>
  if (!capacity) return loading ? <p className="snx-muted" style={{ fontSize: 13, margin: 0, ...style }}>Đang tính giờ sân cần dùng…</p> : null
  const formatName = FORMAT_LABEL[normalizeFormat(capacity.format)] || capacity.format
  if (capacity.enough) {
    return (
      <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: 13, color: '#15803d', fontWeight: 600, ...style }}>
        <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">check_circle</span>
        <span>{formatName}: {capacity.message}{note && <span className="snx-muted" style={{ display: 'block', fontWeight: 400 }}>{note}</span>}</span>
      </div>
    )
  }
  const alternatives = (capacity.alternatives || []).filter((item) => normalizeFormat(item.format))
  return (
    <div className="snx-alert snx-alert--warning" style={{ display: 'block', fontSize: 13, ...style }}>
      <div className="snx-row" style={{ gap: 6, alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">warning</span>
        <div>
          <strong>Thiếu {hours(capacity.missingMinutes)} sân</strong> · {formatName}, {capacity.competitors} đấu thủ / đội
          <div>{capacity.message}</div>
          {note && <div className="snx-muted">{note}</div>}
        </div>
      </div>
      {alternatives.length > 0 && (
        <ul style={{ margin: '6px 0 0', paddingLeft: 24 }}>
          {alternatives.map((item) => {
            const format = normalizeFormat(item.format)
            return (
              <li key={format} style={{ marginTop: 2 }}>
                {FORMAT_LABEL[format]}: {item.matchCount} trận, cần {hours(item.requiredMinutes)}{item.enough ? ' (đủ sân)' : ' (vẫn thiếu)'}
                {onPickFormat && (
                  <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" style={{ marginLeft: 6 }} onClick={() => onPickFormat(format)}>Đổi sang thể thức này</button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
