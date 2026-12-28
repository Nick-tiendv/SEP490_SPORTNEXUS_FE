import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShieldAlert } from 'lucide-react'
import { getSystemSettings } from '../../api/admin/systemSettingApi.js'
import './fairPlayAlerts.css'

// Ngưỡng treo điểm (FairPlayReviewBombingThreshold) là quy tắc nội bộ: chỉ có trong API Admin, không có trong master-data/rules
const findSetting = (groups, key) => groups.flatMap((group) => group.items || []).find((item) => item.key === key)

// Băng đỏ ở Tổng quan Admin: báo có ticket cảnh báo bạo lực mạng chờ xử lý, dẫn tới trang Đánh giá & Báo cáo.
export function FairPlayAlertBanner({ count, to }) {
  const [threshold, setThreshold] = useState(null)
  useEffect(() => {
    if (!count) return undefined
    let cancelled = false
    getSystemSettings()
      .then((groups) => {
        const value = Number(findSetting(groups, 'FairPlayReviewBombingThreshold')?.value)
        if (!cancelled && Number.isFinite(value)) setThreshold(value)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [count])

  if (!count) return null
  return (
    <div className="admin-alert admin-alert--danger fp-alert-banner" role="alert">
      <ShieldAlert size={18} />
      <p><strong>{count} ticket cảnh báo bạo lực mạng</strong> đang chờ xử lý: người chơi bị rớt {threshold != null ? `hơn ${threshold} điểm` : 'quá ngưỡng điểm'} Fair Play trong 1 trận, điểm đang treo chưa trừ.</p>
      <Link className="fp-alert-action" to={to}><span>Review ngay</span><ArrowRight size={14} /></Link>
    </div>
  )
}
