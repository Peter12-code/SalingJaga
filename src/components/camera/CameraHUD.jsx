import { useState, useEffect } from 'react'
import {
  X,
  Camera,
  SwitchCamera,
  Zap,
  ZapOff,
  Crosshair,
  Compass,
  Radio,
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  Navigation,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'

export default function CameraHUD({
  onClose,
  onCapture,
  onSwitchCamera,
  onToggleTorch,
  isTorchOn,
  hasTorch,
  facingMode,
  gpsData,
  gpsIntegrity,
  videoRef,
  onUploadFile,
}) {
  const [currentTime, setCurrentTime] = useState('')
  const [currentDate, setCurrentDate] = useState('')
  const [batteryLevel, setBatteryLevel] = useState(null)
  const [isCharging, setIsCharging] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [isCapturing, setIsCapturing] = useState(false)

  // 1. Live Tactical Clock & Date (HH:MM:SS WIB)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date()
      const pad = (n) => String(n).padStart(2, '0')
      const hours = pad(now.getHours())
      const minutes = pad(now.getMinutes())
      const seconds = pad(now.getSeconds())
      setCurrentTime(`${hours}:${minutes}:${seconds} WIB`)

      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOP', 'DES']
      const day = pad(now.getDate())
      const month = months[now.getMonth()]
      const year = now.getFullYear()
      setCurrentDate(`${day} ${month} ${year}`)
    }

    updateTime()
    const interval = setInterval(updateTime, 1000)
    return () => clearInterval(interval)
  }, [])

  // 2. Battery Status via navigator.getBattery() with safe fallback
  useEffect(() => {
    let batteryObj = null

    if ('getBattery' in navigator) {
      navigator
        .getBattery()
        .then((battery) => {
          batteryObj = battery
          const updateBattery = () => {
            setBatteryLevel(Math.round(battery.level * 100))
            setIsCharging(battery.charging)
          }
          updateBattery()
          battery.addEventListener('levelchange', updateBattery)
          battery.addEventListener('chargingchange', updateBattery)
        })
        .catch(() => {
          setBatteryLevel(null)
        })
    }

    return () => {
      if (batteryObj) {
        try {
          batteryObj.removeEventListener('levelchange', () => {})
          batteryObj.removeEventListener('chargingchange', () => {})
        } catch {
          // Ignore
        }
      }
    }
  }, [])

  // 3. Online/Offline Network Status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleCaptureClick = () => {
    if (isCapturing) return
    setIsCapturing(true)

    // Trigger haptic vibration if supported (Tactical panic-proof confirmation)
    if (navigator.vibrate) {
      try {
        navigator.vibrate([35, 40, 60])
      } catch {
        // Safe catch
      }
    }

    onCapture()
    setTimeout(() => setIsCapturing(false), 600)
  }

  // Determine GPS Lock status
  const isGpsLocked = gpsData && gpsData.lat !== null && gpsData.accuracy !== null && gpsData.accuracy <= 50
  const isGpsSearching = !gpsData || gpsData.lat === null

  return (
    <div className="tactical-hud-overlay" role="dialog" aria-modal="true" aria-label="Kamera Darurat Taktis">
      {/* 1. TOP TACTICAL TELEMETRY STRIP */}
      <header className="hud-top-bar">
        {/* Left: Clock + Date + Recording Beacon */}
        <div className="hud-telemetry-left">
          <div className="hud-rec-badge">
            <span className="hud-rec-dot" />
            <span className="hud-rec-label">REC • LIVE</span>
          </div>
          <div className="hud-time-block">
            <span className="hud-live-clock">{currentTime || '00:00:00 WIB'}</span>
            <span className="hud-live-date">{currentDate}</span>
          </div>
        </div>

        {/* Right: Power + Network + Close Action */}
        <div className="hud-telemetry-right">
          {/* Signal status */}
          <div className={`hud-chip hud-signal ${isOnline ? 'online' : 'offline'}`} title={isOnline ? 'Koneksi Satelit Aktif' : 'Moda Radio Offline Aktif'}>
            {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
            <span>{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </div>

          {/* Battery Status */}
          <div className="hud-chip hud-battery" title="Kapasitas Daya Baterai">
            {isCharging ? (
              <BatteryCharging size={14} className="hud-battery-charging" />
            ) : (
              <Battery size={14} />
            )}
            <span>{batteryLevel !== null ? `${batteryLevel}%` : '⚡ SIAGA'}</span>
          </div>

          {/* Emergency Torch toggle if available */}
          {hasTorch && (
            <button
              type="button"
              className={`hud-icon-btn ${isTorchOn ? 'active' : ''}`}
              onClick={onToggleTorch}
              title={isTorchOn ? 'Matikan Senter' : 'Nyalakan Senter Darurat'}
              aria-label="Tombol Senter"
            >
              {isTorchOn ? <Zap size={18} /> : <ZapOff size={18} />}
            </button>
          )}

          {/* Close Button */}
          <button
            type="button"
            className="hud-close-btn"
            onClick={onClose}
            aria-label="Tutup Kamera Darurat"
            title="Keluar dari Kamera Darurat"
          >
            <X size={20} />
          </button>
        </div>
      </header>

      {/* 2. CENTER TACTICAL RETICLE & CROSSHAIR */}
      <div className="hud-crosshair-container" pointer-events="none">
        {/* Reticle Corner Brackets */}
        <div className="hud-reticle-corner corner-tl" />
        <div className="hud-reticle-corner corner-tr" />
        <div className="hud-reticle-corner corner-bl" />
        <div className="hud-reticle-corner corner-br" />

        {/* Central Tactical Crosshair */}
        <div className="hud-reticle-center">
          <div className="reticle-line-h" />
          <div className="reticle-line-v" />
          <div className="reticle-ring" />
        </div>

        {/* Tactical Framing Guidance */}
        <div className="hud-target-guidance">
          <span className="guidance-bracket">[</span>
          <span className="guidance-text">BIDIK TITIK KEDARURATAN / BENCANA ALAM</span>
          <span className="guidance-bracket">]</span>
        </div>
      </div>

      {/* 3. BOTTOM TELEMETRY STRIP (GPS SATELLITE RADAR) */}
      <div className="hud-bottom-telemetry">
        <div className={`hud-gps-card ${isGpsLocked ? 'locked' : isGpsSearching ? 'searching' : 'warning'} ${gpsIntegrity?.isMockSuspicious ? 'mock-flagged' : ''}`}>
          <div className="gps-card-header">
            <Radio size={14} className={`gps-pulsar ${isGpsLocked ? 'pulse-green' : 'pulse-amber'}`} />
            <span className="gps-status-title">
              {isGpsLocked
                ? `TELEMETRI GPS TERKUNCI (±${Math.round(gpsData.accuracy)}m)`
                : isGpsSearching
                ? 'MENCARI SINYAL SATELIT GPS...'
                : `AKURASI RENDAH (±${Math.round(gpsData?.accuracy || 99)}m)`}
            </span>

            {/* ANTI-FAKE GPS TELEMETRY BADGE */}
            {gpsIntegrity && (
              <span className={`hud-integrity-pill ${gpsIntegrity.isMockSuspicious ? 'mock-alert' : gpsIntegrity.trustScore >= 80 ? 'trusted' : 'caution'}`}>
                {gpsIntegrity.isMockSuspicious ? (
                  <>
                    <AlertTriangle size={11} /> MOCK ALERT ({gpsIntegrity.trustScore}%)
                  </>
                ) : (
                  <>
                    <ShieldCheck size={11} /> GNSS {gpsIntegrity.trustScore}%
                  </>
                )}
              </span>
            )}
          </div>

          <div className="gps-coords-display">
            {gpsData && gpsData.lat !== null && gpsData.lng !== null ? (
              <span className="coords-mono">
                LAT: <strong>{gpsData.lat.toFixed(6)}°</strong> &nbsp;|&nbsp; LNG: <strong>{gpsData.lng.toFixed(6)}°</strong>
              </span>
            ) : (
              <span className="coords-fallback">
                📍 Menghubungkan ke sensor GNSS / Satelit Cuaca...
              </span>
            )}
          </div>

          {/* WARNING MESSAGE IF MOCK GPS DETECTED */}
          {gpsIntegrity?.isMockSuspicious && (
            <div className="hud-mock-alert-msg">
              <AlertTriangle size={12} />
              <span>{gpsIntegrity.reasons?.[0] || 'Koordinat statis tanpa variasi satelit (Indikasi Mock Location)'}</span>
            </div>
          )}

          {gpsData?.locationName && (
            <div className="gps-location-name">
              <Navigation size={11} />
              <span>{gpsData.locationName}</span>
            </div>
          )}
        </div>
      </div>

      {/* 4. BOTTOM ACTION CONTROL DECK */}
      <footer className="hud-action-deck">
        {/* Left Dummy Space for Optical Balance */}
        <div className="deck-col deck-left">
          <div className="hud-mode-pill">
            <Compass size={13} />
            <span>AR WATERMARK</span>
          </div>
        </div>

        {/* Massive 80px x 80px Red Capture Trigger */}
        <div className="deck-col deck-center">
          <button
            type="button"
            className={`hud-massive-capture-btn ${isCapturing ? 'capturing' : ''}`}
            onClick={handleCaptureClick}
            aria-label="Ambil Foto Darurat"
            title="Tekan untuk mengambil foto darurat seketika"
          >
            <span className="capture-outer-beacon" />
            <div className="capture-inner-circle">
              <Camera size={30} className="capture-camera-icon" />
            </div>
          </button>
        </div>

        {/* Right Camera Flip Switcher */}
        <div className="deck-col deck-right">
          <button
            type="button"
            className="hud-switch-camera-btn"
            onClick={onSwitchCamera}
            aria-label="Ganti Kamera Depan/Belakang"
            title={`Ganti ke kamera ${facingMode === 'environment' ? 'Depan' : 'Belakang'}`}
          >
            <SwitchCamera size={22} />
            <span className="switch-label">{facingMode === 'environment' ? 'BELAKANG' : 'DEPAN'}</span>
          </button>
        </div>
      </footer>
    </div>
  )
}
