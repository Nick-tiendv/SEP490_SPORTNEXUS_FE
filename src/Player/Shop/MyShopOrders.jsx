import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useApi } from '../../hooks/useApi.js'
import { confirmDialog } from '../../components/common/confirm.js'
import { PageHeader } from '../../components/layout/AppShell.jsx'
import { SHOP_ORDER_STATUS, cancelMyShopOrder, getMyShopOrders } from '../../api/shopApi.js'
import { getBookingById, getUpcomingBookings } from '../../api/player/bookingApi.js'
import FacilityShop from './FacilityShop.jsx'

// Đơn mua tại sân của tôi: GET /api/v1/shop/orders/me. Hủy được khi đơn còn PENDING.
const money = (value) => `${new Intl.NumberFormat('vi-VN').format(Number(value) || 0)} Điểm`
const dateTime = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '—')

// Cơ sở có trận sắp tới của tôi (để đặt trước sản phẩm trước khi ra sân).
// GET /bookings/upcoming không có facilityId → lấy chi tiết 1 đơn cho mỗi cơ sở (GET /bookings/{id}).
async function getUpcomingFacilities() {
  const upcoming = await getUpcomingBookings()
  const byName = new Map()
  for (const b of upcoming) {
    if (String(b.bookingStatus || '').toUpperCase() === 'CANCELLED') continue
    const name = b.facilityName || ''
    if (b.bookingId && !byName.has(name)) byName.set(name, b.bookingId)
  }
  const details = await Promise.all([...byName.values()].map((id) => getBookingById(id).catch(() => null)))
  const seen = new Set()
  return details
    .filter((d) => d?.facilityId && !seen.has(d.facilityId) && seen.add(d.facilityId))
    .map((d) => ({ facilityId: d.facilityId, facilityName: d.facilityName }))
}

export default function MyShopOrders() {
  const orders = useApi(getMyShopOrders, [], { initialData: [] })
  const facilities = useApi(getUpcomingFacilities, [], { initialData: [] })
  // Tự tải lại đơn mỗi 30 giây khi đang mở trang (đơn mới / đơn đổi trạng thái hiện ra không cần bấm Làm mới)
  const refreshOrders = orders.refresh
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refreshOrders() }, 30000)
    return () => clearInterval(timer)
  }, [refreshOrders])
  const [busyId, setBusyId] = useState(null)
  const cancel = async (order) => {
    if (busyId || !(await confirmDialog(`Hủy đơn ${order.quantity} × ${order.productName}?`))) return
    setBusyId(order.id)
    try {
      await cancelMyShopOrder(order.id)
      toast.success('Đã hủy đơn.')
    } catch (error) {
      toast.error(error?.message || 'Không hủy được đơn.')
    } finally {
      // Lỗi 409 / 400 (chủ sân vừa đổi trạng thái): tải lại để thấy trạng thái mới
      setBusyId(null)
      orders.refresh()
    }
  }
  return (
    <div className="snx-page snx-page--narrow">
      <PageHeader eyebrow="Của tôi" eyebrowIcon="storefront" title="Đơn mua tại sân" subtitle="Sản phẩm đặt trước ở shop của cơ sở. Nhận hàng và trả tiền tại quầy, không trừ ví." />
      {orders.loading && <p className="snx-muted">Đang tải…</p>}
      {orders.error && <div className="snx-alert snx-alert--error">{orders.error}</div>}
      {/* Chưa có đơn và cũng không có shop của sân sắp chơi để hiện bên dưới → gợi ý tìm sân */}
      {!orders.loading && !orders.error && !orders.data?.length && !facilities.loading && !facilities.data?.length && (
        <div className="snx-empty"><span className="material-symbols-outlined">shopping_bag</span>Bạn chưa đặt sản phẩm nào. Xem shop ở trang chi tiết sân.<div className="snx-row" style={{ justifyContent: 'center', marginTop: 12 }}><Link className="snx-btn snx-btn--primary" to="/court-finder">Tìm sân</Link></div></div>
      )}
      {orders.data?.length > 0 && (
        <div className="snx-card">
          <div className="snx-list">
            {orders.data.map((o) => {
              const key = String(o.status).toUpperCase()
              const [label, tone] = SHOP_ORDER_STATUS[key] || [o.status, 'gray']
              return (
                <div key={o.id} className="snx-list-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ fontSize: 14 }}>{o.quantity} × {o.productName}</strong>
                    <div className="snx-muted">{o.facilityName} · {dateTime(o.createdAt)}{o.note ? ` · ${o.note}` : ''}</div>
                    {/* Đơn chưa nhận quá 24 giờ kể từ lúc đặt sẽ tự hủy */}
                    {(key === 'PENDING' || key === 'READY') && o.createdAt && <div className="snx-muted">Hạn nhận: {dateTime(new Date(new Date(o.createdAt).getTime() + 24 * 3600 * 1000))}</div>}
                  </div>
                  <strong style={{ fontSize: 14 }}>{money(o.totalAmount)}</strong>
                  <span className={`snx-badge snx-badge--${tone}`}>{label}</span>
                  {key === 'PENDING' && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={busyId === o.id} onClick={() => cancel(o)}>{busyId === o.id ? 'Đang hủy…' : 'Hủy'}</button>}
                </div>
              )
            })}
          </div>
        </div>
      )}
      {/* Shop của các cơ sở tôi có trận sắp tới (FacilityShop tự ẩn khi cơ sở chưa có sản phẩm) */}
      {facilities.data?.map((f) => (
        <FacilityShop key={f.facilityId} facilityId={f.facilityId} facilityName={f.facilityName} onOrdered={orders.refresh} showOrdersLink={false} />
      ))}
    </div>
  )
}
