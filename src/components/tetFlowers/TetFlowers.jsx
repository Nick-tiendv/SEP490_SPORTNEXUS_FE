import { useEffect, useRef } from 'react'
import { startTetFlowers } from './tetFlowersEngine.js'
import './tetFlowers.css'

// Lớp hoa rơi nằm trên nền trang, dưới mọi nội dung
export default function TetFlowers({ type, density }) {
  const ref = useRef(null)
  useEffect(() => startTetFlowers(ref.current, { type, density }), [type, density])
  return <canvas ref={ref} className="snx-tet-flowers" aria-hidden="true" />
}
