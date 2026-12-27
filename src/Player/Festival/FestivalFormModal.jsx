// Tạo / sửa ngày hội đa môn: name, description, imageUrl, startDate, endDate (BE FestivalRequest).
import { useState } from 'react'
import { toast } from 'sonner'
import { createFestival, updateFestival } from '../../api/festivalApi.js'
import { uploadImage } from '../../api/player/uploadApi.js'

const pad = (n) => String(n).padStart(2, '0')
const dateInput = (value) => {
  if (!value) return ''
  const date = new Date(value)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
// Ngày bắt đầu tính từ 00:00, ngày kết thúc tới 23:59 giờ máy
const toApi = (day, endOfDay) => (day ? new Date(`${day}T${endOfDay ? '23:59:59' : '00:00:00'}`).toISOString() : null)

export default function FestivalFormModal({ festival, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    name: festival?.name || '',
    description: festival?.description || '',
    imageUrl: festival?.imageUrl || '',
    startDate: dateInput(festival?.startDate),
    endDate: dateInput(festival?.endDate),
  }))
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const set = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }))

  const upload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadImage(file, 'tournament')
      if (url) setForm((value) => ({ ...value, imageUrl: url }))
    } catch (error) {
      toast.error(error.message)
    } finally {
      setUploading(false)
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    const name = form.name.trim()
    if (!name) { toast.error('Nhập tên ngày hội.'); return }
    if (form.startDate && form.endDate && form.endDate < form.startDate) { toast.error('Ngày kết thúc phải sau ngày bắt đầu.'); return }
    const payload = { name, description: form.description.trim() || null, imageUrl: form.imageUrl || null, startDate: toApi(form.startDate, false), endDate: toApi(form.endDate, true) }
    setBusy(true)
    try {
      if (festival) {
        await updateFestival(festival.id, payload)
        toast.success('Đã cập nhật ngày hội.')
        onSaved(festival.id)
      } else {
        const result = await createFestival(payload)
        toast.success(result.message || 'Đã tạo ngày hội.')
        onSaved(result.data?.id)
      }
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}>
      <form className="snx-modal" role="dialog" aria-modal="true" aria-labelledby="festival-form-title" onSubmit={submit} style={{ maxWidth: 560 }}>
        <div className="snx-modal-head">
          <h2 id="festival-form-title" className="snx-card-title">{festival ? 'Sửa ngày hội' : 'Tạo ngày hội đa môn'}</h2>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose} disabled={busy}><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-stack" style={{ gap: 12 }}>
          {!festival && <p className="snx-muted" style={{ margin: 0, fontSize: 13 }}>Ngày hội gom nhiều giải bạn tổ chức (mỗi giải một môn) và có bảng tổng sắp huy chương theo đơn vị như khoa, lớp, công ty. Tạo xong thì thêm giải vào ngày hội.</p>}
          <label className="snx-field">
            <span className="snx-label">Tên ngày hội</span>
            <input className="snx-input" value={form.name} onChange={set('name')} maxLength={255} required />
          </label>
          <label className="snx-field">
            <span className="snx-label">Mô tả</span>
            <textarea className="snx-input" rows={3} value={form.description} onChange={set('description')} maxLength={4000} />
          </label>
          <div className="snx-row" style={{ gap: 12, flexWrap: 'wrap' }}>
            <label className="snx-field" style={{ flex: '1 1 180px' }}>
              <span className="snx-label">Ngày bắt đầu</span>
              <input type="date" className="snx-input" value={form.startDate} onChange={set('startDate')} />
            </label>
            <label className="snx-field" style={{ flex: '1 1 180px' }}>
              <span className="snx-label">Ngày kết thúc</span>
              <input type="date" className="snx-input" value={form.endDate} min={form.startDate || undefined} onChange={set('endDate')} />
            </label>
          </div>
          <div className="snx-field">
            <span className="snx-label">Ảnh bìa</span>
            {form.imageUrl && <img src={form.imageUrl} alt="Ảnh bìa ngày hội" style={{ display: 'block', width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 10, marginBottom: 8 }} />}
            <div className="snx-row" style={{ gap: 8 }}>
              <label className="snx-btn snx-btn--secondary snx-btn--sm" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>upload</span>{uploading ? 'Đang tải ảnh…' : form.imageUrl ? 'Đổi ảnh' : 'Chọn ảnh'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} disabled={uploading} />
              </label>
              {form.imageUrl && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={() => setForm((value) => ({ ...value, imageUrl: '' }))}>Bỏ ảnh</button>}
            </div>
          </div>
        </div>
        <div className="snx-modal-foot">
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose} disabled={busy}>Hủy</button>
          <button type="submit" className="snx-btn snx-btn--primary" disabled={busy || uploading}>{busy ? 'Đang lưu…' : festival ? 'Lưu' : 'Tạo ngày hội'}</button>
        </div>
      </form>
    </div>
  )
}
