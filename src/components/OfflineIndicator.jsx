import { useState, useEffect, useCallback } from 'react'
import {
  WifiOff,
  Wifi,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  HardDriveDownload,
  ShieldAlert,
  X,
  Radio
} from 'lucide-react'
import { API_BASE } from '../config/api'
import { useApp } from '../context/AppContext'
import { getUnifiedPendingCount, syncPendingReports } from '../utils/offlineDB'
import './OfflineIndicator.css'

export default function OfflineIndicator() {
  const { refreshDataLapangan, showNotif } = useApp()
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))
  const [simulatedBlackout, setSimulatedBlackout] = useState(false)
  const [pendingQueueCount, setPendingQueueCount] = useState(0)
  const [lastSyncedCount, setLastSyncedCount] = useState(0)
  const [justReconnected, setJustReconnected] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  // Check unified pending offline reports across IndexedDB & localStorage
  const updatePendingCount = useCallback(async () => {
    try {
      const total = await getUnifiedPendingCount()
      setPendingQueueCount(total)
    } catch {
      setPendingQueueCount(0)
    }
  }, [])

  // Auto-sync unified offline reports directly to server `/laporan-darurat` when connection returns
  const syncOfflineReports = useCallback(async () => {
    const currentPending = await getUnifiedPendingCount().catch(() => 0)
    if (currentPending === 0) return

    setSyncing(true)
    try {
      const syncedTotal = await syncPendingReports(API_BASE)
      await updatePendingCount()

      if (syncedTotal > 0) {
        setLastSyncedCount(syncedTotal)
        if (refreshDataLapangan) {
          await refreshDataLapangan().catch(() => {})
        }
        if (showNotif) {
          showNotif(`📡 ${syncedTotal} laporan darurat offline berhasil dikirim ke Server Posko BPBD!`, 'success')
        }
        console.log(`[Offline Sync] ${syncedTotal} laporan berhasil disinkronkan ke server posko`)
      }
    } catch (err) {
      console.error('[Offline Sync] Gagal menyinkronkan data:', err)
    } finally {
      setSyncing(false)
    }
  }, [refreshDataLapangan, showNotif, updatePendingCount])

  useEffect(() => {
    updatePendingCount()
    // Jika saat aplikasi dibuka sedang online dan masih ada antrean tertunda, kirim otomatis
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      syncOfflineReports()
    }

    const handleStorageUpdate = () => {
      updatePendingCount()
    }
    window.addEventListener('salingjaga_data_updated', handleStorageUpdate)
    window.addEventListener('storage', handleStorageUpdate)

    const handleOnline = () => {
      setIsOnline(true)
      setDismissed(false)
      setJustReconnected(true)
      syncOfflineReports()
      setTimeout(() => setJustReconnected(false), 5500)
    }

    const handleOffline = () => {
      setIsOnline(false)
      setDismissed(false)
      setJustReconnected(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('salingjaga_data_updated', handleStorageUpdate)
      window.removeEventListener('storage', handleStorageUpdate)
    }
  }, [syncOfflineReports, updatePendingCount])

  const effectiveOffline = !isOnline || simulatedBlackout

  const toggleSimulateBlackout = () => {
    const nextState = !simulatedBlackout
    setSimulatedBlackout(nextState)
    setDismissed(false)
    if (!nextState) {
      setJustReconnected(true)
      syncOfflineReports()
      setTimeout(() => setJustReconnected(false), 4000)
    }
  }

  if (dismissed && !justReconnected) return null
  if (!effectiveOffline && !justReconnected && pendingQueueCount === 0) return null

  return (
    <div className="salingjaga-offline-container">
      {/* 1. STATE: OFFLINE / BLACKOUT ACTIVE */}
      {effectiveOffline && (
        <div className="offline-floating-pill alert-mode">
          <div className="pill-icon-glow">
            <WifiOff size={18} className="pulse-icon" />
          </div>

          <div className="pill-content">
            <div className="pill-title-row">
              <strong className="pill-headline">
                {simulatedBlackout ? '⚡ Simulasi Blackout Jaringan Aktif' : '⚡ Mode Darurat Offline Aktif'}
              </strong>
              <span className="pwa-cache-badge">PWA Local Cache</span>
            </div>
            <p className="pill-subtext">
              Koneksi internet terputus. Data posko, peta evakuasi, dan radar terakhir tetap dapat diakses di perangkat.
              {pendingQueueCount > 0 && (
                <span className="pending-queue-tag">
                  {' '}• <strong>{pendingQueueCount} laporan</strong> tersimpan di antrean perangkat.
                </span>
              )}
            </p>
          </div>

          <div className="pill-actions">
            {pendingQueueCount > 0 && (
              <button
                type="button"
                className={`btn-sync-offline ${syncing ? 'spinning' : ''}`}
                onClick={syncOfflineReports}
                title="Coba sinkronkan antrean laporan sekarang"
              >
                <RefreshCw size={13} />
                <span>{syncing ? 'Sinkronisasi...' : 'Sinkronkan'}</span>
              </button>
            )}
            <button
              type="button"
              className="btn-pill-dismiss"
              onClick={() => setDismissed(true)}
              aria-label="Tutup notifikasi offline"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 2. STATE: ONLINE WITH PENDING QUEUE (SERVER RETRY AVAILABLE) */}
      {!effectiveOffline && !justReconnected && pendingQueueCount > 0 && (
        <div className="offline-floating-pill alert-mode">
          <div className="pill-icon-glow">
            <HardDriveDownload size={18} />
          </div>
          <div className="pill-content">
            <div className="pill-title-row">
              <strong className="pill-headline">📦 {pendingQueueCount} Laporan Darurat Menunggu Sinkronisasi</strong>
              <span className="pwa-cache-badge">Store & Forward</span>
            </div>
            <p className="pill-subtext">
              Tersimpan aman di memori perangkat (IndexedDB). Klik kirim untuk meneruskan ke Posko BPBD.
            </p>
          </div>
          <div className="pill-actions">
            <button
              type="button"
              className={`btn-sync-offline ${syncing ? 'spinning' : ''}`}
              onClick={syncOfflineReports}
            >
              <RefreshCw size={13} />
              <span>{syncing ? 'Mengirim...' : 'Kirim ke Posko'}</span>
            </button>
            <button
              type="button"
              className="btn-pill-dismiss"
              onClick={() => setDismissed(true)}
              aria-label="Tutup notifikasi"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 3. STATE: JUST RECONNECTED / SYNC SUCCESS */}
      {!effectiveOffline && justReconnected && (
        <div className="offline-floating-pill success-mode">
          <div className="pill-icon-glow success">
            <CheckCircle2 size={18} />
          </div>
          <div className="pill-content">
            <strong className="pill-headline">
              ✓ Koneksi Internet Pulih!{lastSyncedCount > 0 ? ` (${lastSyncedCount} Laporan Terkirim)` : ''}
            </strong>
            <p className="pill-subtext">
              SalingJaga kembali terhubung langsung ke server komando BPBD. Seluruh antrean laporan darurat & data posko tersinkronisasi otomatis.
            </p>
          </div>
          <button
            type="button"
            className="btn-pill-dismiss"
            onClick={() => setJustReconnected(false)}
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
