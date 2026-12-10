import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

const SCAN_MAX_WIDTH = 640

const timeText = (value) => (value ? new Date(value).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) : '')

// Điểm danh giải bằng mã QR của trận (TM-…) hoặc mã vé cũ (TN-…): nhập tay, máy quét cầm tay (gõ mã + Enter) hoặc camera.
// Bước 1: onPreview(code) gọi POST /tournaments/{id}/check-in/preview, hiện ảnh đại diện để đối chiếu đúng người
// (mã TM- là mã cố định). Bước 2: bấm "Điểm danh" → onSubmit(code) gọi POST /check-in { qrCode }, trả true nếu thành công.
export default function TournamentQrCheckIn({ onPreview, onSubmit, disabled = false }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null) // { code, data } | { code, error }
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const frameRef = useRef(0)

  const stopCamera = () => {
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraOn(false)
  }
  // Tắt camera khi rời màn
  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current)
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  // Quét / nhập mã → kiểm tra trước, chưa điểm danh
  const submit = async (value) => {
    const qrCode = String(value || '').trim()
    if (!qrCode || busy) return
    setBusy(true)
    try {
      setPreview({ code: qrCode, data: await onPreview(qrCode) })
    } catch (error) {
      setPreview({ code: qrCode, error: error?.message || 'Mã QR không hợp lệ.' })
    } finally {
      setBusy(false)
    }
  }

  const confirm = async () => {
    if (!preview?.data || busy) return
    setBusy(true)
    try {
      if ((await onSubmit(preview.code)) !== false) {
        setPreview(null)
        setCode('')
      }
    } finally {
      setBusy(false)
    }
  }
  const reset = () => { setPreview(null); setCode('') }
  const p = preview?.data

  const scanFrame = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!streamRef.current || !video || !canvas) return
    if (video.readyState >= 2 && video.videoWidth) {
      const scale = Math.min(1, SCAN_MAX_WIDTH / video.videoWidth)
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const qr = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })
      if (qr?.data) {
        stopCamera()
        setCode(qr.data.trim())
        submit(qr.data)
        return
      }
    }
    frameRef.current = requestAnimationFrame(scanFrame)
  }

  const startCamera = async () => {
    setCameraError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Trình duyệt không hỗ trợ camera. Hãy nhập mã trên vé.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      setCameraOn(true)
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      frameRef.current = requestAnimationFrame(scanFrame)
    } catch (error) {
      stopCamera()
      setCameraError(error?.name === 'NotAllowedError'
        ? 'Bạn đã chặn quyền camera. Hãy cho phép camera trên trình duyệt hoặc nhập mã trên vé.'
        : 'Không mở được camera. Hãy nhập mã trên vé.')
    }
  }

  return (
    <div className="snx-stack" style={{ gap: 8 }}>
      <form className="snx-row" style={{ gap: 8, flexWrap: 'wrap' }} onSubmit={(event) => { event.preventDefault(); submit(code) }}>
        <input
          className="snx-input"
          style={{ flex: 1, minWidth: 180 }}
          placeholder="Mã QR của trận: TM-…"
          aria-label="Mã QR điểm danh trận"
          value={code}
          disabled={disabled}
          onChange={(event) => { setCode(event.target.value); setPreview(null) }}
        />
        <button type="submit" className="snx-btn snx-btn--primary snx-btn--sm" disabled={disabled || busy || !code.trim()}>
          {busy && !preview ? 'Đang kiểm tra…' : 'Kiểm tra mã'}
        </button>
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={disabled || busy} onClick={cameraOn ? stopCamera : startCamera}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{cameraOn ? 'videocam_off' : 'qr_code_scanner'}</span>
          {cameraOn ? 'Tắt camera' : 'Quét bằng camera'}
        </button>
      </form>
      {cameraError && <p className="snx-muted" style={{ color: '#B91C1C', margin: 0 }}>{cameraError}</p>}
      {preview?.error && (
        <div className="snx-alert snx-alert--error" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ flex: 1 }}>{preview.error}</span>
          <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" onClick={reset}>Đóng</button>
        </div>
      )}
      {p && (
        <div className="snx-card" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 12, flexWrap: 'wrap' }}>
          {p.avatarUrl ? (
            <img src={p.avatarUrl} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#E2E8F0', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 22, color: '#475569' }}>
              {(p.fullName || '?').charAt(0)}
            </div>
          )}
          <div style={{ flex: 1, minWidth: 160 }}>
            <strong>{p.fullName || 'Người tham gia'}</strong>
            {p.teamName && <div className="snx-muted">Đội: {p.teamName}</div>}
            <div className="snx-muted" style={{ fontSize: 13 }}>
              {[p.roundName, timeText(p.startTime), p.courtName].filter(Boolean).join(' · ') || 'Chưa có thông tin trận'}
            </div>
            <div style={{ fontSize: 12.5, marginTop: 4, color: p.canCheckIn ? '#15803D' : '#B45309', fontWeight: 600 }}>
              {p.canCheckIn ? 'Đối chiếu ảnh với người trước bàn rồi bấm Điểm danh.' : p.reason || 'Chưa điểm danh được.'}
            </div>
          </div>
          <div className="snx-row" style={{ gap: 8 }}>
            <button type="button" className="snx-btn snx-btn--ghost snx-btn--sm" disabled={busy} onClick={reset}>Bỏ qua</button>
            <button type="button" className="snx-btn snx-btn--primary snx-btn--sm" disabled={disabled || busy || !p.canCheckIn} onClick={confirm}>
              {busy ? 'Đang điểm danh…' : 'Điểm danh'}
            </button>
          </div>
        </div>
      )}
      <video ref={videoRef} muted playsInline style={{ display: cameraOn ? 'block' : 'none', width: '100%', maxWidth: 360, borderRadius: 12, background: '#0F172A' }} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  )
}
