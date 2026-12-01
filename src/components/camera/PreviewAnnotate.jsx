import { useState, useEffect } from 'react'
import {
  RotateCcw,
  Send,
  MapPin,
  Clock,
  ShieldAlert,
  Waves,
  Activity,
  Flame,
  Wind,
  CheckCircle2,
  AlertTriangle,
  Users,
  LifeBuoy,
  Sparkles,
  Bot,
  Scan,
  Check,
  RefreshCw,
  Ban,
  Maximize2,
  X,
} from 'lucide-react'
import { formatWIB } from '../../utils/offlineDB'
import { analyzeDisasterImage } from '../../utils/aiVisionDetector'
import { MULTI_DISASTER_PRESETS } from './disasterPresets'

export default function PreviewAnnotate({
  capturedImage,
  gpsData,
  gpsIntegrity,
  capturedTimestamp,
  onRetake,
  onSubmit,
  isSubmitting,
}) {
  const [disasterType, setDisasterType] = useState('banjir')
  const [severity, setSeverity] = useState(2) // 1, 2, or 3
  const [selectedTags, setSelectedTags] = useState([])
  const [note, setNote] = useState('')
  const [isUrgentEvac, setIsUrgentEvac] = useState(false)

  // AI Multimodal Vision States
  const [isScanningAI, setIsScanningAI] = useState(false)
  const [aiDetectionResult, setAiDetectionResult] = useState(null)
  const [aiScanApplied, setAiScanApplied] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [isFullscreenPhoto, setIsFullscreenPhoto] = useState(false)

  // Deteksi apakah sedang dalam mode offline darurat / AI tidak terjangkau
  const isOfflineMode = Boolean(
    aiDetectionResult?.isOfflineFallback ||
    aiDetectionResult?.fraudFlags?.includes('offline_ai_unavailable') ||
    aiDetectionResult?.authenticityStatus === 'OFFLINE_MANUAL_VERIFY'
  )

  // Status valid untuk dikirim:
  // 1. Online: AI Vision berhasil memverifikasi foto bencana alam asli (isAuthentic === true & bukan kategori lainnya)
  // 2. Offline / Manual: Berada dalam mode offline darurat DAN pelapor sudah memilih kategori bencana yang valid secara manual
  const isDisasterValid = Boolean(
    (aiDetectionResult?.isAuthentic === true &&
      aiDetectionResult.disasterType &&
      aiDetectionResult.disasterType !== 'lainnya' &&
      MULTI_DISASTER_PRESETS[aiDetectionResult.disasterType]) ||
    (isOfflineMode && disasterType && disasterType !== 'lainnya' && MULTI_DISASTER_PRESETS[disasterType])
  )

  // Benar-benar DITOLAK (BUKAN BENCANA / HOAX / SCREEN RECAPTURE / LOGO) hanya jika BUKAN mode offline
  // dan AI secara eksplisit memvonis isAuthentic === false
  const isDisasterRejected = Boolean(
    aiDetectionResult && !isOfflineMode && aiDetectionResult.isAuthentic === false
  )

  const currentPreset = MULTI_DISASTER_PRESETS[disasterType] || MULTI_DISASTER_PRESETS.banjir
  const currentSeverity = currentPreset.levels[severity] || currentPreset.levels[2]

  // Otomatis Pindai Citra dengan AI Multimodal Vision saat foto diambil
  useEffect(() => {
    let isMounted = true
    if (!capturedImage) return

    const triggerVisionAnalysis = async () => {
      setIsScanningAI(true)
      setAiError(null)
      try {
        const result = await analyzeDisasterImage(capturedImage, {
          disasterHint: '',
          location: gpsData?.lat ? `${gpsData.lat.toFixed(4)}, ${gpsData.lng.toFixed(4)}` : '',
        })

        if (!isMounted) return
        setAiDetectionResult(result)

        // Otomatis terapkan hasil prediksi AI jika kategori valid
        if (result && result.disasterType && MULTI_DISASTER_PRESETS[result.disasterType]) {
          if (result.isAuthentic === false) {
            // Citra terindikasi palsu / layar HP / lukisan / tidak valid: JANGAN auto-set bencana darurat!
            setSeverity(1)
            if (result.rejectionReason) {
              setNote(`[VERIFIKASI INTEGRITAS GAGAL] ${result.rejectionReason}`)
            }
          } else {
            setDisasterType(result.disasterType)

            if (result.severity && [1, 2, 3].includes(Number(result.severity))) {
              setSeverity(Number(result.severity))
            }

            if (Array.isArray(result.tags) && result.tags.length > 0) {
              const validTagIds = MULTI_DISASTER_PRESETS[result.disasterType].tags.map((t) => t.id)
              const matchedTags = result.tags.filter((t) => validTagIds.includes(t))
              if (matchedTags.length > 0) {
                setSelectedTags(matchedTags)
              }
            }

            if (result.summary && (!note || note.trim() === '')) {
              setNote(result.summary)
            }
          }

          setAiScanApplied(true)
        }
      } catch (err) {
        if (!isMounted) return
        console.warn('[PreviewAnnotate] AI Vision Scan failed:', err.message)
        setAiError(err.message)
      } finally {
        if (isMounted) setIsScanningAI(false)
      }
    }

    triggerVisionAnalysis()

    return () => {
      isMounted = false
    }
  }, [capturedImage])

  const toggleTag = (tagId) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  const handleSelectDisasterType = (typeKey) => {
    setDisasterType(typeKey)
    setSelectedTags([]) // reset tags when disaster category changes
  }

  const handleSend = () => {
    if (isScanningAI) {
      alert('Mohon tunggu sejenak, AI Vision BNPB sedang memverifikasi citra foto...')
      return
    }

    if (!isDisasterValid) {
      alert(
        `[PENGIRIMAN DIKUNCI]\n\nLaporan TIDAK DAPAT DIKIRIM karena foto tidak terverifikasi sebagai bencana alam yang valid.\n\nAlasan: ${aiDetectionResult?.rejectionReason || 'Foto bukan dokumentasi bencana alam di lapangan'}.\n\nSistem SalingJaga menolak pengiriman laporan palsu / bukan bencana.`
      )
      return
    }

    onSubmit({
      disasterType,
      disasterName: currentPreset.name,
      severity: Number(severity),
      severityLevelTitle: currentSeverity.title,
      severityLabel: `${currentSeverity.title} (${currentSeverity.range})`,
      tags: selectedTags,
      notes: note,
      needEvacuation: isUrgentEvac,
      aiVision: aiDetectionResult || null,
      isOfflineReport: isOfflineMode,
    })
  }

  return (
    <div className="preview-annotate-container" role="region" aria-label="Pratinjau Foto dan Kategori Bencana">
      {/* 1. SCROLLABLE CONTENT BODY */}
      <div className="preview-scroll-body">
        {/* PHOTO VIEWFINDER DENGAN PRATINJAU FULL (TIDAK TERPOTONG) */}
        <div className="preview-image-wrapper">
          <div
            className="preview-photo-container"
            onClick={() => setIsFullscreenPhoto(true)}
            title="Klik foto untuk melihat dalam resolusi penuh"
          >
            <img
              src={capturedImage}
              alt="Foto Kejadian Bencana Tervalidasi"
              className="preview-photo"
            />

            {/* AI VISION SCANNING LASER OVERLAY */}
            {isScanningAI && (
              <div className="preview-ai-scanning-overlay">
                <div className="ai-scan-laser-line" />
                <div className="ai-scanning-badge">
                  <Sparkles size={14} className="sparkle-pulse" />
                  <span>AI VISION MENGANALISIS CITRA BENCANA...</span>
                </div>
              </div>
            )}

            {/* Tactical Overlay Badges & Zoom Trigger */}
            <div className="preview-hud-stamp-group">
              <div className="preview-hud-stamp">
                <span className="stamp-beacon" />
                <span>TERVERIFIKASI SATELIT</span>
              </div>
              <button
                type="button"
                className="btn-preview-zoom"
                onClick={(e) => {
                  e.stopPropagation()
                  setIsFullscreenPhoto(true)
                }}
                title="Buka foto layar penuh"
                aria-label="Buka foto layar penuh"
              >
                <Maximize2 size={13} />
                <span>Perbesar</span>
              </button>
            </div>
          </div>

          {/* MANDATORY AUTO-WATERMARK STRIP (DITEMPATKAN DI BAWAH FOTO TANPA MENUTUPI OBJEK) */}
          <div className="burnin-watermark-bar">
            <div className="watermark-telemetry-row">
              <span className="watermark-item coords">
                <MapPin size={12} className="wm-icon" />
                {gpsData?.lat && gpsData?.lng
                  ? `📍 [${gpsData.lat.toFixed(5)}, ${gpsData.lng.toFixed(5)}] ±${Math.round(gpsData.accuracy || 10)}m`
                  : '📍 [Koordinat Manual Sensor]'}
              </span>
              <span className="watermark-item time">
                <Clock size={12} className="wm-icon" />
                {capturedTimestamp || formatWIB()}
              </span>
            </div>
            <div className="watermark-signature-row">
              <span className="wm-agency">SALINGJAGA • {currentPreset.name.toUpperCase()}</span>
              <span className="wm-hash">LEVEL: {currentSeverity.title.toUpperCase()}</span>
            </div>
          </div>
        </div>

        {/* AI VISION DETECTION CARD (Deep Multimodal Assessment) */}
        {aiDetectionResult && (
          <div className={`preview-ai-vision-card ${aiDetectionResult.isOfflineFallback ? 'source-offline' : 'source-gemini'} ${aiDetectionResult.isAuthentic === false ? 'anti-spoof-warning' : ''}`}>
            {aiDetectionResult.isAuthentic === false && !isOfflineMode && (
              <div className="ai-vision-spoof-alert-box">
                <div className="spoof-alert-head">
                  <ShieldAlert size={18} className="text-amber-400" />
                  <strong>PERINGATAN INTEGRITAS: CITRA TERINDIKASI TIDAK VALID / PALSU</strong>
                </div>
                <p className="spoof-alert-desc">
                  {aiDetectionResult.rejectionReason || 'Terdeteksi foto dari layar HP/monitor, lukisan, foto gelap/buram, atau gambar di luar konteks bencana.'}
                </p>
                {aiDetectionResult.fraudFlags && aiDetectionResult.fraudFlags.length > 0 && (
                  <div className="spoof-flags-row">
                    <span className="flags-label">Anomali Terdeteksi:</span>
                    {aiDetectionResult.fraudFlags.map((flag, idx) => (
                      <span key={idx} className="spoof-flag-chip">⚠️ {flag}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {isOfflineMode && (
              <div className="ai-vision-offline-notice-box" style={{
                background: 'rgba(234, 179, 8, 0.12)',
                border: '1.5px solid #eab308',
                borderRadius: '10px',
                padding: '10px 14px',
                margin: '10px 12px 14px 12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#facc15', fontWeight: 700, fontSize: '0.88rem' }}>
                  <span>⚠️</span>
                  <span>MODE DARURAT LAPANGAN (OFFLINE / VERIFIKASI MANUAL)</span>
                </div>
                <p style={{ margin: '6px 0 0 0', fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                  Koneksi ke server AI Vision sedang offline. Sistem mengizinkan pelaporan darurat: silakan pilih kategori & tingkat keparahan bencana di bawah secara manual. Laporan akan ditandai untuk diverifikasi langsung oleh petugas posko.
                </p>
              </div>
            )}

            <div className="ai-vision-card-header">
              <div className="ai-vision-title-wrap">
                <div className="ai-vision-icon-ring">
                  <Bot size={17} />
                </div>
                <div>
                  <span className="ai-vision-kicker">DETEKSI CITRA AI MULTIMODAL</span>
                  <h4 className="ai-vision-heading">
                    {aiDetectionResult.disasterName}
                  </h4>
                </div>
              </div>
              <div className="ai-vision-confidence-badge">
                <Sparkles size={12} />
                <span>{aiDetectionResult.confidence}% Akurasi</span>
              </div>
            </div>

            {/* Visual Indicators detected by AI */}
            {aiDetectionResult.visualIndicators && aiDetectionResult.visualIndicators.length > 0 && (
              <div className="ai-vision-indicators-box">
                <span className="indicators-label">Bukti Visual Terdeteksi:</span>
                <ul className="indicators-list">
                  {aiDetectionResult.visualIndicators.map((item, idx) => (
                    <li key={idx}>
                      <span className="bullet-dot" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* AI Action Guidance */}
            {aiDetectionResult.emergencyRecommendation && (
              <div className="ai-vision-guidance-pill">
                <strong>💡 Rekomendasi Awal:</strong> {aiDetectionResult.emergencyRecommendation}
              </div>
            )}

            <div className="ai-vision-footer-status">
              <span className="ai-engine-source">
                🤖 {aiDetectionResult.source}
              </span>
              <span className="ai-applied-tag">
                ✓ Parameter Level & Kategori Disesuaikan Otomatis
              </span>
            </div>
          </div>
        )}

        {/* ANTI-FAKE GPS TACTICAL INTEGRITY BANNER */}
        {gpsIntegrity && (
          <div className={`preview-integrity-card ${gpsIntegrity.isMockSuspicious ? 'integrity-warning' : 'integrity-verified'}`}>
            <div className="integrity-card-header">
              {gpsIntegrity.isMockSuspicious ? (
                <AlertTriangle size={18} className="integrity-icon-warning" />
              ) : (
                <ShieldAlert size={18} className="integrity-icon-verified" />
              )}
              <div className="integrity-title-block">
                <span className="integrity-title">
                  {gpsIntegrity.isMockSuspicious ? 'Indikasi Mock Location / Fake GPS' : 'Integritas GNSS Satelit Asli'}
                </span>
                <span className={`integrity-badge ${gpsIntegrity.isMockSuspicious ? 'badge-mock' : 'badge-real'}`}>
                  Skor: {gpsIntegrity.trustScore}% ({gpsIntegrity.statusLabel})
                </span>
              </div>
            </div>
            <p className="integrity-desc">
              {gpsIntegrity.isMockSuspicious ? (
                <>
                  ⚠️ Sinyal koordinat satelit statis tanpa mikro-variasi alami. Laporan Anda <strong>tetap dapat dikirim</strong>, namun otomatis dialihkan ke <strong>Antrean Karantina Verifikasi BPBD</strong> untuk diverifikasi sebelum status darurat diaktifkan.
                </>
              ) : (
                <>
                  ✓ Fluktuasi mikro satelit GNSS dan sensor gerak terverifikasi riil di lapangan. Laporan memenuhi syarat prioritas cepat posko komando.
                </>
              )}
            </p>
          </div>
        )}

        {/* 2. UNIVERSAL MULTI-HAZARD DISASTER TYPE SELECTOR (1-TAP CHIPS) */}
        <section className="preview-disaster-selector-section">
          <div className="disaster-selector-header">
            <span className="disaster-selector-kicker">PILIH KATEGORI BENCANA:</span>
            <span style={{ fontSize: '0.68rem', color: '#10b981', fontWeight: 700 }}>
              {currentPreset.iconEmoji} {currentPreset.name}
            </span>
          </div>
          <div className="disaster-chips-scroll">
            {Object.keys(MULTI_DISASTER_PRESETS).map((key) => {
              const preset = MULTI_DISASTER_PRESETS[key]
              const isActive = disasterType === key
              return (
                <button
                  key={key}
                  type="button"
                  className={`disaster-type-pill ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectDisasterType(key)}
                  aria-pressed={isActive}
                >
                  <span>{preset.iconEmoji}</span>
                  <span>{preset.name.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* 3. ADAPTIVE SEVERITY SLIDER (AR-LIKE MICRO-INPUT) */}
        <section className="preview-severity-section">
          <div className="severity-header-row">
            <div className="severity-title-wrap">
              <ShieldAlert size={18} style={{ color: currentSeverity.color }} />
              <span className="severity-kicker">{currentPreset.sliderTitle}</span>
            </div>
            <span
              className="severity-active-badge"
              style={{
                color: currentSeverity.color,
                backgroundColor: currentSeverity.bg,
                borderColor: currentSeverity.border,
              }}
            >
              {currentSeverity.title} • {currentSeverity.range}
            </span>
          </div>

          <p className="severity-sub-desc">{currentSeverity.sub}</p>

          {/* Interactive Range Input */}
          <div className="tactical-slider-wrap">
            <input
              type="range"
              min="1"
              max="3"
              step="1"
              value={severity}
              onChange={(e) => setSeverity(Number(e.target.value))}
              className={`tactical-range-slider level-${severity}`}
              aria-label={`Pilih tingkat keparahan ${currentPreset.name}`}
            />

            {/* Scale Track Steps */}
            <div className="slider-step-ticks" aria-hidden="true">
              <span className={`step-dot ${severity >= 1 ? 'active' : ''}`} />
              <span className={`step-dot ${severity >= 2 ? 'active' : ''}`} />
              <span className={`step-dot ${severity >= 3 ? 'active' : ''}`} />
            </div>

            {/* Dynamic Labels Underneath (Tailored to Selected Disaster) */}
            <div className="slider-labels-row">
              {[1, 2, 3].map((lvl) => {
                const lvlConfig = currentPreset.levels[lvl]
                const isSelected = severity === lvl
                return (
                  <button
                    key={lvl}
                    type="button"
                    className={`slider-label-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSeverity(lvl)}
                  >
                    <span className="lvl-num">{lvl}</span>
                    <span>{lvlConfig.title}</span>
                    <small>{lvlConfig.range}</small>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* 4. CONTEXTUAL QUICK TAGS (Tailored to Selected Disaster) */}
        <section className="preview-quick-tags-section">
          <span className="quick-tags-label">KONDISI MENDESAK DI LAPANGAN:</span>
          <div className="quick-tags-grid">
            {currentPreset.tags.map((tag) => {
              const isSelected = selectedTags.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  className={`preview-tag-chip ${isSelected ? 'selected' : ''}`}
                  onClick={() => toggleTag(tag.id)}
                >
                  <AlertTriangle size={13} style={{ color: isSelected ? '#4ade80' : '#94a3b8' }} />
                  <span>{tag.label}</span>
                  {isSelected && <CheckCircle2 size={13} className="chip-check-icon" />}
                </button>
              )
            })}
          </div>
        </section>

        {/* 5. SHORT MEMO */}
        <section className="preview-note-section">
          <input
            type="text"
            className="preview-note-input"
            placeholder={`Catatan darurat tambahan untuk ${currentPreset.name} (cth: jalan terputus, butuh evakuasi segera)...`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
          />
        </section>

        {/* 6. BLOCKING REJECTION BANNER WHEN PHOTO IS NOT A DISASTER */}
        {isDisasterRejected && (
          <section className="preview-rejection-lockout-box" role="alert">
            <div className="rejection-lockout-head">
              <ShieldAlert size={22} className="rejection-lockout-icon" />
              <div className="rejection-lockout-title-wrap">
                <span className="rejection-lockout-kicker">KEAMANAN & INTEGRITAS BNPB</span>
                <h4 className="rejection-lockout-title">Pengiriman Laporan Dikunci: Foto Bukan Bencana</h4>
              </div>
            </div>
            <p className="rejection-lockout-desc">
              {aiDetectionResult?.rejectionReason || 'AI Forensik mendeteksi foto ini berupa layar monitor, logo software, dokumen cetak, atau objek di luar konteks bencana alam. SalingJaga menolak pengiriman laporan demi mencegah laporan palsu/hoaks.'}
            </p>
            <div className="rejection-lockout-action">
              <button
                type="button"
                className="btn-rejection-retake-action"
                onClick={onRetake}
              >
                <RotateCcw size={16} /> Ambil Ulang Foto Bencana Lapangan
              </button>
            </div>
          </section>
        )}

        {/* 6.5. KONDISI MENDESAK KORBAN TERJEBAK (ASPEK EVAKUASI) */}
        <section className="preview-evacuation-toggle-section" style={{
          background: isUrgentEvac ? 'rgba(239, 68, 68, 0.22)' : 'rgba(255, 255, 255, 0.06)',
          border: `1.5px solid ${isUrgentEvac ? '#ef4444' : 'rgba(255, 255, 255, 0.22)'}`,
          borderRadius: '12px',
          padding: '14px 16px',
          margin: '14px 0',
          transition: 'all 0.2s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 240px' }}>
              <span style={{ fontSize: '1.4rem' }}>🆘</span>
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem', fontWeight: 800, color: isUrgentEvac ? '#fca5a5' : '#ffffff', letterSpacing: '0.01em', marginBottom: '2px' }}>
                  Ada Korban Terjebak / Butuh Evakuasi Darurat Segera?
                </strong>
                <span style={{ fontSize: '0.78rem', color: isUrgentEvac ? '#fecaca' : '#cbd5e1', lineHeight: 1.4, display: 'block' }}>
                  Aktifkan jika ada balita, lansia, warga sakit, atau orang terjebak di lokasi
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsUrgentEvac(!isUrgentEvac)}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.84rem',
                border: isUrgentEvac ? '1.5px solid #f87171' : '1.5px solid rgba(255, 255, 255, 0.35)',
                cursor: 'pointer',
                background: isUrgentEvac ? '#ef4444' : 'rgba(255, 255, 255, 0.15)',
                color: '#ffffff',
                boxShadow: isUrgentEvac ? '0 0 18px rgba(239, 68, 68, 0.6)' : 'none',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              {isUrgentEvac ? '⚠️ YA, BUTUH EVAKUASI' : 'Tidak Ada'}
            </button>
          </div>
        </section>

        {/* 7. LEGAL & ANTI-FALSE ALARM DISCLAIMER */}
        <section className="preview-emergency-disclaimer">
          <AlertTriangle size={15} className="disclaimer-icon" />
          <div className="disclaimer-text">
            <strong>Jalur Darurat Resmi:</strong> Khusus situasi yang mengancam keselamatan jiwa. Laporan palsu atau iseng dapat dikenakan sanksi pidana (Pasal 220 KUHP). Koordinat GNSS & data perangkat tercatat otomatis.
          </div>
        </section>
      </div>

      {/* 8. BOTTOM ACTION BAR */}
      <footer className="preview-action-footer">
        {/* Button 1: Left Retake (Ghost Button) */}
        <button
          type="button"
          className="btn-preview-retake"
          onClick={onRetake}
          disabled={isSubmitting}
          aria-label="Ambil Ulang Foto"
          title="Batalkan dan foto kembali"
        >
          <RotateCcw size={18} />
          <span>Ulangi</span>
        </button>

        {/* Button 2: Right Massive Send */}
        <button
          type="button"
          className={`btn-preview-send ${!isDisasterValid ? 'btn-disabled-rejected' : ''} ${isOfflineMode ? 'btn-preview-send-offline' : ''}`}
          onClick={handleSend}
          disabled={isSubmitting || isScanningAI || !isDisasterValid}
          aria-label={!isDisasterValid ? "Laporan Ditolak (Bukan Bencana)" : (isOfflineMode ? "Kirim Laporan (Verifikasi Manual)" : "Kirim Laporan ke Posko")}
          title={
            !isDisasterValid
              ? (aiDetectionResult?.rejectionReason || "Pengiriman dikunci: foto belum terverifikasi sebagai bencana alam")
              : (isOfflineMode ? "Kirim laporan mode darurat untuk verifikasi manual posko" : "Kirim bukti foto dan telemetri langsung ke Posko Komando")
          }
        >
          {isSubmitting ? (
            <div className="send-spinner-wrap">
              <span className="send-spinner" />
              <span>MENGIRIMKAN...</span>
            </div>
          ) : isScanningAI ? (
            <div className="send-spinner-wrap">
              <span className="send-spinner" />
              <span>MEMVERIFIKASI FOTO DENGAN AI...</span>
            </div>
          ) : !isDisasterValid ? (
            <>
              <span className="send-main-icon">🚫</span>
              <span className="send-text">DITOLAK (BUKAN BENCANA)</span>
              <span className="send-sub-pill" style={{ background: '#dc2626' }}>KUNCI</span>
            </>
          ) : isOfflineMode ? (
            <>
              <span className="send-main-icon">📤</span>
              <span className="send-text">KIRIM LAPORAN (VERIFIKASI MANUAL)</span>
              <span className="send-sub-pill" style={{ background: '#eab308', color: '#0f172a' }}>SIAGA</span>
            </>
          ) : (
            <>
              <span className="send-main-icon">🚀</span>
              <span className="send-text">KIRIM KE POSKO</span>
              <span className="send-sub-pill">SEGERA</span>
            </>
          )}
        </button>
      </footer>

      {/* 9. MODAL LIGHTBOX FULLSCREEN UNTUK INSPEKSI FOTO PENUH */}
      {isFullscreenPhoto && (
        <div
          className="preview-fullscreen-modal"
          onClick={() => setIsFullscreenPhoto(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Foto Layar Penuh"
        >
          <div className="fullscreen-modal-header" onClick={(e) => e.stopPropagation()}>
            <div className="fullscreen-modal-title">
              <MapPin size={16} className="text-emerald-400" />
              <span>Dokumentasi Citra Lapangan (Resolusi Penuh)</span>
            </div>
            <button
              type="button"
              className="btn-close-fullscreen"
              onClick={() => setIsFullscreenPhoto(false)}
              aria-label="Tutup Tampilan Layar Penuh"
              title="Tutup (Esc)"
            >
              <X size={20} />
            </button>
          </div>
          <div className="fullscreen-modal-body">
            <img
              src={capturedImage}
              alt="Foto Kejadian Lapangan Penuh"
              className="fullscreen-photo-img"
            />
          </div>
        </div>
      )}
    </div>
  )
}
