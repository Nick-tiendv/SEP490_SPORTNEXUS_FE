import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

const SCAN_MAX_WIDTH = 640

// Điểm danh giải bằng mã vé TN-… (Ban tổ chức / trọng tài): nhập tay, máy quét cầm tay (gõ mã + Enter) hoặc camera.
// Gửi nguyên chuỗi quét được cho onSubmit(code); onSubmit gọi POST /tournaments/{id}/check-in { qrCode } và báo kết quả.
export default function TournamentQrCheckIn({ onSubmit, disabled = false }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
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

  const submit = async (value) => {
    const qrCode = String(value || '').trim()
    if (!qrCode || busy) return
    setBusy(true)
    try {
      if ((await onSubmit(qrCode)) !== false) setCode('')
    } finally {
      setBusy(false)
    }
  }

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
          placeholder="Mã trên vé giải: TN-…"
          aria-label="Mã vé giải đấu"
          value={code}
          disabled={disabled}
          onChange={(event) => setCode(event.target.value)}
        />
        <button type="submit" className="snx-btn snx-btn--primary snx-btn--sm" disabled={disabled || busy || !code.trim()}>
          {busy ? 'Đang điểm danh…' : 'Điểm danh'}
        </button>
        <button type="button" className="snx-btn snx-btn--secondary snx-btn--sm" disabled={disabled || busy} onClick={cameraOn ? stopCamera : startCamera}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{cameraOn ? 'videocam_off' : 'qr_code_scanner'}</span>
          {cameraOn ? 'Tắt camera' : 'Quét bằng camera'}
        </button>
      </form>
      {cameraError && <p className="snx-muted" style={{ color: '#B91C1C', margin: 0 }}>{cameraError}</p>}
      <video ref={videoRef} muted playsInline style={{ display: cameraOn ? 'block' : 'none', width: '100%', maxWidth: 360, borderRadius: 12, background: '#0F172A' }} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  )
}
