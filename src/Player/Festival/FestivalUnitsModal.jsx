// Xếp đơn vị (khoa, lớp, công ty) cho người đã đăng ký giải trong ngày hội.
// GET /festivals/{id}/members, PUT /festivals/{id}/units với mảng [{ accountId, unitName }]; unitName trống = bỏ đơn vị.
// Chỉ gửi những người đã đổi. Huy chương của đội tính cho đơn vị của đội trưởng.
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { getFestivalMembers, setFestivalUnits } from '../../api/festivalApi.js'
import { useApi } from '../../hooks/useApi.js'

export default function FestivalUnitsModal({ festivalId, onClose, onSaved }) {
  const members = useApi(() => getFestivalMembers(festivalId), [festivalId], { initialData: null })
  // Đơn vị đang sửa theo accountId; chưa có trong đây = giữ như BE trả
  const [edits, setEdits] = useState({})
  const [selected, setSelected] = useState(() => new Set())
  const [bulkUnit, setBulkUnit] = useState('')
  const [keyword, setKeyword] = useState('')
  const [busy, setBusy] = useState(false)

  const list = useMemo(() => members.data || [], [members.data])
  const unitOf = (member) => (member.accountId in edits ? edits[member.accountId] : member.unitName || '')
  const units = [...new Set(list.map((member) => unitOf(member).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'))
  const shown = keyword.trim() ? list.filter((member) => `${member.fullName} ${unitOf(member)}`.toLowerCase().includes(keyword.trim().toLowerCase())) : list
  const changed = list.filter((member) => member.accountId in edits && edits[member.accountId].trim() !== (member.unitName || ''))
  const allShownSelected = shown.length > 0 && shown.every((member) => selected.has(member.accountId))

  const toggle = (id) => setSelected((value) => {
    const next = new Set(value)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })
  const toggleShown = () => setSelected((value) => {
    const next = new Set(value)
    shown.forEach((member) => (allShownSelected ? next.delete(member.accountId) : next.add(member.accountId)))
    return next
  })
  const applyBulk = () => {
    if (!selected.size) { toast.error('Chọn người cần gán đơn vị.'); return }
    setEdits((value) => {
      const next = { ...value }
      selected.forEach((id) => { next[id] = bulkUnit.trim() })
      return next
    })
    setSelected(new Set())
  }

  const save = async () => {
    if (!changed.length) { onClose(); return }
    if (changed.some((member) => edits[member.accountId].trim().length > 100)) { toast.error('Tên đơn vị tối đa 100 ký tự.'); return }
    setBusy(true)
    try {
      const result = await setFestivalUnits(festivalId, changed.map((member) => ({ accountId: member.accountId, unitName: edits[member.accountId].trim() || null })))
      toast.success(result.message || 'Đã xếp đơn vị.')
      onSaved()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="snx-modal-backdrop" role="presentation">
      <div className="snx-modal snx-modal--wide" role="dialog" aria-modal="true" aria-labelledby="festival-units-title">
        <div className="snx-modal-head">
          <div>
            <h2 id="festival-units-title" className="snx-card-title">Xếp đơn vị</h2>
            <p className="snx-card-subtitle">Đơn vị dùng cho bảng tổng sắp huy chương. Huy chương của đội tính cho đơn vị của đội trưởng.</p>
          </div>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon" aria-label="Đóng" onClick={onClose} disabled={busy}><span className="material-symbols-outlined">close</span></button>
        </div>
        <div className="snx-alert snx-alert--info" style={{ marginBottom: 12 }}>
          <span className="material-symbols-outlined">info</span>
          <span>Nên xếp đơn vị trước khi sinh sơ đồ các giải, để người cùng đơn vị không gặp nhau ở vòng 1.</span>
        </div>
        {members.error && <div className="snx-alert snx-alert--error">{members.error}</div>}
        {!members.error && !members.data && <p className="snx-muted">Đang tải danh sách…</p>}
        {members.data && !list.length && <p className="snx-muted">Chưa ai đăng ký giải nào của ngày hội. Chỉ xếp đơn vị được cho người đã đăng ký ít nhất 1 giải.</p>}
        {list.length > 0 && (
          <>
            <datalist id="festival-unit-options">{units.map((unit) => <option key={unit} value={unit} />)}</datalist>
            <div className="snx-row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <label className="snx-search" style={{ flex: '1 1 200px' }}><span className="material-symbols-outlined">search</span><input className="snx-input" placeholder="Tìm theo tên hoặc đơn vị…" value={keyword} onChange={(event) => setKeyword(event.target.value)} /></label>
              <input className="snx-input" list="festival-unit-options" placeholder="Đơn vị cho người đã chọn" value={bulkUnit} onChange={(event) => setBulkUnit(event.target.value)} maxLength={100} style={{ flex: '1 1 200px' }} aria-label="Đơn vị cho người đã chọn" />
              <button type="button" className="snx-btn snx-btn--secondary" onClick={applyBulk} disabled={!selected.size}>Gán cho {selected.size} người</button>
            </div>
            <div className="snx-table-wrap" style={{ maxHeight: '50vh', overflowY: 'auto' }}>
              <table className="snx-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}><input type="checkbox" checked={allShownSelected} onChange={toggleShown} aria-label="Chọn tất cả người đang hiện" /></th>
                    <th>Người thi đấu</th><th>Số giải</th><th>Đơn vị</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((member) => {
                    const dirty = member.accountId in edits && edits[member.accountId].trim() !== (member.unitName || '')
                    return (
                      <tr key={member.accountId}>
                        <td><input type="checkbox" checked={selected.has(member.accountId)} onChange={() => toggle(member.accountId)} aria-label={`Chọn ${member.fullName}`} /></td>
                        <td>{member.fullName}</td>
                        <td>{member.tournaments}</td>
                        <td>
                          <input className="snx-input" list="festival-unit-options" value={unitOf(member)} maxLength={100} placeholder="Chưa có đơn vị" aria-label={`Đơn vị của ${member.fullName}`}
                            onChange={(event) => setEdits((value) => ({ ...value, [member.accountId]: event.target.value }))}
                            style={dirty ? { borderColor: '#d97706', background: '#fffbeb' } : undefined} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="snx-modal-foot">
          {changed.length > 0 && <span className="snx-muted" style={{ marginRight: 'auto', alignSelf: 'center', fontSize: 13 }}>Đã đổi {changed.length} người</span>}
          <button type="button" className="snx-btn snx-btn--ghost" onClick={onClose} disabled={busy}>Hủy</button>
          <button type="button" className="snx-btn snx-btn--primary" onClick={save} disabled={busy || !changed.length}>{busy ? 'Đang lưu…' : 'Lưu đơn vị'}</button>
        </div>
      </div>
    </div>
  )
}
