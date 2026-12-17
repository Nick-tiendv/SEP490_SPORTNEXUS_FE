// Khối "Thể thức thi đấu" của giải (chi tiết giải trả sportFormat: bản chụp luật lúc tạo giải).
// Giải cũ có sportFormat = null thì không hiện gì. Dùng chung cho người chơi, Ban tổ chức / chủ sân và Admin.
const GENERAL = 'theo quy định chung'

function rows(f) {
  const out = []
  const period = String(f.periodLabel || (f.scoringMode === 'SETS' ? 'Ván' : 'Hiệp')).toLowerCase()
  if (f.scoringMode === 'SETS') {
    if (f.setsToWin) out.push(['Số ván', f.setsToWin === 1 ? `1 ${period}` : `Thắng ${f.setsToWin} trong ${f.setsToWin * 2 - 1} ${period}`])
    if (f.pointsToWin) {
      const deciding = f.decidingSetPoints ? `, ${period} quyết định ${f.decidingSetPoints} điểm` : ''
      const cap = f.winByTwo ? ` (cách 2${f.pointCap ? `, tối đa ${f.pointCap}` : ''})` : ''
      out.push([`Điểm mỗi ${period}`, `${f.pointsToWin}${cap}${deciding}`])
    }
  } else {
    if (f.regularPeriods) out.push(['Hiệp chính', `${f.regularPeriods} hiệp${f.periodMinutes ? ` × ${f.periodMinutes} phút` : ''}${f.breakBetweenPeriodsMinutes ? `, nghỉ ${f.breakBetweenPeriodsMinutes} phút` : ''}`])
    out.push(['Bù giờ', f.maxStoppageMinutes ? `Tối đa ${f.maxStoppageMinutes} phút mỗi hiệp` : 'Không'])
    out.push(['Hiệp phụ', f.extraTimePeriods ? `${f.extraTimePeriods} hiệp${f.extraTimeMinutes ? ` × ${f.extraTimeMinutes} phút` : ''} khi hòa ở trận loại trực tiếp` : 'Không'])
    out.push(['Luân lưu', f.penaltyShootout ? 'Có, khi vẫn hòa' : 'Không'])
    out.push(['Điểm xếp hạng vòng bảng', `Thắng ${f.winPoints ?? 0}, hòa ${f.drawPoints ?? 0}${f.allowDrawInGroupStage ? ' (được hòa)' : ''}`])
  }
  if (f.estimatedMatchMinutes) out.push(['Thời lượng trận', `≈ ${f.estimatedMatchMinutes} phút`])
  return out
}

export default function SportFormatInfo({ sportFormat: f, style }) {
  if (!f) return null
  const checkIn = [
    f.minPlayersPresent != null ? `Mỗi đội cần ít nhất ${f.minPlayersPresent} người điểm danh` : `Số người điểm danh tối thiểu ${GENERAL}`,
    f.checkInOpenBeforeMinutes != null ? `Mở điểm danh trước ${f.checkInOpenBeforeMinutes} phút` : `Giờ mở điểm danh ${GENERAL}`,
    f.noShowWaitMinutes != null ? `Vắng quá ${f.noShowWaitMinutes} phút bị xử thua` : `Thời gian chờ trước khi xử thua ${GENERAL}`,
  ]
  return (
    <section style={{ border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 14px', background: '#FFFFFF', display: 'grid', gap: 8, ...style }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Thể thức thi đấu</div>
        <strong style={{ fontSize: 15, color: '#0F172A' }}>{f.name}</strong>
        {f.summary && <div style={{ fontSize: 13, color: '#334155', marginTop: 2 }}>{f.summary}</div>}
      </div>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 12, rowGap: 4, fontSize: 13 }}>
        {rows(f).map(([label, value]) => [
          <dt key={`${label}-k`} style={{ color: '#64748B', fontWeight: 600 }}>{label}</dt>,
          <dd key={`${label}-v`} style={{ margin: 0, color: '#0F172A' }}>{value}</dd>,
        ])}
      </dl>
      <div style={{ fontSize: 13 }}>
        <div style={{ color: '#64748B', fontWeight: 600, marginBottom: 2 }}>Điểm danh</div>
        <ul style={{ margin: 0, paddingLeft: 18, color: '#0F172A' }}>{checkIn.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>
    </section>
  )
}
