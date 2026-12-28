// Xếp hạt giống bằng tay (GET / PUT /tournaments/{id}/seeds): phần tử đầu là hạt giống 1, tối đa maxSeeds (một nửa số đấu thủ).
// Gửi mảng rỗng = bỏ xếp tay. Chỉ sửa được khi giải còn OPEN (canEdit); người cùng câu lạc bộ được tránh gặp ở vòng 1 nếu còn cách.
import { useState } from 'react'
import { toast } from 'sonner'
import { setSeeds } from '../../api/tournamentOpsApi.js'

const seededIdsOf = (competitors) => competitors.filter((c) => c.seed != null).sort((a, b) => a.seed - b.seed).map((c) => String(c.participantId))

export default function SeedEditor({ tournamentId, seeds, onSaved }) {
  const competitors = seeds.competitors || []
  const max = Number(seeds.maxSeeds) || 0
  const canEdit = !!seeds.canEdit
  const [order, setOrder] = useState(() => seededIdsOf(competitors))
  const [busy, setBusy] = useState(false)
  const byId = new Map(competitors.map((c) => [String(c.participantId), c]))
  const saved = seededIdsOf(competitors)
  const dirty = order.join('|') !== saved.join('|')
  const rest = competitors.filter((c) => !order.includes(String(c.participantId)))

  const move = (index, step) => setOrder((prev) => {
    const next = [...prev]
    const target = index + step
    if (target < 0 || target >= next.length) return prev
    ;[next[index], next[target]] = [next[target], next[index]]
    return next
  })
  const save = async (ids) => {
    setBusy(true)
    try {
      await setSeeds(tournamentId, ids)
      toast.success(ids.length ? `Đã lưu ${ids.length} hạt giống.` : 'Đã bỏ xếp hạt giống bằng tay.')
      if (!ids.length) setOrder([])
      onSaved()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }
  const line = (c) => (
    <span style={{ flex: 1, minWidth: 0 }}>
      <strong style={{ fontSize: 14 }}>{c.name}</strong>
      <span className="snx-muted" style={{ fontSize: 13 }}> · Elo {c.elo}{c.clubs?.length ? ` · ${c.clubs.join(', ')}` : ''}</span>
    </span>
  )

  return (
    <div style={{ border: '1px solid #E2E8F0', borderRadius: 12, padding: 12, marginBottom: 12 }}>
      <div className="snx-row" style={{ marginBottom: 8 }}>
        <strong style={{ fontSize: 14 }}>Hạt giống ({order.length}/{max})</strong>
        <span className="snx-spacer" />
        {canEdit && saved.length > 0 && <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={busy} onClick={() => save([])}>Bỏ xếp tay</button>}
        {canEdit && <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={busy || !dirty} onClick={() => save(order)}>{busy ? 'Đang lưu…' : 'Lưu hạt giống'}</button>}
      </div>
      <p className="snx-muted" style={{ margin: '0 0 8px', fontSize: 13 }}>
        {canEdit ? 'Hạt giống 1 ở trên cùng. Người cùng câu lạc bộ được tránh gặp nhau ở vòng 1 nếu còn cách.' : 'Giải đã sinh sơ đồ nên chỉ xem được.'}
      </p>
      {order.length === 0 ? <p className="snx-muted" style={{ margin: '0 0 8px', fontSize: 13 }}>Chưa chọn hạt giống nào: bấm "Hạt giống" ở danh sách dưới.</p> : (
        <ol className="snx-list" style={{ margin: '0 0 10px', paddingLeft: 0, listStyle: 'none' }}>
          {order.map((id, index) => {
            const c = byId.get(id)
            if (!c) return null
            return (
              <li key={id} className="snx-list-item" style={{ padding: '6px 10px', gap: 8 }}>
                <span className="snx-badge snx-badge--blue">{index + 1}</span>
                {line(c)}
                {canEdit && (
                  <span className="snx-row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                    <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon snx-btn--sm" aria-label={`Đưa ${c.name} lên`} disabled={index === 0} onClick={() => move(index, -1)}><span className="material-symbols-outlined">arrow_upward</span></button>
                    <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon snx-btn--sm" aria-label={`Đưa ${c.name} xuống`} disabled={index === order.length - 1} onClick={() => move(index, 1)}><span className="material-symbols-outlined">arrow_downward</span></button>
                    <button type="button" className="snx-btn snx-btn--ghost snx-btn--icon snx-btn--sm" aria-label={`Bỏ ${c.name} khỏi hạt giống`} onClick={() => setOrder((prev) => prev.filter((x) => x !== id))}><span className="material-symbols-outlined">close</span></button>
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {canEdit && rest.length > 0 && (
        <details>
          <summary className="snx-muted" style={{ cursor: 'pointer', fontSize: 13 }}>Đấu thủ chưa là hạt giống ({rest.length}, Elo cao trước)</summary>
          <div className="snx-list" style={{ marginTop: 6 }}>
            {rest.map((c) => (
              <div key={c.participantId} className="snx-list-item" style={{ padding: '6px 10px', gap: 8 }}>
                {line(c)}
                <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={order.length >= max}
                  title={order.length >= max ? `Tối đa ${max} hạt giống` : undefined}
                  onClick={() => setOrder((prev) => [...prev, String(c.participantId)])}>+ Hạt giống</button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
