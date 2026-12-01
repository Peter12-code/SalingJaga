/**
 * SalingJaga Offline-First Database Engine
 * Zero-Downtime Resilience using native IndexedDB
 * Database: SalingJagaDB | Store: emergency_reports
 */

import { API_BASE } from '../config/api'

const DB_NAME = 'SalingJagaDB'
const DB_VERSION = 1
const STORE_NAME = 'emergency_reports'

/**
 * Initialize IndexedDB instance with schema upgrades
 * @returns {Promise<IDBDatabase>}
 */
export function initDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is not supported on this device/browser'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('status', 'status', { unique: false })
        store.createIndex('timestamp', 'timestamp', { unique: false })
        store.createIndex('severity', 'severity', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Failed to open SalingJagaDB'))
  })
}

/**
 * Save an emergency report into IndexedDB
 * @param {Object} reportData 
 * @returns {Promise<Object>} The stored report object with its generated ID
 */
export async function saveReport(reportData) {
  const db = await initDB()
  const id = reportData.id || `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`

  const payload = {
    id,
    imageBase64: reportData.imageBase64 || reportData.foto || null,
    foto: reportData.foto || reportData.imageBase64 || null,
    lat: reportData.lat ?? null,
    lng: reportData.lng ?? null,
    accuracy: reportData.accuracy ?? null,
    locationLabel: reportData.locationLabel || reportData.lokasi || 'Lokasi Terdeteksi Satelit',
    lokasi: reportData.lokasi || reportData.locationLabel || 'Lokasi Terdeteksi Satelit',
    timestamp: reportData.timestamp || reportData.waktuLapor || new Date().toISOString(),
    timestampWIB: reportData.timestampWIB || formatWIB(new Date()),
    disasterType: reportData.disasterType || 'banjir',
    disasterName: reportData.disasterName || reportData.jenis || 'Banjir & Genangan Air',
    jenis: reportData.jenis || reportData.disasterName || 'Banjir & Genangan Air',
    kondisi: reportData.kondisi || reportData.notes || '',
    kebutuhan: reportData.kebutuhan || 'Bantuan Evakuasi & Logistik Darurat',
    jumlahWarga: Number(reportData.jumlahWarga) || 0,
    pelapor: reportData.pelapor || 'Warga Pelapor (Perangkat Ini)',
    namaPelapor: reportData.namaPelapor || '',
    noHp: reportData.noHp || '',
    analisisAI: reportData.analisisAI || null,
    aiVision: reportData.aiVision || null,
    isOfficial: Boolean(reportData.isOfficial),
    statusVerifikasi: reportData.statusVerifikasi || '',
    source: reportData.source || 'TacticalEmergencyCamera_PWA',
    severity: reportData.severity || 2, // 1, 2, or 3
    severityLevelTitle: reportData.severityLevelTitle || '',
    severityLabel: reportData.severityLabel || getSeverityName(reportData.severity || 2),
    tags: reportData.tags || [],
    notes: reportData.notes || reportData.kondisi || '',
    status: reportData.status === 'synced' ? 'synced' : 'pending', // 'pending' | 'synced'
    reportStatus: reportData.reportStatus || 'Menunggu Verifikasi BPBD',
    retries: reportData.retries || 0,
    gpsIntegrity: reportData.gpsIntegrity || null,
    createdAt: Date.now(),
    deviceInfo: {
      userAgent: navigator.userAgent,
      onlineAtCreation: navigator.onLine,
      hasBatteryApi: !!navigator.getBattery
    }
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const req = store.put(payload)

    req.onsuccess = () => resolve(payload)
    req.onerror = () => reject(req.error)
  })
}

/**
 * Retrieve all pending reports awaiting upload
 * @returns {Promise<Array>}
 */
export async function getPendingReports() {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const index = store.index('status')
    const req = index.getAll('pending')

    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

/**
 * Retrieve all reports from storage
 * @returns {Promise<Array>}
 */
export async function getAllReports() {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.getAll()

    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

/**
 * Mark a report as synced after successful transmission to Posko
 * @param {string} id 
 * @param {Object} [meta] 
 * @returns {Promise<boolean>}
 */
export async function markReportSynced(id, meta = {}) {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const getReq = store.get(id)

    getReq.onsuccess = () => {
      const record = getReq.result
      if (!record) {
        resolve(false)
        return
      }
      record.status = 'synced'
      record.syncedAt = new Date().toISOString()
      record.serverMeta = meta
      const putReq = store.put(record)
      putReq.onsuccess = () => resolve(true)
      putReq.onerror = () => reject(putReq.error)
    }
    getReq.onerror = () => reject(getReq.error)
  })
}

