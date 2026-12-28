// Khối "mức hoàn Điểm" trong hộp xác nhận hủy đơn đặt sân.
// Số liệu lấy thẳng từ GET /bookings/{id}/cancel-preview, FE không tự tính bậc hoàn.

const formatPoints = (n) => `${new Intl.NumberFormat('vi-VN').format(Number(n) || 0)} Điểm`

const TONES = {
  full: { background: '#F0FDF4', border: '1px solid #86EFAC', color: '#166534', icon: 'check_circle' },
  partial: { background: '#FFFBEB', border: '1px solid #FCD34D', color: '#92400E', icon: 'info' },
  none: { background: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', icon: 'warning' },
  muted: { background: '#F8FAFC', border: '1px solid #E2E8F0', color: '#475569', icon: 'hourglass_top' },
}

/**
 * @param {{ preview: { status: 'loading'|'error'|'ready', data?: object, error?: string } }} props
 */
export default function CancelRefundPreview({ preview }) {
  let tone = TONES.muted
  let title = 'Đang tính mức hoàn Điểm...'
  let body = null

  if (preview?.status === 'error') {
    tone = TONES.partial
    title = 'Chưa xem trước được mức hoàn Điểm'
    body = `${preview.error || 'Lỗi khi tải mức hoàn.'} Hệ thống vẫn hoàn theo quy định khi bạn xác nhận hủy.`
  } else if (preview?.status === 'ready') {
    const d = preview.data || {}
    const percent = Number(d.refundPercent) || 0
    if (!d.canCancel) {
      tone = TONES.none
      title = 'Không thể hủy đơn này'
      body = d.message || 'Đơn đặt sân này hiện không hủy được.'
    } else {
      tone = percent >= 100 ? TONES.full : percent > 0 ? TONES.partial : TONES.none
      title = percent > 0 ? `Được hoàn ${percent}% Điểm` : 'Không được hoàn Điểm'
      body = (
        <>
          {percent > 0 ? (
            <>Bạn được hoàn <strong>{percent}% ({formatPoints(d.refundAmount)})</strong> vào Ví Escrow.</>
          ) : (
            <>Hủy lúc này sẽ <strong>không được hoàn Điểm</strong>.</>
          )}
          {Number(d.retainedAmount) > 0 && <> {formatPoints(d.retainedAmount)} không được hoàn.</>}
          {d.recurringGroupId && <> Gói định kỳ được hủy cả gói.</>}
          {d.voucherWillBeReturned && <> Voucher của đơn sẽ được trả lại ví.</>}
        </>
      )
    }
  }

  return (
    <div
      style={{
        padding: '14px 16px',
        borderRadius: '12px',
        fontSize: '13px',
        lineHeight: 1.5,
        background: tone.background,
        border: tone.border,
        color: tone.color,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, marginBottom: body ? '4px' : 0 }}>
        <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>{tone.icon}</span>
        <span>{title}</span>
      </div>
      {body && <div>{body}</div>}
    </div>
  )
}
