// AiSuggestions.jsx — Thẻ gợi ý sân / kèo / giải THẬT do Backend AI trả về (reply.facilities, reply.lfgCards, reply.tournaments)
// Mỗi ca là ca trống thật (courtSlotId):
// - Tìm sân: bấm ca → sang màn thanh toán đặt sân thường (/split-payment), không tự trừ ví (góp ý 27/11).
// - Ý định CREATE_LFG: "Mở kèo ở ca này" → POST /api/v1/ai/messages/{messageId}/lfg (cần slotsNeeded; intent.slotsNeeded null thì hỏi người dùng).
import { useState } from 'react'
import { toast } from 'sonner'
import { formatVnd } from './aiBookingData.js'
import { vnClock, vnDayLabel } from './aiRealBooking.js'
import { LFG_SKILL_TAGS, lfgSkillLabel } from '../../../api/player/lfgApi.js'
import { confirmAiLfg } from '../../../api/player/aiApi.js'
import { handleInsufficientBalance } from '../../Wallet/insufficientBalance.js'

const cardStyle = { marginTop: 8, padding: '10px 12px', border: '1px solid #E5E7EB', borderRadius: 12, background: '#fff' }
const chipStyle = { padding: '6px 10px', borderRadius: 10, border: '1px solid #A7F3D0', background: '#ECFDF5', color: '#065F46', fontSize: 12, fontWeight: 700, cursor: 'pointer', textAlign: 'left' }
const activeChip = { ...chipStyle, border: '2px solid #059669', background: '#D1FAE5' }
// Ca / kèo / giải BE báo isAvailable = false (tính lại khi tải lịch sử): làm mờ, không bấm được
const goneChip = { ...chipStyle, opacity: 0.5, cursor: 'not-allowed', textDecoration: 'line-through', border: '1px solid #D1D5DB', background: '#F3F4F6', color: '#6B7280' }
const goneCard = { ...cardStyle, opacity: 0.6 }
const isGone = (item) => item?.isAvailable === false
const primaryBtn = { padding: '7px 12px', borderRadius: 10, border: 'none', background: '#15803D', color: '#fff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }
const inputStyle = { padding: '6px 8px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 12 }
const TIER_TEXT = { AMATEUR: 'Phong trào', SEMI_PRO: 'Bán chuyên', PRO: 'Chuyên nghiệp' }
const isGuid = value => /^[0-9a-f-]{36}$/i.test(String(value || ''))

const MAX_SLOT_CHIPS = 6 // mỗi card sân hiện tối đa 6 ca (mục 5.2)

// Mở kèo ở ca AI gợi ý (ý định CREATE_LFG)
function LfgSlotAction({ slot, messageId, intent, onDone, onRefresh }) {
  const [slotsNeeded, setSlotsNeeded] = useState(intent?.slotsNeeded ? String(intent.slotsNeeded) : '')
  const [skill, setSkill] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const canConfirm = isGuid(messageId)

  const openLfg = async () => {
    const needed = Number(slotsNeeded)
    if (!Number.isInteger(needed) || needed < 1 || needed > 30) { toast.error('Bạn cần tìm thêm bao nhiêu người? (1–30)'); return }
    const body = { courtSlotId: slot.courtSlotId, slotsNeeded: needed, skillLevelTag: skill || null, description: description.trim() || null }
    setBusy(true)
    try {
      await confirmAiLfg(messageId, body)
      toast.success('Đã mở kèo! Hệ thống báo cho những người chơi phù hợp.')
      window.dispatchEvent(new Event('escrow_balance_updated'))
      onDone?.('lfg')
    } catch (error) {
      if (error?.errorCode === 'AI_SLOTS_NEEDED_REQUIRED') {
        setSlotsNeeded('')
        toast.error('Bạn chọn số người cần tìm thêm (1–30) rồi mở kèo lại nhé.')
        return
      }
      if (await handleInsufficientBalance(error, { action: 'AI_LFG', messageId, body, donePath: '/community?tab=my_cards' })) return
      toast.error(error?.message || 'Không mở được kèo ở ca này.')
      onRefresh?.()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ marginTop: 8, padding: 8, borderRadius: 10, background: '#F9FAFB', border: '1px dashed #D1D5DB', display: 'grid', gap: 6 }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>
        {slot.courtName} • {vnClock(slot.startTime)} - {vnClock(slot.endTime)} {vnDayLabel(slot.startTime)} • {formatVnd(slot.price)}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <input style={{ ...inputStyle, width: 120 }} type="number" min={1} max={30} placeholder="Cần thêm (người)" value={slotsNeeded} onChange={e => setSlotsNeeded(e.target.value)} aria-label="Số người cần tìm thêm" />
        <select style={inputStyle} value={skill} onChange={e => setSkill(e.target.value)} aria-label="Trình độ">
          <option value="">Mọi trình độ</option>
          {LFG_SKILL_TAGS.map(tag => <option key={tag} value={tag}>{lfgSkillLabel(tag)}</option>)}
        </select>
        <input style={{ ...inputStyle, flex: '1 1 140px' }} maxLength={300} placeholder="Ghi chú (không bắt buộc)" value={description} onChange={e => setDescription(e.target.value)} />
      </div>
      <div style={{ fontSize: 11, color: '#6B7280' }}>
        Kèo phải mở trước giờ chơi một khoảng tối thiểu. Tới mốc chốt mà chưa đủ người thì kèo tự hủy và hoàn tiền.
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button type="button" style={primaryBtn} disabled={busy || !canConfirm} onClick={openLfg}>{busy ? 'Đang mở kèo…' : 'Mở kèo ở ca này'}</button>
      </div>
    </div>
  )
}

export default function AiSuggestions({ facilities, lfgCards, tournaments, messageId, intent, onBookSlot, onOpenLfg, onOpenTournament, onDone, onRefresh }) {
  const courts = Array.isArray(facilities) ? facilities : []
  const cards = Array.isArray(lfgCards) ? lfgCards : []
  const events = Array.isArray(tournaments) ? tournaments : []
  const [picked, setPicked] = useState(null) // courtSlotId đang chọn (mở kèo)
  if (!courts.length && !cards.length && !events.length) return null
  const createLfg = String(intent?.intent || '').toUpperCase() === 'CREATE_LFG'

  return (
    <div className="snx-ai-real-suggestions">
      {courts.map((f) => (
        <div key={f.facilityId} style={cardStyle}>
          <div style={{ fontWeight: 800, color: '#111827' }}>{f.facilityName}</div>
          <div style={{ fontSize: 12, color: '#6B7280', margin: '2px 0 8px' }}>
            {f.sportName}
            {f.address ? ` • ${f.address}` : ''}
            {f.distanceKm != null ? ` • ${Number(f.distanceKm).toFixed(1)} km` : ''} • từ {formatVnd(f.minPricePerHour ?? f.minPrice)}/giờ
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(f.slots || []).slice(0, MAX_SLOT_CHIPS).map((s) => (
              <button key={s.courtSlotId} type="button" style={isGone(s) ? goneChip : picked === s.courtSlotId ? activeChip : chipStyle}
                disabled={isGone(s)}
                onClick={() => (createLfg ? setPicked(picked === s.courtSlotId ? null : s.courtSlotId) : onBookSlot(f, s))}
                title={isGone(s) ? 'Ca này không còn trống' : createLfg ? 'Mở kèo ở ca này' : 'Đặt ca này (sang màn thanh toán)'}>
                {vnClock(s.startTime)}–{vnClock(s.endTime)} {vnDayLabel(s.startTime).slice(0, 5)}
                <span style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#047857' }}>
                  {s.courtName} • {formatVnd(s.price)}
                </span>
              </button>
            ))}
          </div>
          {createLfg && (f.slots || []).filter((s) => s.courtSlotId === picked && !isGone(s)).map((s) => (
            <LfgSlotAction key={s.courtSlotId} slot={s} messageId={messageId} intent={intent} onDone={onDone} onRefresh={onRefresh} />
          ))}
        </div>
      ))}
      {cards.map((c) => (
        <div key={c.lfgCardId} style={isGone(c) ? goneCard : cardStyle}>
          <div style={{ fontWeight: 800, color: '#111827' }}>
            {c.sportName} tại {c.facilityName}
          </div>
          <div style={{ fontSize: 12, color: '#6B7280', margin: '2px 0 8px' }}>
            {vnClock(c.startTime)} - {vnClock(c.endTime)} {vnDayLabel(c.startTime)} • còn {c.remainingSlots} suất • {formatVnd(c.pricePerPerson)}/người
            {c.skillLevelTag ? ` • ${lfgSkillLabel(c.skillLevelTag)}` : ''} • chủ kèo {c.hostName}
          </div>
          {isGone(c) ? (
            <button type="button" style={goneChip} disabled>Hết suất</button>
          ) : (
            <button type="button" style={chipStyle} onClick={() => onOpenLfg(c)}>
              Xem kèo &amp; nhận suất
            </button>
          )}
        </div>
      ))}
      {events.map((t) => (
        <div key={t.tournamentId} style={isGone(t) ? goneCard : cardStyle}>
          <div style={{ fontWeight: 800, color: '#111827' }}>🏆 {t.name}</div>
          <div style={{ fontSize: 12, color: '#6B7280', margin: '2px 0 8px' }}>
            {[t.sportName, t.facilityName, TIER_TEXT[String(t.tier || '').toUpperCase()],
              t.startDate && `Khai mạc ${vnDayLabel(t.startDate)}`,
              t.registrationDeadline && `Hạn đăng ký ${vnDayLabel(t.registrationDeadline)}`,
              t.minEntryFee != null && (Number(t.minEntryFee) > 0 ? `Lệ phí từ ${formatVnd(t.minEntryFee)}` : 'Miễn phí đăng ký')].filter(Boolean).join(' • ')}
          </div>
          {isGone(t) ? (
            <button type="button" style={goneChip} disabled>Đã đóng đăng ký</button>
          ) : onOpenTournament && (
            <button type="button" style={chipStyle} onClick={() => onOpenTournament(t)}>Xem giải &amp; đăng ký</button>
          )}
        </div>
      ))}
    </div>
  )
}
