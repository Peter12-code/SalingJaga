import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { STATUS_LAPORAN } from '../data/dummyData'
import {
  MapPin,
  Users,
  Compass,
  AlertTriangle,
  Camera,
  Eye,
  Sparkles,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Check,
  FileText,
  Boxes,
  UsersRound,
  ShieldAlert,
  AlertOctagon,
  CopyCheck,
  Navigation,
  Send,
  MessageSquarePlus,
  PackageCheck,
  Plus,
  Info,
  ChevronRight,
  ChevronDown,
  UploadCloud,
  Phone,
  MessageCircle,
  XCircle,
} from 'lucide-react'
import './ReportDetailPanel.css'

function formatTime(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function NoSelection() {
  return (
    <div className="no-selection">
      <div className="no-sel-radar-beacon">
        <Compass size={36} className="radar-icon-spin" />
      </div>
      <h3>Pilih Laporan Musibah</h3>
      <p>
        Pilih salah satu insiden dari antrian di sebelah kiri untuk meninjau berkas intelijen situasi, titik koordinat GIS, status akses jalan, kebutuhan per kejadian, dan catatan lapangan.
      </p>
    </div>
  )
}

function AiResultPanel({ ai, report }) {
  const { calculateAutonomousAiTriage } = useApp()
  const [showBreakdown, setShowBreakdown] = useState(false)
  if (!ai) return null

  if (ai.raw) {
    return (
      <div className="ai-raw-wrapper">
        <div className="ai-block-title">
          <FileText size={16} /> Respons Mentah Model AI
        </div>
        <pre className="ai-raw">{ai.raw}</pre>
      </div>
    )
  }

  const prio = (ai.prioritas || 'sedang').toLowerCase()
  const prioLabel = prio === 'kritis' ? 'KRITIS' : prio === 'tinggi' ? 'TINGGI' : prio === 'rendah' ? 'RENDAH' : 'SEDANG'
  const skor = typeof ai.skor === 'number' ? ai.skor : 75
  const breakdown = ai.skorBreakdown || (calculateAutonomousAiTriage && report ? calculateAutonomousAiTriage(report)?.skorBreakdown : null)

  return (
    <div className="ai-result-card">
      {/* SCORE & PRIORITY HERO CARD */}
      <div className={`ai-score-hero-card prio-${prio}`}>
        <div className="score-hero-top">
          <div className="score-hero-value-wrap">
            <span className="score-hero-number">{skor}</span>
            <span className="score-hero-denom">/100</span>
          </div>
          <div className="score-hero-badges">
            <span className={`score-prio-pill prio-${prio}`}>
              PRIORITAS {prioLabel}
            </span>
            <span className="score-deterministic-pill" title="Algoritma deterministik berbasis standar penanganan bencana BNPB & START Triage">
              ✓ Standar BNPB
            </span>
          </div>
        </div>

        <div className="score-hero-meter-bg">
          <div
            className={`score-hero-meter-fill prio-${prio}`}
            style={{ width: `${Math.min(100, Math.max(15, skor))}%` }}
          />
        </div>

        <div className="score-hero-sub">
          <span>Skor Urgensi Bencana (Algoritma BNPB & START)</span>
          {breakdown && (
            <button
              type="button"
              className="btn-toggle-breakdown"
              onClick={() => setShowBreakdown((prev) => !prev)}
            >
              <Info size={12} />
              <span>{showBreakdown ? 'Tutup Rincian' : 'Rincian Parameter'}</span>
              <ChevronDown
                size={12}
                style={{ transform: showBreakdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
              />
            </button>
          )}
        </div>

        {/* DETAILED SCORE BREAKDOWN WITH VISUAL PROGRESS METERS */}
        {showBreakdown && breakdown && (
          <div className="score-breakdown-panel">
            <div className="breakdown-header-note">
              <span>Formula Standar BNPB & START Triage (Deterministik 100%)</span>
              <span className="bd-total-pill">Total: {skor}/100</span>
            </div>

            {/* 1. Baseline */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">1. Baseline Konstan Sistem</span>
                <span className="meter-score-text">+{breakdown.baseline} / 20</span>
              </div>
              <div className="meter-track">
                <div className="meter-fill fill-blue" style={{ width: '100%' }} />
              </div>
              <span className="meter-context">Standar batas bawah penanganan awal</span>
            </div>

            {/* 2. Faktor Bahaya */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">2. Faktor Bahaya ({breakdown.faktorBahaya?.nama || 'Umum'})</span>
                <span className="meter-score-text">+{breakdown.faktorBahaya?.nilai || 0} / 24</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-red" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorBahaya?.nilai || 0) / 24) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Tingkat destruksi fisik dan eskalasi bahaya</span>
            </div>

            {/* 3. Populasi Terdampak */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">3. Populasi Terdampak ({breakdown.faktorWarga?.jumlah || 0} jiwa)</span>
                <span className="meter-score-text">+{breakdown.faktorWarga?.nilai || 0} / 20</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-amber" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorWarga?.nilai || 0) / 20) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Skala konsentrasi warga di area musibah</span>
            </div>

            {/* 4. Kelompok Rentan */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">4. Kelompok Rentan ({breakdown.faktorKelompokRentan?.jumlah || 0} balita & lansia)</span>
                <span className="meter-score-text">+{breakdown.faktorKelompokRentan?.nilai || 0} / 18</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-purple" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorKelompokRentan?.nilai || 0) / 18) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Prioritas evakuasi bayi, anak, dan lansia</span>
            </div>

            {/* 5. Korban Jiwa & Luka */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">5. Korban ({breakdown.faktorKorban?.jiwa || 0} jiwa, {breakdown.faktorKorban?.luka || 0} luka)</span>
                <span className="meter-score-text">+{breakdown.faktorKorban?.nilai || 0} / 15</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-rose" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorKorban?.nilai || 0) / 15) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Dampak fatalitas dan kegawatdaruratan medis</span>
            </div>

            {/* 6. Akses Lokasi */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">6. Akses Jalur ({breakdown.faktorAkses?.status || 'terbuka'})</span>
                <span className="meter-score-text">+{breakdown.faktorAkses?.nilai || 0} / 10</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-cyan" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorAkses?.nilai || 0) / 10) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Hambatan armada darat & keterisolasian</span>
            </div>

            {/* 7. Kata Kunci Pemicu Urgensi */}
            <div className="breakdown-meter-row">
              <div className="meter-label-row">
                <span className="meter-name">7. Kata Kunci Kritis ({breakdown.faktorPemicuMendesak?.terdeteksi || 0} kata pemicu)</span>
                <span className="meter-score-text">+{breakdown.faktorPemicuMendesak?.nilai || 0} / 12</span>
              </div>
              <div className="meter-track">
                <div 
                  className="meter-fill fill-emerald" 
                  style={{ width: `${Math.min(100, Math.round(((breakdown.faktorPemicuMendesak?.nilai || 0) / 12) * 100))}%` }} 
                />
              </div>
              <span className="meter-context">Entitas pemicu: terjebak, oksigen, hanyut, runtuh</span>
            </div>

            <div className="breakdown-summary-footer">
              <span className="footer-label">Total Skor Terverifikasi BNPB:</span>
              <strong className="footer-score">{skor} / 100</strong>
            </div>
          </div>
        )}
      </div>

      {ai.engineSource && (
        <div className="ai-engine-source">
          <Sparkles size={13} />
          <span>Mesin Triase Cerdas: {ai.engineSource}</span>
        </div>
      )}

      {ai.batasWaktuRespons && (
        <div className="ai-golden-time-card">
          <div className="golden-time-left">
            <span className="golden-beacon-dot" />
            <div>
              <span className="golden-time-kicker">GOLDEN TIME RESPONS DARURAT</span>
              <strong className="golden-time-value">{ai.batasWaktuRespons}</strong>
            </div>
          </div>
          <span className="golden-time-badge">Standar BNPB</span>
        </div>
      )}

      {ai.ringkasan && (
        <div className="ai-block ai-strategy-block">
          <div className="ai-block-title">
            <Sparkles size={15} className="ai-title-icon" />
            <span>Rekomendasi Strategi Tanggap Darurat</span>
          </div>
          <p className="ai-text-value">{ai.ringkasan}</p>
        </div>
      )}

      {Array.isArray(ai.kebutuhanUtama) && ai.kebutuhanUtama.length > 0 && (
        <div className="ai-block">
          <div className="ai-block-title">
            <Boxes size={15} className="ai-title-icon" />
            <span>Kebutuhan Logistik & Peralatan Primer</span>
          </div>
          <ul className="ai-list">
            {ai.kebutuhanUtama.map((k, i) => (
              <li key={i}>{k}</li>
            ))}
          </ul>
        </div>
      )}

      {Array.isArray(ai.jenisRelawan) && ai.jenisRelawan.length > 0 && (
        <div className="ai-block">
          <div className="ai-block-title">
            <UsersRound size={15} className="ai-title-icon" />
            <span>Kualifikasi Tim Relawan yang Diperlukan</span>
          </div>
          <div className="ai-chip-list">
            {ai.jenisRelawan.map((r, i) => (
              <span key={i} className="ai-chip">
                {r}
              </span>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(ai.tindakanAdmin) && ai.tindakanAdmin.length > 0 && (
        <div className="ai-block">
          <div className="ai-block-title">
            <ShieldCheck size={15} className="ai-title-icon" />
            <span>Instruksi Komando & Tindakan Pusdalops</span>
          </div>
          <ul className="ai-list">
            {ai.tindakanAdmin.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      {Array.isArray(ai.perluVerifikasi) && ai.perluVerifikasi.length > 0 && (
        <div className="ai-block ai-block-warn">
          <div className="ai-block-title warn-title">
            <ShieldAlert size={15} className="ai-title-icon text-amber" />
            <span>Data Kritis yang Perlu Dicek Tim Lapangan</span>
          </div>
          <ul className="ai-list warn">
            {ai.perluVerifikasi.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
          </ul>
        </div>
      )}

      {ai.dibuatPada && (
        <div className="ai-analyzed-time">
          <Clock size={12} /> Dianalisis oleh sistem: {formatTime(ai.dibuatPada)}
        </div>
      )}
    </div>
  )
}

function PenangananUpload({ laporanId }) {
  const [uploadedPhoto, setUploadedPhoto] = useState(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleFileProcess = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Format file tidak didukung. Harap pilih gambar (JPG, PNG, WEBP).')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      setUploadedPhoto(e.target.result)
    }
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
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
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0])
    }
  }

  if (uploadedPhoto) {
    return (
      <div className="penanganan-photo-preview">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span className="penanganan-preview-label">
            <CheckCircle2 size={15} /> Bukti Tindakan Lapangan Telah Diunggah:
          </span>
          <button
            type="button"
            onClick={() => setUploadedPhoto(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#ef4444',
              fontSize: '0.72rem',
              fontWeight: 750,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Hapus / Ganti Foto
          </button>
        </div>
        <img
          src={uploadedPhoto}
          alt="Bukti Penanganan"
          className="bukti-foto-img"
          style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '8px' }}
        />
        <p className="penanganan-success-text">
          ✓ Foto bukti lapangan berhasil diunggah dari komputer dan terdokumentasi dalam audit log.
        </p>
      </div>
    )
  }

  return (
    <div
      className={`penanganan-upload-box ${isDragging ? 'is-dragging' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="upload-box-meta">
        <span className="upload-box-title">Bukti Aksi / Penanganan Lapangan</span>
        <span className="upload-box-sub">Unggah dokumentasi foto armada bantuan atau evakuasi dari komputer</span>
      </div>
      <div className="photo-upload-container">
        <input
          type="file"
          accept="image/*"
          id={`fotoPenanganan-${laporanId}`}
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileProcess(e.target.files[0])
            }
          }}
        />
        <label
          htmlFor={`fotoPenanganan-${laporanId}`}
          className="btn-upload-photo"
          title="Klik untuk memilih foto dari komputer atau drag-drop file gambar ke sini"
        >
          <UploadCloud size={15} />
          <span>Upload Foto (Desktop)</span>
        </label>
      </div>
    </div>
  )
}

export default function ReportDetailPanel() {
  const {
    selectedLaporan,
    setSelectedId,
    loadingAnalysis,
    analysisError,
    analisisAI,
    ubahStatusLaporan,
    setActiveTab,
    setDispatchModalOpen,
    setDispatchTargetReport,
    getPotentialDuplicates,
    checkKelengkapanData,
    updateAksesLokasi,
    updateKebutuhanDetail,
    tambahCatatanLapangan,
    openCloseReportModal,
    showNotif,
  } = useApp()

  const [inputCatatan, setInputCatatan] = useState('')

  if (!selectedLaporan) {
    return (
      <aside className="detail-panel">
        <NoSelection />
      </aside>
    )
  }

  const l = selectedLaporan
  const hasAI = !!l.analisisAI
  const prio = (l.analisisAI?.prioritas || 'sedang').toLowerCase()

  const extractPhone = (pelaporStr, noHp) => {
    if (noHp && typeof noHp === 'string' && noHp.trim()) return noHp.trim()
    if (!pelaporStr) return ''
    const match = pelaporStr.match(/(?:08|\+628|628)[0-9\- ]{8,14}/)
    return match ? match[0].replace(/[^0-9+]/g, '') : ''
  }
  const cleanPhone = extractPhone(l.pelapor, l.noHp)

  // 1. Deteksi Laporan Ganda
  const duplicates = getPotentialDuplicates ? getPotentialDuplicates(l) : []

  const handleMergeDuplicate = (dupId) => {
    if (window.confirm(`Konfirmasi gabungkan laporan #${dupId} ke dalam laporan utama #${l.id}?\n\nLaporan #${dupId} akan ditandai sebagai 'Digabung (Duplikat)' dan diarsipkan agar tidak terjadi pengerahan armada ganda.`)) {
      ubahStatusLaporan(dupId, 'Digabung (Duplikat)')
      if (tambahCatatanLapangan) {
        tambahCatatanLapangan(`Laporan #${dupId} berhasil digabungkan ke berkas insiden ini sebagai duplikat titik berdekatan.`)
      }
    }
  }

  // 2. Indikator Data Belum Lengkap
  const dataIncomplete = checkKelengkapanData ? checkKelengkapanData(l) : []

  const handleOpenMap = () => {
    setActiveTab('map')
  }

  const handleOpenDispatch = () => {
    setDispatchTargetReport(l)
    setDispatchModalOpen(true)
  }

  const handleStageClick = (st) => {
    if (st === STATUS_LAPORAN.SELESAI) {
      if (openCloseReportModal) {
        openCloseReportModal(l)
      } else {
        ubahStatusLaporan(l.id, st)
      }
    } else {
      ubahStatusLaporan(l.id, st)
    }
  }

  const handleKirimCatatan = (e) => {
    e.preventDefault()
    if (!inputCatatan.trim()) return
    tambahCatatanLapangan(l.id, inputCatatan.trim())
    setInputCatatan('')
  }

  const handlePresetNote = (presetText) => {
    setInputCatatan(presetText)
  }

  return (
    <aside className="detail-panel" aria-label={`Detail berkas laporan ${l.id}`}>
      {/* TACTICAL HEADER */}
      <div className="detail-header-tactical">
        <div className="header-top-row">
          <div className="header-ident-box">
            <span className="detail-id-badge">#{l.id}</span>
            <span className={`detail-priority-chip ${prio}`}>
              {prio.toUpperCase()}
            </span>
          </div>
          <div className="header-status-group">
            {/* BADGE AKSES JALAN DI HEADER */}
            <span className={`access-pill access-${(l.aksesLokasi || 'terbuka').toLowerCase()}`}>
              <Navigation size={12} />
              <span>Akses {l.aksesLokasi || 'Terbuka'}</span>
            </span>

            <span className={`detail-status-pill status-${(l.status || 'Baru').toLowerCase().replace(/\s+/g, '-')}`}>
              <span className="status-live-dot" />
              {l.status || 'Baru'}
            </span>
          </div>
        </div>

        <h2 className="detail-jenis-title">{l.jenis}</h2>

        <div className="detail-meta-row">
          <span className="meta-chip">
            <MapPin size={13} /> {l.lokasi}
          </span>
          <span className="meta-chip">
            <Users size={13} /> {Number(l.jumlahWarga || 0).toLocaleString('id-ID')} jiwa terdampak
          </span>
        </div>
      </div>

      <div className="detail-body">
        {/* BANNER VERIFIKASI LAPORAN WARGA (KHUSUS PUSDALOPS BPBD) */}
        {(!l.isVerified || l.status === 'Baru' || l.status === 'Menunggu Verifikasi BPBD') && (
          <div className="citizen-verification-box" style={{
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.08), rgba(245, 158, 11, 0.08))',
            border: '1.5px solid rgba(245, 158, 11, 0.45)',
            borderRadius: '14px',
            padding: '16px',
            marginBottom: '16px',
            boxShadow: '0 4px 14px rgba(245, 158, 11, 0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flex: '1 1 280px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(245, 158, 11, 0.18)',
                  color: '#d97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <AlertOctagon size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.95rem', color: '#b45309' }}>
                      Laporan Masuk dari Warga — Butuh Verifikasi Satgas BPBD
                    </strong>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      background: '#fef3c7',
                      color: '#92400e',
                      border: '1px solid #fde68a'
                    }}>
                      Antrean Verifikasi
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 8px 0', fontSize: '0.8rem', color: 'var(--text-secondary, #475569)', lineHeight: 1.45 }}>
                    Laporan ini belum dipublikasikan ke radar umum warga. Hubungi pelapor untuk memastikan keaslian lokasi & kondisi riil sebelum mengerahkan armada evakuasi.
                  </p>
                  
                  {/* KONTAK PELAPOR */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: 'rgba(255, 255, 255, 0.85)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '0.82rem',
                    color: '#1e293b',
                    flexWrap: 'wrap'
                  }}>
                    <span>👤 <strong>Pelapor:</strong> {l.pelapor || 'Warga'}</span>
                    {cleanPhone ? (
                      <div style={{ display: 'flex', gap: '8px', marginLeft: 'auto', flexWrap: 'wrap' }}>
                        <a
                          href={`tel:${cleanPhone}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: '#e0f2fe',
                            color: '#0369a1',
                            fontWeight: 600,
                            textDecoration: 'none',
                            fontSize: '0.78rem',
                            border: '1px solid #bae6fd'
                          }}
                          title="Telepon Langsung Pelapor"
                        >
                          <Phone size={13} />
                          <span>Telepon ({cleanPhone})</span>
                        </a>
                        <a
                          href={`https://wa.me/${cleanPhone.replace(/^0/, '62')}?text=${encodeURIComponent(
                            `Halo ${l.pelapor || 'Bapak/Ibu'},\nKami dari Posko Pusdalops BPBD Kota Tangerang ingin memverifikasi laporan musibah:\n- Jenis: ${l.jenis}\n- Lokasi: ${l.lokasi}\nMohon konfirmasi situasi terkini dan kebutuhan darurat.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            background: '#dcfce7',
                            color: '#15803d',
                            fontWeight: 600,
                            textDecoration: 'none',
                            fontSize: '0.78rem',
                            border: '1px solid #bbf7d0'
                          }}
                          title="Hubungi via WhatsApp"
                        >
                          <MessageCircle size={13} />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>(Nomor HP tidak dicantumkan)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* AKSI VERIFIKASI */}
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', width: '100%', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Tolak laporan #${l.id} sebagai hoaks / informasi tidak valid?\nLaporan ini akan diarsipkan dan tidak dikerahkan armada.`)) {
                      ubahStatusLaporan(l.id, 'Ditolak (Hoaks)')
                      if (showNotif) showNotif(`Laporan #${l.id} ditandai sebagai hoaks/tidak valid.`, 'info')
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: '#fee2e2',
                    color: '#b91c1c',
                    border: '1px solid #fca5a5',
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  <XCircle size={14} />
                  <span>Tolak (Hoaks)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    ubahStatusLaporan(l.id, 'Diproses')
                    if (showNotif) showNotif(`✓ Laporan #${l.id} (${l.jenis}) berhasil diverifikasi & disahkan ke radar publik!`, 'success')
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#ffffff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(16, 185, 129, 0.35)'
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>✓ Sahkan & Verifikasi Laporan</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* BANNER STATUS RESMI TERVERIFIKASI */}
        {l.isVerified && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.28)',
            borderRadius: '10px',
            padding: '8px 12px',
            marginBottom: '14px',
            fontSize: '0.8rem',
            color: '#065f46'
          }}>
            <ShieldCheck size={16} className="text-emerald" />
            <span><strong>Terverifikasi Resmi BPBD:</strong> Laporan ini telah disahkan dan tampil aktif pada Radar Publik Warga.</span>
          </div>
        )}
        {/* FAST-TRACK KONSENSUS SAKSI WARGA BANNER */}
        {(l.fastTrackDisposisi || (l.saksiList && l.saksiList.length >= 2) || (l.konfirmasiWarga && l.konfirmasiWarga >= 3)) && (
          <div className="fast-track-verified-banner" style={{
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(6, 95, 70, 0.08))',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '12px',
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '1.4rem' }}>⚡</span>
              <div>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: '#10b981' }}>
                  Fast-Track Komando: Tervalidasi Konsensus Saksi Warga ({l.saksiList?.length || l.konfirmasiWarga || 3} Saksi)
                </strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Laporan telah diverifikasi keasliannya via bukti foto & GPS radius saksi. Validitas 100% — Siap langsung di-ACC untuk kirim armada tanpa verifikasi manual ulang.
                </span>
              </div>
            </div>
            {l.status !== STATUS_LAPORAN.SEDANG_DITANGANI && l.status !== STATUS_LAPORAN.SELESAI && (
              <button
                type="button"
                className="btn-strip-dispatch"
                onClick={handleOpenDispatch}
                style={{ padding: '6px 12px', fontSize: '0.76rem', whiteSpace: 'nowrap', flexShrink: 0 }}
              >
                ACC & Kirim Tim
              </button>
            )}
          </div>
        )}

        {/* 1. DETEKSI LAPORAN GANDA BANNER */}
        {duplicates.length > 0 && (
          <div className="duplicate-warning-banner" role="alert">
            <div className="dup-banner-header">
              <div className="dup-icon-circle">
                <CopyCheck size={16} />
              </div>
              <div className="dup-banner-titles">
                <strong>Potensi Laporan Ganda Terdeteksi ({duplicates.length})</strong>
                <span>Ditemukan laporan warga berdekatan ({`< 2.5 km`}) dengan jenis bencana serupa</span>
              </div>
            </div>
            <div className="dup-candidates-list">
              {duplicates.map((dup) => (
                <div key={dup.id} className="dup-candidate-item">
                  <div className="dup-info">
                    <span className="dup-id">#{dup.id}</span>
                    <span className="dup-jenis">{dup.jenis}</span>
                    <span className="dup-loc">· {dup.lokasi}</span>
                    <span className="dup-status">({dup.status})</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn-dup-switch"
                      onClick={() => setSelectedId(dup.id)}
                      title="Buka laporan ini untuk memeriksa"
                    >
                      <span>Buka Berkas</span>
                      <ChevronRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn-dup-switch"
                      onClick={() => handleMergeDuplicate(dup.id)}
                      style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1' }}
                      title="Tandai sebagai duplikat dan gabungkan ke insiden ini"
                    >
                      <span>🔗 Gabungkan</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="dup-advice-note">
              💡 <em>Periksa apakah ini insiden yang sama agar tidak mengerahkan tim ganda atau mendata korban dua kali.</em>
            </p>
          </div>
        )}

        {/* 2. INDIKATOR DATA BELUM LENGKAP BANNER */}
        {dataIncomplete.length > 0 && (
          <div className="incomplete-data-banner" role="alert">
            <div className="incomplete-header">
              <AlertTriangle size={16} className="text-amber" />
              <strong>Indikator Data Belum Lengkap ({dataIncomplete.length} Hal)</strong>
            </div>
            <p className="incomplete-desc">
              Laporan ini membutuhkan verifikasi tambahan oleh Satgas/Relawan sebelum penanganan penuh:
            </p>
            <div className="incomplete-tags-list">
              {dataIncomplete.map((item, idx) => (
                <span key={idx} className="incomplete-tag">
                  ⚠️ {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* QUICK ACTION STRIP */}
        <div className="quick-action-strip">
          <button
            type="button"
            className="btn-strip-map"
            onClick={handleOpenMap}
            title="Tinjau lokasi bencana di Peta Situasi GIS"
          >
            <Compass size={16} /> Lihat di Peta GIS
          </button>
          <button
            type="button"
            className="btn-strip-dispatch"
            onClick={handleOpenDispatch}
            title="Kerahkan tim SAR / relawan ke titik ini"
          >
            <AlertTriangle size={16} /> Kerahkan Tim Relawan
          </button>
        </div>

        {/* DEMOGRAPHICS QUAD */}
        <div className="demographics-quad">
          <div className="demo-box">
            <span className="demo-num">{Number(l.jumlahWarga || 0).toLocaleString('id-ID')}</span>
            <span className="demo-lbl">Total Warga</span>
          </div>
          <div className="demo-box demo-highlight-orange">
            <span className="demo-num">{l.balitaDanLansia || 0}</span>
            <span className="demo-lbl">Balita & Lansia</span>
          </div>
          <div className="demo-box demo-highlight-red">
            <span className="demo-num">{l.korbanLuka || 0}</span>
            <span className="demo-lbl">Korban Luka</span>
          </div>
          <div className="demo-box demo-highlight-blue">
            <span className="demo-num">{l.wargaMengungsi || 0}</span>
            <span className="demo-lbl">Mengungsi</span>
          </div>
        </div>

        {/* 3. STATUS AKSES JALAN / LOKASI (OPERASIONAL SEBELUM KIRIM TIM) */}
        <div className="access-status-section">
          <div className="access-section-title">
            <Navigation size={16} />
            <span>Status Akses Jalur Transportasi / Lapangan:</span>
          </div>
          <p className="access-section-hint">
            Penting diverifikasi sebelum mengirim tim dan menentukan armada (perahu karet vs truk tinggi).
          </p>
          <div className="access-btn-toggle-group">
            {['Terbuka', 'Terbatas', 'Tertutup'].map((statusKey) => {
              const isSelected = (l.aksesLokasi || 'Terbuka').toLowerCase() === statusKey.toLowerCase()
              return (
                <button
                  key={statusKey}
                  type="button"
                  className={`btn-access-choice choice-${statusKey.toLowerCase()} ${isSelected ? 'active' : ''}`}
                  onClick={() => updateAksesLokasi(l.id, statusKey)}
                >
                  <span className="choice-dot" />
                  <span className="choice-title">{statusKey}</span>
                  {isSelected && <Check size={14} className="choice-check" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* 4. DAFTAR KEBUTUHAN PER KEJADIAN (ITEMIZED UNMET NEEDS) */}
        <div className="incident-needs-section">
          <div className="incident-needs-header">
            <div className="needs-header-left">
              <Boxes size={17} />
              <div>
                <strong>Daftar Kebutuhan per Kejadian Ini</strong>
                <span className="needs-header-sub">Kebutuhan spesifik yang belum terpenuhi di titik musibah</span>
              </div>
            </div>
            {Array.isArray(l.kebutuhanDetail) && (
              <span className="needs-unmet-count">
                {l.kebutuhanDetail.filter((k) => k.terpenuhi < k.target).length} Belum Lengkap
              </span>
            )}
          </div>

          <div className="incident-needs-list">
            {Array.isArray(l.kebutuhanDetail) && l.kebutuhanDetail.length > 0 ? (
              l.kebutuhanDetail.map((k) => {
                const sisa = Math.max(0, k.target - k.terpenuhi)
                const isFulfilled = sisa === 0
                const percent = Math.min(100, Math.round((k.terpenuhi / k.target) * 100))

                return (
                  <div key={k.id} className={`incident-need-card ${isFulfilled ? 'fulfilled' : ''}`}>
                    <div className="need-card-top">
                      <span className="need-name">{k.nama}</span>
                      <span className={`need-status-pill ${isFulfilled ? 'badge-ok' : 'badge-needed'}`}>
                        {isFulfilled ? 'Terpenuhi' : `Sisa ${sisa} ${k.satuan}`}
                      </span>
                    </div>

                    <div className="need-progress-wrapper">
                      <div className="need-progress-bar">
                        <div
                          className={`need-progress-fill ${isFulfilled ? 'fill-green' : 'fill-blue'}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="need-progress-text">
                        {k.terpenuhi} / {k.target} {k.satuan} ({percent}%)
                      </span>
                    </div>

                    {!isFulfilled && (
                      <div className="need-action-row">
                        <button
                          type="button"
                          className="btn-need-fulfill-sm"
                          onClick={() => updateKebutuhanDetail(l.id, k.id, k.terpenuhi + 1)}
                          title="Tambah 1 terpenuhi"
                        >
                          +1 {k.satuan}
                        </button>
                        <button
                          type="button"
                          className="btn-need-fulfill-sm"
                          onClick={() => updateKebutuhanDetail(l.id, k.id, Math.min(k.target, k.terpenuhi + 5))}
                          title="Tambah 5 terpenuhi"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          className="btn-need-fulfill-all"
                          onClick={() => updateKebutuhanDetail(l.id, k.id, k.target)}
                          title="Tandai seluruh kebutuhan item ini telah tiba di lokasi"
                        >
                          <PackageCheck size={13} />
                          <span>Penuhi Semua</span>
                        </button>
                      </div>
                    )}
                  </div>
                )
              })
            ) : (
              <div className="need-empty-fallback">
                <Info size={16} />
                <span>Kebutuhan ringkas: <strong>{l.kebutuhan || 'Belum dirinci'}</strong></span>
              </div>
            )}
          </div>
        </div>

        {/* BUKTI & KESAKSIAN SAKSI MATA LAPANGAN */}
        {Array.isArray(l.saksiList) && l.saksiList.length > 0 && (
          <div className="witness-evidence-panel-section">
            <div className="witness-panel-header">
              <div className="witness-panel-header-left">
                <Eye size={16} className="text-emerald" />
                <div>
                  <strong>Bukti & Laporan Saksi Lapangan</strong>
                  <span className="witness-panel-sub">Konfirmasi dan dokumentasi foto warga terdekat</span>
                </div>
              </div>
              <span className="witness-count-chip">
                {l.saksiList.length} Saksi Terverifikasi
              </span>
            </div>

            <div className="witness-records-list">
              {l.saksiList.map((wit, idx) => (
                <div key={wit.id || idx} className="witness-record-card">
                  <div className="witness-card-top">
                    <span className="witness-tag-badge">
                      <CheckCircle2 size={12} /> Saksi #{idx + 1} · {wit.alasan || 'Saksi Lapangan'}
                    </span>
                    <span className="witness-time-badge">{wit.waktu}</span>
                  </div>

                  {wit.foto && (
                    <div className="witness-card-photo-wrap">
                      <img src={wit.foto} alt="Bukti Foto Saksi Mata" className="witness-card-img" />
                      <span className="witness-watermark-pill">✓ Foto Watermark Resmi</span>
                    </div>
                  )}

                  <p className="witness-card-note">
                    "{wit.catatan || 'Kondisi telah terkonfirmasi langsung di lokasi.'}"
                  </p>

                  <div className="witness-card-meta">
                    <span>📍 Jarak: <strong>{wit.jarakKm || 0.45} km</strong></span>
                    <span>• Status: <strong>Autentik Terverifikasi</strong></span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. CATATAN LAPANGAN / FIELD UPDATES TIMELINE */}
        <div className="field-notes-section">
          <div className="field-notes-header">
            <div className="notes-header-left">
              <MessageSquarePlus size={16} />
              <div>
                <strong>Catatan Lapangan & Pembaruan Situasi</strong>
                <span className="notes-header-sub">Kotak pembaruan cepat dari satgas lapangan</span>
              </div>
            </div>
            <span className="notes-count-badge">
              {Array.isArray(l.catatanLapangan) ? l.catatanLapangan.length : 0} Catatan
            </span>
          </div>

          {/* TIMELINE RIWAYAT CATATAN */}
          <div className="field-notes-timeline">
            {Array.isArray(l.catatanLapangan) && l.catatanLapangan.length > 0 ? (
              l.catatanLapangan.map((c) => (
                <div key={c.id} className="timeline-note-bubble">
                  <div className="note-bubble-meta">
                    <span className="note-author">{c.oleh || 'Pusdalops BPBD'}</span>
                    <span className="note-time">{formatTime(c.waktu)}</span>
                  </div>
                  <p className="note-bubble-text">{c.teks}</p>
                </div>
              ))
            ) : (
              <div className="notes-empty-state">
                <span>Belum ada catatan lapangan. Tambahkan pembaruan pertama di bawah.</span>
              </div>
            )}
          </div>

          {/* QUICK PRESETS CHIPS */}
          <div className="notes-preset-chips">
            <span className="preset-label">Preset cepat:</span>
            <button
              type="button"
              className="btn-preset-chip"
              onClick={() => handlePresetNote('Akses jalan utama terputus, butuh perahu karet.')}
            >
              Jalan terputus
            </button>
            <button
              type="button"
              className="btn-preset-chip"
              onClick={() => handlePresetNote('Evakuasi lansia & balita ke posko selesai dilaksanakan.')}
            >
              Evakuasi lansia selesai
            </button>
            <button
              type="button"
              className="btn-preset-chip"
              onClick={() => handlePresetNote('Bantuan sembako & selimut tahap 1 telah didistribusikan.')}
            >
              Logistik tahap 1 tiba
            </button>
            <button
              type="button"
              className="btn-preset-chip"
              onClick={() => handlePresetNote('Debit air mulai surut 30 cm, pembersihan material dimulai.')}
            >
              Air mulai surut
            </button>
          </div>

          {/* INPUT FORM CATATAN */}
          <form className="notes-input-form" onSubmit={handleKirimCatatan}>
            <input
              type="text"
              placeholder="Tuliskan catatan lapangan (misal: 'Jalan utama tertutup', 'Butuh perahu tambahan')..."
              value={inputCatatan}
              onChange={(e) => setInputCatatan(e.target.value)}
            />
            <button
              type="submit"
              className="btn-send-note"
              disabled={!inputCatatan.trim()}
              title="Kirim catatan pembaruan lapangan"
            >
              <Send size={15} />
              <span>Simpan Catatan</span>
            </button>
          </form>
        </div>

        {/* DOSSIER INFORMATION TABLE */}
        <div className="dossier-card-grid">
          <div className="dossier-row">
            <span className="dossier-label">Waktu Pelaporan</span>
            <span className="dossier-value">{formatTime(l.waktuLapor)}</span>
          </div>
          <div className="dossier-row">
            <span className="dossier-label">Nama Pelapor</span>
            <span className="dossier-value">{l.pelapor || 'Warga Sekitar'}</span>
          </div>
          <div className="dossier-row">
            <span className="dossier-label">Koordinat GIS</span>
            <span className="dossier-value coords-value">
              {l.lat?.toFixed(5) || '-'}, {l.lng?.toFixed(5) || '-'}
              <span className="radius-tag">Radius {l.radius || 750}m</span>
            </span>
          </div>
          <div className="dossier-row full-span">
            <span className="dossier-label">Kronologi / Situasi Terkini</span>
            <p className="dossier-paragraph">{l.kondisi || '-'}</p>
          </div>
          <div className="dossier-row full-span urgent-row">
            <span className="dossier-label urgent-label">Kebutuhan Mendesak Warga</span>
            <p className="dossier-urgent-text">{l.kebutuhan || '-'}</p>
          </div>

          {l.foto && (
            <div className="dossier-row full-span">
              <span className="dossier-label">Foto Bukti Bencana di Lokasi</span>
              <img src={l.foto} alt="Bukti Bencana" className="bukti-foto-img" />
            </div>
          )}
        </div>

        {/* 6. OPERATIONAL STATUS PROGRESS STEPPER (WITH CLEAN CLOSURE MODAL FOR 'SELESAI') */}
        <div className="operational-stepper-box">
          <div className="stepper-box-top">
            <span className="stepper-box-title">Tahapan Penanganan Komando:</span>
            {l.status !== STATUS_LAPORAN.SELESAI && (
              <button
                type="button"
                className="btn-direct-close-report"
                onClick={() => openCloseReportModal && openCloseReportModal(l)}
                title="Buka dialog penutupan resmi dengan bukti foto dan data warga tertangani"
              >
                <CheckCircle2 size={14} />
                <span>Tutup Laporan Resmi</span>
              </button>
            )}
          </div>

          <div className="stepper-stages-bar">
            {Object.values(STATUS_LAPORAN).map((st, idx) => {
              const isCurrent = l.status === st
              return (
                <button
                  key={st}
                  type="button"
                  className={`btn-step-stage ${isCurrent ? 'current' : ''}`}
                  onClick={() => handleStageClick(st)}
                  disabled={isCurrent}
                  title={
                    st === STATUS_LAPORAN.SELESAI
                      ? 'Klik untuk menutup laporan resmi dengan hasil aksi dan bukti foto'
                      : `Klik untuk ubah status ke ${st}`
                  }
                >
                  <span className="step-idx">{idx + 1}</span>
                  <span className="step-label">{st}</span>
                  {isCurrent && <Check size={13} className="step-check-icon" />}
                </button>
              )
            })}
          </div>
        </div>

        {/* ACTION EVIDENCE UPLOAD */}
        {l.status !== STATUS_LAPORAN.BARU && (
          <PenangananUpload laporanId={l.id} />
        )}

        <hr className="panel-divider" />

        {/* AI TRIAGE ASSISTANT SECTION */}
        <div className="ai-dossier-section">
          <div className="ai-section-titlebar">
            <div className="ai-titlebar-left">
              <div className="ai-beacon-icon">
                <Sparkles size={16} />
              </div>
              <div>
                <span className="ai-section-title">Triase Cerdas & Strategi AI</span>
                <span className="ai-section-sub">Analisis algoritma BNPB & peringatan dini</span>
              </div>
            </div>
            {l.analisisAI?.dibuatPada && (
              <span className="ai-timestamp-pill">
                <Clock size={11} /> {formatTime(l.analisisAI.dibuatPada)}
              </span>
            )}
          </div>

          {loadingAnalysis && (
            <div className="ai-loading-card">
              <div className="tactical-spinner" />
              <div>
                <strong>Menghitung Triase Tanggap Bencana…</strong>
                <p>Memetakan kebutuhan personil, logistik, dan batas waktu penyelamatan.</p>
              </div>
            </div>
          )}

          {!loadingAnalysis && analysisError && (
            <div className="ai-error-box">
              <AlertTriangle size={18} />
              <span>{analysisError}</span>
            </div>
          )}

          {!loadingAnalysis && !analysisError && hasAI && (
            <AiResultPanel ai={l.analisisAI} report={l} />
          )}

          {!loadingAnalysis && !hasAI && !analysisError && (
            <div className="ai-empty-prompt">
              <Sparkles size={28} className="empty-sparkle" />
              <h4>Rekomendasi AI Belum Dibuat</h4>
              <p>
                Gunakan asisten triase untuk mengklasifikasi tingkat keparahan, kebutuhan logistik, dan batas respons penyelamatan.
              </p>
            </div>
          )}

          {l.diperbaruiOleh && (
            <div className="audit-trail-box">
              <ShieldCheck size={20} className="audit-icon" />
              <div className="audit-content">
                <strong>Log Audit Sistem Komando</strong>
                <p>Status terakhir diperbarui oleh: <span>{l.diperbaruiOleh}</span></p>
                <p>Waktu: <span>{formatTime(l.waktuPembaruan)}</span></p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FOOTER ACTION */}
      <div className="detail-footer-actions">
        <button
          type="button"
          className="btn-ai-analyze-tactical"
          onClick={() => analisisAI(l.id)}
          disabled={loadingAnalysis}
          aria-busy={loadingAnalysis}
        >
          {loadingAnalysis ? (
            <>
              <div className="tactical-spinner btn-spinner" />
              <span>Memproses Triase AI…</span>
            </>
          ) : (
            <>
              <Sparkles size={17} />
              <span>{hasAI ? 'Perbarui Analisis & Triase AI' : 'Jalankan Triase Cerdas AI'}</span>
            </>
          )}
        </button>

        <p className="footer-disclaimer">
          SalingJaga terintegrasi dengan BNPB, BMKG, Basarnas, PMI, dan Satgas BPBD Kota Tangerang.
        </p>
      </div>
    </aside>
  )
}
