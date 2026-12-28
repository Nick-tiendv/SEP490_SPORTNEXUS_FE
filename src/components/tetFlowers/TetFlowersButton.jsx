import { useEffect, useRef, useState } from 'react'
import './tetFlowers.css'

const TYPES = [['dao', 'Hoa đào'], ['mai', 'Hoa mai'], ['cahai', 'Cả hai']]
const DENSITIES = [['it', 'Ít'], ['vua', 'Vừa'], ['nhieu', 'Nhiều']]

function Choice({ label, options, value, onChange, disabled }) {
  return (
    <div className="snx-tet-choice" role="group" aria-label={label}>
      <span className="snx-tet-choice__label">{label}</span>
      <div className="snx-tet-choice__options">
        {options.map(([key, text]) => (
          <button key={key} type="button" aria-pressed={value === key} disabled={disabled} onClick={() => onChange(key)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

// Nút bông hoa trên thanh trên: bật tắt, chọn loại hoa và độ dày
export default function TetFlowersButton({ settings, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const close = (event) => { if (event.key === 'Escape' || (event.type === 'mousedown' && !ref.current?.contains(event.target))) setOpen(false) }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  return (
    <div className="snx-tet" ref={ref}>
      <button type="button" className={`snx-tet-button ${settings.on ? '' : 'is-off'}`} title="Hoa Tết" aria-label="Tùy chỉnh hoa Tết" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <svg viewBox="-12 -12 24 24" aria-hidden="true">
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} transform={`rotate(${a})`} d="M0 0C-6-2.5-6-9.5-1.5-11L0-9.5 1.5-11C6-9.5 6-2.5 0 0Z" fill="#f48fb0" stroke="#d9527e" strokeWidth=".7" />
          ))}
          <circle r="2.4" fill="#ffd23e" stroke="#b65a10" strokeWidth=".7" />
        </svg>
      </button>
      {open && (
        <div className="snx-tet-panel">
          <button type="button" className="snx-tet-switch" role="switch" aria-checked={settings.on} onClick={() => onChange({ on: !settings.on })}>
            Hoa Tết rơi<i />
          </button>
          <Choice label="Loại hoa" options={TYPES} value={settings.type} disabled={!settings.on} onChange={(type) => onChange({ type })} />
          <Choice label="Độ dày" options={DENSITIES} value={settings.density} disabled={!settings.on} onChange={(density) => onChange({ density })} />
        </div>
      )}
    </div>
  )
}