/**
 * Delete a report from IndexedDB
 * @param {string} id 
 * @returns {Promise<boolean>}
 */
export async function deleteReport(id) {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const req = store.delete(id)

    req.onsuccess = () => resolve(true)
    req.onerror = () => reject(req.error)
  })
}

/**
 * Hitung total seluruh antrean laporan offline secara terpadu (IndexedDB + localStorage fallback)
 * @returns {Promise<number>}
 */
export async function getUnifiedPendingCount() {
  const ids = new Set()
  try {
    const idbPending = await getPendingReports()
    idbPending.forEach((r) => {
      if (r && r.id) ids.add(r.id)
    })
  } catch {
    // Fallback aman jika IndexedDB tidak tersedia
  }
  try {
    const lsQueue = JSON.parse(localStorage.getItem('salingjaga_offline_reports_queue') || '[]')
    if (Array.isArray(lsQueue)) {
      lsQueue.forEach((r) => {
        if (r && r.id) ids.add(r.id)
      })
    }
  } catch {
    // Ignore parse error
  }
  return ids.size
}

/**
 * Background synchronizer: Automatically uploads pending emergency reports
 * (both IndexedDB tactical camera/form reports and localStorage fallback queue)
 * to backend `/laporan-darurat` when network connection is restored.
 * @param {string} apiBase
 * @param {Function} [onProgress]
 * @returns {Promise<number>} Number of synced items
 */
