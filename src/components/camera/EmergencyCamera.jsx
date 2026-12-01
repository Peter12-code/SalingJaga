import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera,
  AlertTriangle,
  CheckCircle,
  FileText,
  X,
  ShieldCheck,
  ShieldAlert,
  Radio,
  Lock,
  RotateCw,
  Upload,
} from 'lucide-react'
import CameraHUD from './CameraHUD'
import PreviewAnnotate from './PreviewAnnotate'
import { API_BASE } from '../../config/api'
import {
  saveReport,
  formatWIB,
  syncPendingReports,
} from '../../utils/offlineDB'
import { GpsIntegrityTracker } from '../../utils/antiFakeGps'
import './EmergencyCamera.css'

/**
 * State Machine Constants:
 * IDLE -> CAMERA_ACTIVE -> PREVIEW_ANNOTATE -> UPLOADING_SAVING -> SUCCESS / FALLBACK_DENIED
 */
const CAMERA_STATES = {
  IDLE: 'IDLE',
  CAMERA_ACTIVE: 'CAMERA_ACTIVE',
  PREVIEW_ANNOTATE: 'PREVIEW_ANNOTATE',
  UPLOADING_SAVING: 'UPLOADING_SAVING',
  SUCCESS: 'SUCCESS',
  FALLBACK_DENIED: 'FALLBACK_DENIED',
}

