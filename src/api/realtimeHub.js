// Kết nối SignalR dùng chung toàn app: hub /hubs/notifications (JWT qua accessTokenFactory → ?access_token=).
// Dùng cho: thông báo mới tức thì (onHubEvent "notificationReceived", NotificationBell) và ca trống realtime: WatchFacility / UnwatchFacility + sự kiện courtSlotsChanged
// { facilityId, courtIds, dates (YYYY-MM-DD giờ VN) } khi ca của cơ sở được đặt, trả lại, bảo trì, thêm / xóa.
// Giải đấu: watchTournament (WatchEntity "Tournament", đã đăng nhập) và watchPublicTournament (kênh công khai /hubs/live cho khách).
import * as signalR from '@microsoft/signalr'
import apiClient from './apiClient.js'
import { readSession, validSession } from '../context/authSession.js'

let connection = null
let starting = null
const watched = new Map() // facilityId → số nơi đang theo dõi
const watchedTournaments = new Map() // tournamentId → số nơi đang theo dõi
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
      watchedTournaments.forEach((_, id) => connection.invoke('WatchEntity', 'Tournament', id).catch(() => {}))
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

// ---------- Giải đấu ----------
// Sự kiện của 1 giải (docs BE FE_LUONG_GIAI_DAU_MOI_DOT_2_5.md mục 6.3): matchCalled, matchStarted, liveScore, courtFreed,
// matchSuggested, incidentsChanged (các sự kiện này có tournamentId) và statusChanged ({ type: 'Tournament', id, status }:
// status null = 1 trận / đăng ký trong giải vừa đổi, tải lại dữ liệu). Sự kiện bị lỡ khi mất kết nối không gửi lại:
// onReconnected() để tải lại API.
const sameId = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase()
const eventTournamentId = (event) => event?.tournamentId ?? event?.id

// Người đã đăng nhập: WatchEntity("Tournament", id) trên /hubs/notifications.
// handlers: { matchCalled: fn, liveScore: fn, statusChanged: fn, ... }. Trả hàm hủy.
export function watchTournament(tournamentId, handlers = {}, { onReconnected } = {}) {
  if (!tournamentId || !accessToken()) return () => {}
  const id = String(tournamentId)
  let active = true
  const conn = hub()
  const offs = Object.entries(handlers).map(([name, fn]) => {
    const handler = (event) => { if (active && sameId(eventTournamentId(event), id)) fn(event) }
    conn.on(name, handler)
    return () => conn.off(name, handler)
  })
  const reconnect = () => { if (active) onReconnected?.() }
  reconnectListeners.add(reconnect)
  watchedTournaments.set(id, (watchedTournaments.get(id) || 0) + 1)
  started()
    .then((c) => (active ? c.invoke('WatchEntity', 'Tournament', id) : null))
    .catch((error) => console.warn('[realtimeHub] Không kết nối được SignalR:', error?.message || error))

  return () => {
    active = false
    offs.forEach((off) => off())
    reconnectListeners.delete(reconnect)
    const left = (watchedTournaments.get(id) || 1) - 1
    if (left > 0) {
      watchedTournaments.set(id, left)
      return
    }
    watchedTournaments.delete(id)
    if (conn.state === signalR.HubConnectionState.Connected) conn.invoke('UnwatchEntity', 'Tournament', id).catch(() => {})
  }
}

// Khách (không cần đăng nhập): kênh riêng /hubs/live, WatchTournament(id). Chỉ nhận matchCalled, matchStarted,
// liveScore, courtFreed. onDenied(): BE trả false = giải không công khai. Trả hàm hủy.
let liveConnection = null
let liveStarting = null
const publicWatched = new Map() // tournamentId → số nơi đang theo dõi
const publicReconnectListeners = new Set()

function liveHub() {
  if (!liveConnection) {
    liveConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${apiClient.defaults.baseURL}/hubs/live`)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build()
    liveConnection.onreconnected(() => {
      publicWatched.forEach((_, id) => liveConnection.invoke('WatchTournament', id).catch(() => {}))
      publicReconnectListeners.forEach((listener) => listener())
    })
  }
  return liveConnection
}

async function liveStarted() {
  const conn = liveHub()
  if (conn.state === signalR.HubConnectionState.Connected) return conn
  if (!liveStarting) liveStarting = conn.start().finally(() => { liveStarting = null })
  await liveStarting
  return conn
}

export function watchPublicTournament(tournamentId, handlers = {}, { onReconnected, onDenied } = {}) {
  if (!tournamentId) return () => {}
  const id = String(tournamentId)
  let active = true
  const conn = liveHub()
  const offs = Object.entries(handlers).map(([name, fn]) => {
    const handler = (event) => { if (active && sameId(event?.tournamentId, id)) fn(event) }
    conn.on(name, handler)
    return () => conn.off(name, handler)
  })
  const reconnect = () => { if (active) onReconnected?.() }
  publicReconnectListeners.add(reconnect)
  publicWatched.set(id, (publicWatched.get(id) || 0) + 1)
  liveStarted()
    .then((c) => (active ? c.invoke('WatchTournament', id) : true))
    .then((ok) => { if (active && ok === false) onDenied?.() })
    .catch((error) => console.warn('[realtimeHub] Không kết nối được kênh trực tiếp:', error?.message || error))

  return () => {
    active = false
    offs.forEach((off) => off())
    publicReconnectListeners.delete(reconnect)
    const left = (publicWatched.get(id) || 1) - 1
    if (left > 0) {
      publicWatched.set(id, left)
      return
    }
    publicWatched.delete(id)
    if (conn.state === signalR.HubConnectionState.Connected) conn.invoke('UnwatchTournament', id).catch(() => {})
  }
}