export async function syncPendingReports(apiBase = API_BASE, onProgress) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0

  let idbPending = []
  try {
    idbPending = await getPendingReports()
  } catch {
    idbPending = []
  }

  let lsQueue = []
  try {
    lsQueue = JSON.parse(localStorage.getItem('salingjaga_offline_reports_queue') || '[]')
    if (!Array.isArray(lsQueue)) lsQueue = []
  } catch {
    lsQueue = []
  }

  const idbIds = new Set(idbPending.map((r) => r.id))
  const extraLsItems = lsQueue.filter((r) => r && r.id && !idbIds.has(r.id))
  const totalItems = idbPending.length + extraLsItems.length
  if (totalItems === 0) return 0

  let syncedCount = 0
  const syncedLocalEntries = []
  const syncedIds = new Set()

  // 1. Sinkronkan item dari IndexedDB
  for (const report of idbPending) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)

      const isFormSource = report.source === 'DisasterReportForm_PWA'
      const deskripsiText = isFormSource
        ? (report.kondisi || report.notes || `Terjadi musibah ${report.jenis || report.disasterName} di ${report.lokasi || report.locationLabel}.`)
        : `[LAPORAN KAMERA DARURAT SATELIT - ${(report.disasterName || 'BENCANA').toUpperCase()}]\nKondisi: ${report.severityLabel}\nTag: ${report.tags && report.tags.length ? report.tags.join(', ') : '-'}\nCatatan: ${report.notes || '-'}\nPresisi GNSS: ±${report.accuracy || 0}m`

      const response = await fetch(`${apiBase}/laporan-darurat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: report.id,
          kategori: report.disasterName || report.jenis || 'Kedaruratan Bencana Alam',
          jenis: report.jenis || report.disasterName || 'Banjir & Genangan Air',
          disasterType: report.disasterType || 'banjir',
          tingkatKeparahan: report.severityLabel,
          deskripsi: deskripsiText,
          kondisi: deskripsiText,
          kebutuhan: report.kebutuhan || 'Bantuan Evakuasi & Logistik Darurat',
          jumlahWarga: Number(report.jumlahWarga) || 0,
          pelapor: report.pelapor || 'Warga Pelapor (Perangkat Ini)',
          noHp: report.noHp || '',
          analisisAI: report.analisisAI || null,
          lokasi: report.lokasi || report.locationLabel,
          lat: report.lat ?? null,
          lng: report.lng ?? null,
          koordinat: report.lat && report.lng ? { lat: report.lat, lng: report.lng } : null,
          foto: report.foto || report.imageBase64,
          fotoUrl: report.imageBase64 || report.foto,
          tags: report.tags || [],
          timestamp: report.timestamp,
          waktuLapor: report.timestamp,
          status: report.isOfficial ? 'Diproses' : undefined,
          isOfficial: Boolean(report.isOfficial),
          source: report.source || 'TacticalEmergencyCamera_PWA',
          aiVision: report.aiVision || null,
          gpsIntegrity: report.gpsIntegrity || null,
          isOfflineSynced: true
        }),
        signal: controller.signal
      }).catch(() => null)

      clearTimeout(timeoutId)

      if (response && response.ok) {
        const resJson = await response.json().catch(() => ({}))
        await markReportSynced(report.id, { status: response.status, serverId: resJson?.id || report.id })
        syncedIds.add(report.id)
        syncedLocalEntries.push({
          id: report.id,
          jenis: report.jenis || report.disasterName || 'Banjir & Genangan Air',
          lokasi: report.lokasi || report.locationLabel || 'Lokasi Satelit',
          lat: report.lat ?? -6.2088,
          lng: report.lng ?? 106.6385,
          jumlahWarga: Number(report.jumlahWarga) || 0,
          waktuLapor: report.timestamp || new Date().toISOString(),
          kondisi: deskripsiText,
          kebutuhan: report.kebutuhan || 'Bantuan Evakuasi & Logistik Darurat',
          foto: report.foto || report.imageBase64 || null,
          status: resJson?.status || (report.isOfficial ? 'Diproses' : 'Menunggu Verifikasi BPBD'),
          isVerified: Boolean(resJson?.data?.isVerified ?? report.isOfficial),
          pelapor: report.pelapor || 'Warga Pelapor (Perangkat Ini)',
          noHp: report.noHp || '',
          analisisAI: report.analisisAI || { prioritas: report.severity >= 3 ? 'kritis' : 'tinggi', skor: report.severity >= 3 ? 92 : 82 },
          isOfflineSynced: true,
        })
        syncedCount++
        if (onProgress) onProgress(syncedCount, totalItems)
      }
    } catch {
      // Retain in pending queue if server unreachable
    }
  }

  // 2. Sinkronkan sisa item di antrean localStorage (jika ada)
  const remainingLsQueue = []
  for (const item of lsQueue) {
    if (!item || !item.id) continue
    if (syncedIds.has(item.id)) continue

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)

      const response = await fetch(`${apiBase}/laporan-darurat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...item,
          fotoUrl: item.foto || item.fotoUrl || null,
          koordinat: item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null,
          source: item.source || 'DisasterReportForm_PWA',
          isOfflineSynced: true,
        }),
        signal: controller.signal,
      }).catch(() => null)

      clearTimeout(timeoutId)

      if (response && response.ok) {
        syncedIds.add(item.id)
        syncedLocalEntries.push({ ...item, isOfflineSynced: true })
        syncedCount++
        if (onProgress) onProgress(syncedCount, totalItems)
      } else {
        remainingLsQueue.push(item)
      }
    } catch {
      remainingLsQueue.push(item)
    }
  }

  // 3. Perbarui localStorage secara konsisten & beri tahu seluruh komponen
  try {
    if (remainingLsQueue.length > 0) {
      localStorage.setItem('salingjaga_offline_reports_queue', JSON.stringify(remainingLsQueue))
    } else {
      localStorage.removeItem('salingjaga_offline_reports_queue')
    }

    if (syncedLocalEntries.length > 0) {
      const existing = JSON.parse(localStorage.getItem('salingjaga_my_disaster_reports') || '[]')
      const map = new Map()
      syncedLocalEntries.forEach((r) => map.set(r.id, r))
      if (Array.isArray(existing)) {
        existing.forEach((r) => {
          if (r && r.id && !map.has(r.id)) {
            map.set(r.id, r)
          } else if (r && r.id && map.has(r.id)) {
            map.set(r.id, { ...r, ...map.get(r.id) })
          }
        })
      }
      localStorage.setItem('salingjaga_my_disaster_reports', JSON.stringify(Array.from(map.values())))
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('salingjaga_data_updated'))
    }
  } catch {
    // Safe storage fallback
  }

  return syncedCount
}

/**
 * Helper: format current time as standard Indonesian military/tactical format
 */
export function formatWIB(date = new Date()) {
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOP', 'DES']

  const day = pad(d.getDate())
  const month = months[d.getMonth()]
  const year = d.getFullYear()
  const hours = pad(d.getHours())
  const minutes = pad(d.getMinutes())
  const seconds = pad(d.getSeconds())

  return `${day} ${month} ${year} • ${hours}:${minutes}:${seconds} WIB`
}

/**
 * Helper: map severity level to Indonesian standard flood terminology
 */
export function getSeverityName(level) {
  const map = {
    1: 'Mata Kaki (10-30 cm)',
    2: 'Pinggang (50-100 cm)',
    3: 'Atap / Kritis (>150 cm)'
  }
  return map[level] || 'Pinggang (50-100 cm)'
}