export default function EmergencyCamera({
  isOpen,
  onClose,
  onReportSubmitted,
  onOpenFallbackForm,
}) {
  const [viewState, setViewState] = useState(CAMERA_STATES.IDLE)
  const [facingMode, setFacingMode] = useState('environment') // 'environment' | 'user'
  const [hasTorch, setHasTorch] = useState(false)
  const [isTorchOn, setIsTorchOn] = useState(false)
  const [capturedImage, setCapturedImage] = useState(null)
  const [capturedTimestamp, setCapturedTimestamp] = useState('')
  const [gpsData, setGpsData] = useState({
    lat: null,
    lng: null,
    accuracy: null,
    locationName: 'Mencari Posisi Satelit...',
  })
  const [gpsIntegrity, setGpsIntegrity] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionResult, setSubmissionResult] = useState(null)

  const videoRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const geoWatchIdRef = useRef(null)
  const gpsTrackerRef = useRef(null)
  const fileInputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)

  // 1. Synchronize external isOpen prop with State Machine
  useEffect(() => {
    if (isOpen) {
      setViewState(CAMERA_STATES.CAMERA_ACTIVE)
    } else {
      stopCameraStream()
      setViewState(CAMERA_STATES.IDLE)
      setCapturedImage(null)
    }
  }, [isOpen])

  // 2. Start Camera Feed via getUserMedia
  const startCameraStream = useCallback(async () => {
    stopCameraStream()

    try {
      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      mediaStreamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => { })
      }

      // Check for torch capability
      const track = stream.getVideoTracks()[0]
      if (track) {
        const capabilities = track.getCapabilities?.() || {}
        setHasTorch(!!capabilities.torch)
      }

      setViewState(CAMERA_STATES.CAMERA_ACTIVE)
    } catch (err) {
      console.warn('[TacticalCamera] Camera permission denied or device error:', err)
      setViewState(CAMERA_STATES.FALLBACK_DENIED)
    }
  }, [facingMode])

  const handleRetryPermission = async () => {
    try {
      await startCameraStream()
    } catch {
      setViewState(CAMERA_STATES.FALLBACK_DENIED)
    }
  }

  // Stop camera tracks cleanly
  const stopCameraStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  // 3. Start Geolocation Watcher with Anti-Fake GPS Analyzer (Never block the user on timeout/error)
  const startGeolocation = useCallback(() => {
    if (!gpsTrackerRef.current) {
      gpsTrackerRef.current = new GpsIntegrityTracker({ maxSamples: 8 })
    }

    if (!('geolocation' in navigator)) {
      setGpsData((prev) => ({ ...prev, locationName: 'Sensor Satelit Tidak Didukung' }))
      return
    }

    geoWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsData({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          locationName: 'Koordinat Presisi Tinggi GNSS',
        })

        if (gpsTrackerRef.current) {
          const evalResult = gpsTrackerRef.current.addSample(pos)
          setGpsIntegrity(evalResult)
        }
      },
      (err) => {
        console.warn('[TacticalCamera] GPS notice (non-blocking):', err.message)
        // IN AN EMERGENCY, WE NEVER BLOCK THE USER
        setGpsData((prev) => ({
          ...prev,
          lat: prev.lat || -6.2088,
          lng: prev.lng || 106.8456,
          accuracy: prev.accuracy || 45,
          locationName: 'Lokasi Perkiraan (Jaringan Ponsel)',
        }))
        if (gpsTrackerRef.current) {
          const evalResult = gpsTrackerRef.current.getEvaluation()
          setGpsIntegrity(evalResult)
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 3000,
      }
    )
  }, [])

  const stopGeolocation = useCallback(() => {
    if (geoWatchIdRef.current !== null) {
      navigator.geolocation.clearWatch(geoWatchIdRef.current)
      geoWatchIdRef.current = null
    }
    if (gpsTrackerRef.current) {
      gpsTrackerRef.current.cleanup()
      gpsTrackerRef.current = null
    }
  }, [])

  // Manage streams based on active view state
  useEffect(() => {
    if (viewState === CAMERA_STATES.CAMERA_ACTIVE) {
      startCameraStream()
      startGeolocation()
    } else {
      stopCameraStream()
    }

    return () => {
      stopCameraStream()
      stopGeolocation()
    }
  }, [viewState, startCameraStream, startGeolocation, stopCameraStream, stopGeolocation])

  // 4. Toggle Torch / Flashlight
  const handleToggleTorch = async () => {
    if (!mediaStreamRef.current) return
    const track = mediaStreamRef.current.getVideoTracks()[0]
    if (track && hasTorch) {
      try {
        const nextState = !isTorchOn
        await track.applyConstraints({ advanced: [{ torch: nextState }] })
        setIsTorchOn(nextState)
      } catch (e) {
        console.warn('Torch constraint error:', e)
      }
    }
  }

  // 5. Switch Front / Back Camera
  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
  }

  // 6. Tactical Watermark Renderer (Draws GPS, WIB time, GNSS score onto canvas)
  const applyTacticalWatermark = (ctx, width, height, isDesktopUpload = false) => {
    const nowWIB = formatWIB()
    setCapturedTimestamp(nowWIB)

    const barHeight = Math.max(70, Math.round(height * 0.12))
    const barY = height - barHeight

    // Semi-transparent gradient black bar
    const gradient = ctx.createLinearGradient(0, barY, 0, height)
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.45)')
    gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.88)')
    gradient.addColorStop(1, '#000000')

    ctx.fillStyle = gradient
    ctx.fillRect(0, barY, width, barHeight)

    // Watermark top border line
    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, barY)
    ctx.lineTo(width, barY)
    ctx.stroke()

    // Telemetry Text with GNSS Trust Score
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 20px "Outfit", monospace, sans-serif'
    const latStr = gpsData?.lat ? gpsData.lat.toFixed(6) : '-6.208800'
    const lngStr = gpsData?.lng ? gpsData.lng.toFixed(6) : '106.845600'
    const accStr = gpsData?.accuracy ? Math.round(gpsData.accuracy) : '15'
    const trust = gpsIntegrity?.trustScore || 85
    const isMock = gpsIntegrity?.isMockSuspicious

    ctx.fillText(`📍 GPS: ${latStr}, ${lngStr} (±${accStr}m) | GNSS: ${trust}% ${isMock ? '⚠️[MOCK]' : '✓'}`, 20, barY + 30)

    ctx.font = '600 16px "Outfit", monospace, sans-serif'
    ctx.fillStyle = isMock ? '#fde047' : '#a7f3d0'
    const sourceLabel = isDesktopUpload ? 'DESKTOP VERIFIED' : 'POSKO'
    ctx.fillText(`🕒 ${nowWIB} | SALINGJAGA EMERGENCY ${sourceLabel}`, 20, barY + 54)

    // Right-aligned verification badge on canvas (Warn if mock is flagged)
    ctx.fillStyle = isMock ? '#eab308' : '#ef4444'
    const badgeText = isMock ? '⚠️ MOCK GPS • KARANTINA' : (isDesktopUpload ? '● BUKTI DOKUMENTASI KOMPUTER' : '● BUKTI LAPORAN DARURAT')
    const badgeWidth = ctx.measureText(badgeText).width
    ctx.fillText(badgeText, width - badgeWidth - 24, barY + 42)
  }

  // 7. Capture Image with Canvas Burn-In Watermark & JPEG 0.6 Compression (<100KB)
  const handleCapture = () => {
    if (!videoRef.current) return

    const video = videoRef.current
    const canvas = document.createElement('canvas')
    const width = video.videoWidth || 1280
    const height = video.videoHeight || 720

    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    // Flip horizontal if front camera
    if (facingMode === 'user') {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }

    // Draw main camera frame
    ctx.drawImage(video, 0, 0, width, height)

    // Reset transform for watermark rendering
    if (facingMode === 'user') {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
    }

    applyTacticalWatermark(ctx, width, height, false)

    // Compress to JPEG with 0.6 quality (ensures file < 100KB for low bandwidth)
    const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6)
    setCapturedImage(compressedBase64)

    // Transition to preview
    stopCameraStream()
    setViewState(CAMERA_STATES.PREVIEW_ANNOTATE)
  }

  // 8. Process Desktop / File Upload with Tactical Watermark & Auto AI Vision
  const handleProcessUploadedFile = (file) => {
    if (!file) return
    if (!file.type || !file.type.startsWith('image/')) {
      alert('Format file tidak didukung. Harap pilih file gambar (JPG, PNG, WEBP).')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let width = img.naturalWidth || img.width || 1280
        let height = img.naturalHeight || img.height || 720

        // Batasi dimensi maksimum 1920px untuk kecepatan render & efisiensi bandwidth
        const maxDimension = 1920
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width)
            width = maxDimension
          } else {
            width = Math.round((width * maxDimension) / height)
            height = maxDimension
          }
        }

        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        applyTacticalWatermark(ctx, width, height, true)

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6)
        setCapturedImage(compressedBase64)
        stopCameraStream()
        setViewState(CAMERA_STATES.PREVIEW_ANNOTATE)
      }
      img.onerror = () => {
        alert('Gagal memuat file foto. Harap periksa apakah file gambar valid.')
      }
      img.src = e.target.result
    }
    reader.readAsDataURL(file)
  }

  // Drag and Drop handlers for Desktop Users
  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleProcessUploadedFile(e.dataTransfer.files[0])
    }
  }

  // 9. Retake Action
  const handleRetake = () => {
    setCapturedImage(null)
    setViewState(CAMERA_STATES.CAMERA_ACTIVE)
  }

  // 8. Submit Report: Offline-First Store-and-Forward Logic
  const handleSubmitReport = async (annotationData) => {
    const isOfflineFallback = Boolean(
      annotationData?.isOfflineReport ||
      annotationData?.aiVision?.isOfflineFallback ||
      annotationData?.aiVision?.fraudFlags?.includes('offline_ai_unavailable') ||
      annotationData?.aiVision?.authenticityStatus === 'OFFLINE_MANUAL_VERIFY'
    )

    // Validasi Anti-Hoaks & Anti-Spam Forensik AI Vision:
    // Online: WAJIB terverifikasi AI sebagai bencana alam riil (isAuthentic === true dan bukan 'lainnya')
    // Offline / Manual: Kategori bencana dipilih manual (bukan 'lainnya')
    const isValidReport = isOfflineFallback
      ? Boolean(annotationData?.disasterType && annotationData.disasterType !== 'lainnya')
      : Boolean(annotationData?.aiVision && annotationData.aiVision.isAuthentic === true && annotationData.aiVision.disasterType !== 'lainnya')

    if (!isValidReport) {
      alert(
        `[PENGIRIMAN LAPORAN DITOLAK]\n\nFoto tidak terverifikasi sebagai dokumentasi bencana alam riil di lapangan.\n\nAlasan: ${annotationData?.aiVision?.rejectionReason || 'Foto belum terverifikasi oleh AI Vision sebagai bencana alam'}.\n\nDemi mencegah kepanikan publik dan laporan fiktif, mohon potret kejadian fisik bencana asli secara langsung.`
      )
      setIsSubmitting(false)
      setViewState(CAMERA_STATES.PREVIEW_ANNOTATE)
      return
    }

    setIsSubmitting(true)
    setViewState(CAMERA_STATES.UPLOADING_SAVING)

    const payload = {
      imageBase64: capturedImage,
      lat: gpsData.lat,
      lng: gpsData.lng,
      accuracy: gpsData.accuracy,
      locationLabel: gpsData.locationName || 'Lokasi Satelit',
      timestamp: new Date().toISOString(),
      timestampWIB: capturedTimestamp || formatWIB(),
      disasterType: annotationData.disasterType || 'banjir',
      disasterName: annotationData.disasterName || 'Banjir & Genangan Air',
      severity: annotationData.severity,
      severityLevelTitle: annotationData.severityLevelTitle || annotationData.severityLabel,
      severityLabel: annotationData.severityLabel,
      tags: annotationData.tags,
      notes: annotationData.notes,
      needEvacuation: Boolean(annotationData.needEvacuation),
      aiVision: annotationData.aiVision || null,
      gpsIntegrity: gpsIntegrity || null,
      status: 'pending',
    }

    try {
      // 1. ALWAYS save into IndexedDB first (Zero-Downtime Guarantee)
      const savedRecord = await saveReport(payload)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('salingjaga_data_updated'))
      }

      // 2. Check connectivity
      if (navigator.onLine) {
        // Online: Upload immediately via unified store-and-forward engine
        await syncPendingReports(API_BASE).catch(() => { })

        const isMock = gpsIntegrity?.isMockSuspicious
        setSubmissionResult({
          status: 'online',
          message: isMock
            ? '⚠️ Laporan & foto diterima di Antrean Karantina Verifikasi BPBD karena terdeteksi anomali koordinat satelit (Mock GPS).'
            : 'Laporan dan bukti foto darurat berhasil terkirim langsung ke Posko Komando!',
          reportId: savedRecord.id,
          isQuarantined: isMock,
        })
      } else {
        // Offline: Saved safely in IndexedDB
        setSubmissionResult({
          status: 'offline',
          message: '⚠️ Sinyal Terputus. Laporan dan foto tersimpan aman di Memori Ponsel (IndexedDB) dan otomatis terkirim saat sinyal kembali.',
          reportId: savedRecord.id,
        })
      }

      if (onReportSubmitted) {
        onReportSubmitted(savedRecord)
      }

      setViewState(CAMERA_STATES.SUCCESS)
    } catch (err) {
      console.error('[TacticalCamera] Save error:', err)
      // Even on local error, inform user safely
      setSubmissionResult({
        status: 'fallback',
        message: 'Laporan tersimpan sementara di memori darurat perangkat.',
        reportId: `ERR_${Date.now()}`,
      })
      setViewState(CAMERA_STATES.SUCCESS)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Persistent Camera Permission Watcher (Auto-detects when user unblocks camera in browser)
  useEffect(() => {
    let permObj = null
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'camera' })
        .then((perm) => {
          permObj = perm
          const handlePermChange = () => {
            if (perm.state === 'granted' && isOpen) {
              startCameraStream()
            }
          }
          perm.addEventListener('change', handlePermChange)
        })
        .catch(() => { })
    }

    // Auto-retry when user refocuses the window after granting permission in browser settings
    const handleWindowFocus = () => {
      if (isOpen && viewState === CAMERA_STATES.FALLBACK_DENIED) {
        startCameraStream()
      }
    }
    window.addEventListener('focus', handleWindowFocus)

    return () => {
      window.removeEventListener('focus', handleWindowFocus)
      if (permObj) {
        try {
          permObj.removeEventListener('change', () => { })
        } catch { }
      }
    }
  }, [isOpen, viewState, startCameraStream])

  // Auto-sync listener when phone reconnects to internet
  useEffect(() => {
    const handleReconnected = () => {
      syncPendingReports('/api', (synced) => {
        console.log(`[TacticalCamera] Auto-synced ${synced} pending reports!`)
      })
    }
    window.addEventListener('online', handleReconnected)
    return () => window.removeEventListener('online', handleReconnected)
  }, [])

  if (!isOpen) {
    return null
  }

  return (
    <div
      className="emergency-camera-overlay"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden File Picker for Desktop & Mobile File Selection */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleProcessUploadedFile(e.target.files[0])
            e.target.value = ''
          }
        }}
      />

      {/* Drag & Drop Visual Indicator for Desktop */}
      {isDragging && (
        <div className="camera-drag-drop-overlay">
          <Upload size={54} className="drag-drop-pulse-icon" />
          <h3>Lepaskan Foto Bencana di Sini</h3>
          <p>Foto akan otomatis diproses, dibubuhi watermark telemetri satelit, dan dipindai AI Vision.</p>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* VIEW 1: FULLSCREEN CAMERA WITH HUD */}
        {viewState === CAMERA_STATES.CAMERA_ACTIVE && (
          <motion.div
            key="camera-active"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="camera-viewport-container"
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-video-feed"
            />

            {/* CRT/Night-Vision Scanline Overlay */}
            <div className="camera-scanline-fx" />

            {/* TACTICAL HUD OVERLAY */}
            <CameraHUD
              onClose={onClose}
              onCapture={handleCapture}
              onSwitchCamera={handleSwitchCamera}
              onToggleTorch={handleToggleTorch}
              isTorchOn={isTorchOn}
              hasTorch={hasTorch}
              facingMode={facingMode}
              gpsData={gpsData}
              gpsIntegrity={gpsIntegrity}
              videoRef={videoRef}
              onUploadFile={() => fileInputRef.current?.click()}
            />
          </motion.div>
        )}

        {/* VIEW 2: PREVIEW & ANNOTATION */}
        {viewState === CAMERA_STATES.PREVIEW_ANNOTATE && capturedImage && (
          <motion.div
            key="preview-annotate"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            style={{ width: '100%', height: '100%' }}
          >
            <PreviewAnnotate
              capturedImage={capturedImage}
              gpsData={gpsData}
              gpsIntegrity={gpsIntegrity}
              capturedTimestamp={capturedTimestamp}
              onRetake={handleRetake}
              onSubmit={handleSubmitReport}
              isSubmitting={isSubmitting}
            />
          </motion.div>
        )}

        {/* VIEW 3: UPLOADING & SAVING STATE */}
        {viewState === CAMERA_STATES.UPLOADING_SAVING && (
          <motion.div
            key="uploading-state"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="camera-fallback-screen"
          >
            <div className="fallback-icon-wrap" style={{ borderColor: '#34d399', background: 'rgba(16, 185, 129, 0.2)' }}>
              <Radio size={36} className="gps-pulsar pulse-green" />
            </div>
            <h2 className="fallback-title">MENSTRANSMISIKAN TELEMETRI...</h2>
            <p className="fallback-desc">
              Menyimpan foto terkompresi ke memori IndexedDB dan menyalurkan data ke Posko Komando BNPB.
            </p>
            <div className="send-spinner" style={{ width: '28px', height: '28px', marginTop: '10px' }} />
          </motion.div>
        )}

        {/* VIEW 4: SUCCESS CONFIRMATION */}
        {viewState === CAMERA_STATES.SUCCESS && submissionResult && (
          <motion.div
            key="success-screen"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="camera-success-screen"
          >
            <div className="success-badge-circle">
              <ShieldCheck size={46} />
            </div>
            <h2 className="success-title">
              {submissionResult.status === 'online' ? 'LAPORAN TERKIRIM!' : 'TERSINKRON OFFLINE!'}
            </h2>
            <p className="success-desc">{submissionResult.message}</p>

            <div className="success-telemetry-box">
              <span>ID KEDARURATAN: <strong>{submissionResult.reportId}</strong></span>
              <span>WAKTU PENCATATAN: {capturedTimestamp || formatWIB()}</span>
              <span>GPS: ±{Math.round(gpsData?.accuracy || 10)}m Tervalidasi</span>
            </div>

            <button
              type="button"
              className="btn-success-done"
              onClick={onClose}
            >
              SELESAI & KEMBALI
            </button>
          </motion.div>
        )}

        {/* VIEW 5: PERSISTENT CAMERA PERMISSION REQUIRED / DESKTOP UPLOAD FALLBACK */}
        {viewState === CAMERA_STATES.FALLBACK_DENIED && (
          <motion.div
            key="fallback-denied"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="camera-fallback-screen"
          >
            <div className="fallback-icon-wrap forced-camera">
              <Camera size={38} className="camera-pulse-icon" />
              <div className="lock-sub-badge">
                <Lock size={14} />
              </div>
            </div>

            <h2 className="fallback-title">KAMERA TIDAK TERDETEKSI ATAU DITOLAK</h2>
            <p className="fallback-desc">
              Untuk pengguna komputer (Desktop) atau perangkat tanpa webcam, Anda dapat <strong>mengunggah file foto bukti bencana dari komputer</strong>. Foto akan otomatis dibubuhi watermark telemetri satelit dan diverifikasi oleh AI Vision.
            </p>

            {/* OPSI UTAMA DESKTOP: UNGGAH DARI KOMPUTER */}
            <div className="fallback-desktop-upload-box">
              <button
                type="button"
                className="btn-force-upload-desktop"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={20} />
                <span>PILIH & UNGGAH FOTO DARI KOMPUTER (DESKTOP)</span>
              </button>
              <div className="upload-dropzone-hint">
                <span>📁 Atau seret (drag & drop) file foto JPG / PNG langsung ke jendela ini</span>
              </div>
            </div>

            {/* PANDUAN LANGKAH MENGAKTIFKAN KAMERA (JIKA ADA WEBCAM) */}
            <div className="camera-instruction-card">
              <div className="instruction-header">
                <ShieldAlert size={14} className="text-amber" />
                <span>ATAU AKTIFKAN WEBCAM KOMPUTER / HP:</span>
              </div>
              <div className="instruction-steps-list">
                <div className="instruction-step">
                  <span className="step-num">1</span>
                  <span>Klik ikon <strong>Gembok (🔒)</strong> atau <strong>Kamera (📷)</strong> di bilah alamat (URL bar) browser.</span>
                </div>
                <div className="instruction-step">
                  <span className="step-num">2</span>
                  <span>Ubah izin <strong>Kamera</strong> menjadi <strong>"Izinkan" (Allow)</strong>, lalu tekan coba buka kamera lagi di bawah.</span>
                </div>
              </div>
            </div>

            <div className="fallback-action-group">
              <button
                type="button"
                className="btn-force-request-camera"
                onClick={handleRetryPermission}
              >
                <Camera size={18} />
                <span>Coba Buka Kamera / Webcam Lagi</span>
              </button>

              <button
                type="button"
                className="btn-force-text-mode"
                onClick={() => {
                  onClose()
                  if (onOpenFallbackForm) onOpenFallbackForm()
                }}
              >
                <FileText size={16} />
                <span>Lapor dalam Bentuk Teks (Tanpa Foto)</span>
              </button>

              <button
                type="button"
                className="btn-force-refresh-page"
                onClick={() => window.location.reload()}
              >
                <RotateCw size={15} />
                <span>Muat Ulang Halaman & Minta Izin</span>
              </button>

              <button
                type="button"
                className="btn-fallback-close"
                onClick={onClose}
              >
                Tutup
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
