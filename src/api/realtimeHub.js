// Kết nối SignalR dùng chung toàn app: hub /hubs/notifications (JWT qua accessTokenFactory → ?access_token=).
// Dùng cho: thông báo mới tức thì (onHubEvent "notificationReceived", NotificationBell) và ca trống realtime: WatchFacility / UnwatchFacility + sự kiện courtSlotsChanged
// { facilityId, courtIds, dates (YYYY-MM-DD giờ VN) } khi ca của cơ sở được đặt, trả lại, bảo trì, thêm / xóa.
import * as signalR from '@microsoft/signalr'
import apiClient from './apiClient.js'
import { readSession, validSession } from '../context/authSession.js'

let connection = null
let starting = null
const watched = new Map() // facilityId → số nơi đang theo dõi
const reconnectListeners = new Set()

const accessToken = () => {
  const session = readSession()
  return validSession(session) && !session.isMockSession ? session.token : ''
}

function hub() {
  if (!connection) {
    connection = new signalR.HubConnectionBuilder()
      .withUrl(`${apiClient.defaults.baseURL}/hubs/notifications`, { accessTokenFactory: accessToken })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build()
    // Kết nối lại: đăng ký lại các cơ sở đang theo dõi rồi báo nơi dùng tải lại dữ liệu
    connection.onreconnected(() => {
      watched.forEach((_, facilityId) => connection.invoke('WatchFacility', facilityId).catch(() => {}))
      reconnectListeners.forEach((listener) => listener())
    })
  }
  return connection
}

async function started() {
  const conn = hub()
  if (conn.state === signalR.HubConnectionState.Connected) return conn
  if (!starting) starting = conn.start().finally(() => { starting = null })
  await starting
  return conn
}

// Nghe 1 sự kiện của hub (vd "notificationReceived": BE đẩy ngay khi có thông báo mới cho mình, gồm cả
// "đã check-in"). onReconnected: gọi sau khi kết nối lại để tải bù những gì lỡ trong lúc mất kết nối.
// Trả hàm hủy. Chưa đăng nhập thì không kết nối.
export function onHubEvent(eventName, listener, { onReconnected } = {}) {
  if (!accessToken()) return () => {}
  let active = true
  const conn = hub()
  const handler = (...args) => { if (active) listener(...args) }
  const reconnect = () => { if (active) onReconnected?.() }
  conn.on(eventName, handler)
  if (onReconnected) reconnectListeners.add(reconnect)
  started().catch((error) => console.warn('[realtimeHub] Không kết nối được SignalR:', error?.message || error))
  return () => {
    active = false
    conn.off(eventName, handler)
    reconnectListeners.delete(reconnect)
  }
}

// Theo dõi ca của 1 cơ sở. onChange(event) khi có courtSlotsChanged của cơ sở này; onReconnected() sau khi kết nối lại.
// Trả hàm hủy theo dõi (gọi khi rời màn / đổi cơ sở). Chưa đăng nhập thì không kết nối.
export function watchFacilitySlots(facilityId, { onChange, onReconnected } = {}) {
  if (!facilityId || !accessToken()) return () => {}
  let active = true
  const conn = hub()
  const handler = (event) => {
    if (active && String(event?.facilityId) === String(facilityId)) onChange?.(event)
  }
  const reconnect = () => { if (active) onReconnected?.() }
  conn.on('courtSlotsChanged', handler)
  reconnectListeners.add(reconnect)
  watched.set(facilityId, (watched.get(facilityId) || 0) + 1)
  started()
    .then((c) => (active ? c.invoke('WatchFacility', facilityId) : null))
    .catch((error) => console.warn('[realtimeHub] Không kết nối được SignalR:', error?.message || error))

  return () => {
    active = false
    conn.off('courtSlotsChanged', handler)
    reconnectListeners.delete(reconnect)
    const left = (watched.get(facilityId) || 1) - 1
    if (left > 0) {
      watched.set(facilityId, left)
      return
    }
    watched.delete(facilityId)
    if (conn.state === signalR.HubConnectionState.Connected) conn.invoke('UnwatchFacility', facilityId).catch(() => {})
  }
}
