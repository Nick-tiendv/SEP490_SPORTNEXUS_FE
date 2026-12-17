// Giờ ra thực tế và phụ phí chơi lố của đơn đặt sân (BookingResponse: actualEndAt, overtimeMinutes, overtimeFee, overtimeSource).
// Phụ phí thu tại quầy, không trừ ví.
const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh'
const OVERTIME_SOURCE_LABEL = { QR: '(quét QR)', OWNER: '(chủ sân ghi nhận)' }

const clockVN = (value) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: VN_TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(value))

// "Giờ ra thực tế 21:27 · lố 27 phút · phụ phí 50.000đ (quét QR)"; null khi chưa ghi nhận giờ ra
export function overtimeLine(b) {
  if (!b?.actualEndAt) return null
  const parts = [`Giờ ra thực tế ${clockVN(b.actualEndAt)}`]
  if (Number(b.overtimeMinutes) > 0) parts.push(`lố ${b.overtimeMinutes} phút`)
  if (b.overtimeFee != null) parts.push(`phụ phí ${new Intl.NumberFormat('vi-VN').format(Number(b.overtimeFee) || 0)}đ`)
  const source = OVERTIME_SOURCE_LABEL[String(b.overtimeSource || '').toUpperCase()]
  return `${parts.join(' · ')}${source ? ` ${source}` : ''}`
}

// Giá trị cho <input type="datetime-local"> theo giờ Việt Nam: "2026-12-15T21:25"
export function toVnLocalInput(value) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date(value)).map(({ type, value: v }) => [type, v]))
  return `${p.year}-${p.month}-${p.day}T${p.hour === '24' ? '00' : p.hour}:${p.minute}`
}

// Ngược lại: "2026-12-15T21:25" (giờ Việt Nam) → "2026-12-15T21:25:00+07:00"
export const fromVnLocalInput = (local) => `${local}:00+07:00`
