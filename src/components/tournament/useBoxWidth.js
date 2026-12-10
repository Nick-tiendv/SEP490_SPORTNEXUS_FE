import { useEffect, useRef, useState } from 'react'

// Đo bề rộng khung chứa để sơ đồ vừa khung (cập nhật khi đổi cỡ cửa sổ). 0 = chưa đo được (vd render phía server).
export default function useBoxWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
