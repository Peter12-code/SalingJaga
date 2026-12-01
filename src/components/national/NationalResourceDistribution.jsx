import { useState } from 'react'
import {
  Truck,
  Plane,
  Clock,
  CheckCircle2,
  MapPin,
  FileText,
  User,
  ShieldCheck,
  ChevronRight,
  PackageCheck,
  X,
  Building2,
  Check,
  Camera,
  Image,
  UploadCloud,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import './NationalResourceDistribution.css'

export default function NationalResourceDistribution() {
  const { distribusiNasionalList = [], tandaiBantuanTiba, showNotif } = useApp()

  // Arrival Confirmation Modal State
  const [selectedItemForArrival, setSelectedItemForArrival] = useState(null)
  const [poskoPenerimaInput, setPoskoPenerimaInput] = useState('')
  const [petugasPenerimaInput, setPetugasPenerimaInput] = useState('Koordinator Logistik BPBD Lapangan')
  const [catatanPenerimaanInput, setCatatanPenerimaanInput] = useState('Diterima lengkap, segel utuh, dan siap didistribusikan ke pengungsi.')
  const [operatorInput, setOperatorInput] = useState('Pusdalops BNPB Pusat - Satgas Logistik')
  
  // Lampiran Bukti Foto Serah Terima Fisik
  const [fotoBuktiPreview, setFotoBuktiPreview] = useState('https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80')
  const [fotoFileName, setFotoFileName] = useState('dokumentasi-serah-terima-posko.jpg')

  const PRESET_EVIDENCE_PHOTOS = [
    {
      label: '📦 Serah Terima Logistik di Posko',
      url: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: '🚚 Bongkar Muatan Truk Armada',
      url: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: '⛺ Pendirian Tenda Pengungsi Lapangan',
      url: 'https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=800&q=80',
    },
    {
      label: '📄 Berita Acara Serah Terima (BAST)',
      url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
    },
  ]

  const getModaIcon = (moda) => {
    if (/pesawat|hercules|udara/i.test(moda)) return <Plane size={16} />
    return <Truck size={16} />
  }

  const openArrivalModal = (item) => {
    setSelectedItemForArrival(item)
    setPoskoPenerimaInput(item.tujuan || 'Posko Induk BPBD Terkait')
    setPetugasPenerimaInput('Koordinator Logistik BPBD Lapangan')
    setCatatanPenerimaanInput('Diterima lengkap, segel utuh, dan siap didistribusikan ke pengungsi.')
    setOperatorInput('Pusdalops BNPB Pusat - Satgas Logistik')
    setFotoBuktiPreview('https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80')
    setFotoFileName('dokumentasi-serah-terima-posko.jpg')
  }

  const processFile = (file) => {
    if (!file) return
    if (!file.type || !file.type.startsWith('image/')) {
      alert('Format file tidak didukung. Harap pilih gambar (JPG, PNG, WEBP).')
      return
    }
    setFotoFileName(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      setFotoBuktiPreview(ev.target.result)
    }
    reader.readAsDataURL(file)
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files && e.target.files[0]
    if (file) {
      processFile(file)
    }
  }

  const handleConfirmArrival = () => {
    if (!selectedItemForArrival) return

    if (!fotoBuktiPreview) {
      alert('Peringatan: Lampiran foto bukti serah terima fisik (BAST) wajib disertakan.')
      return
    }

    tandaiBantuanTiba(selectedItemForArrival.id, {
      poskoPenerima: poskoPenerimaInput,
      catatanPenerimaan: `${catatanPenerimaanInput} (Diterima oleh: ${petugasPenerimaInput})`,
      operator: operatorInput,
      fotoBukti: fotoBuktiPreview,
    })

    if (showNotif) {
      showNotif(`📦 Konfirmasi penerimaan #${selectedItemForArrival.id} berhasil dicatat resmi dengan lampiran foto bukti.`, 'success')
    }

    setSelectedItemForArrival(null)
  }

  return (
    <section className="national-distribution-section" aria-label="Distribusi sumber daya nasional">
      {/* SECTION HEADER */}
      <div className="distribution-header">
        <div className="dist-header-left">
          <div className="dist-icon-badge">
            <Truck size={22} />
          </div>
          <div>
            <div className="dist-eyebrow">PEMANTAUAN LOGISTIK & LOGISTICS PIPELINE</div>
            <h3 className="dist-title">Distribusi Sumber Daya & Armada Nasional</h3>
            <span className="dist-sub">
              Lacak pergerakan bantuan logistik darurat, alat berat, dan tim medis dari Gudang Pusat BNPB ke posko daerah terdampak
            </span>
          </div>
        </div>

        <div className="dist-counter-badge">
          <span className="dist-beacon-dot" />
          <span>{distribusiNasionalList.filter((d) => d.status !== 'Tiba di Posko').length} Pengiriman Aktif Bergerak</span>
        </div>
      </div>

      {/* DISTRIBUTION CARDS */}
      <div className="distribution-cards-grid">
        {distribusiNasionalList.map((item) => {
          const isArrived = item.status === 'Tiba di Posko'

          return (
            <div key={item.id} className={`distribution-tracking-card ${isArrived ? 'arrived' : ''}`}>
              {/* TOP HEADER */}
              <div className="dist-card-top">
                <div className="dist-manifest-group">
                  <span className="manifest-id">{item.id}</span>
                  <span className="manifest-code">{item.noManifest}</span>
                </div>
                <span className={`dist-status-pill ${isArrived ? 'status-arrived' : 'status-in-transit'}`}>
                  {item.status}
                </span>
              </div>

              {/* CARGO & TRANSPORT MODE */}
              <div className="dist-cargo-info">
                <h4 className="cargo-title">{item.namaBantuan}</h4>
                <div className="transport-mode-row">
                  <span className="mode-chip">
                    {getModaIcon(item.moda)}
                    <span>{item.moda}</span>
                  </span>
                  <span className="eta-chip">
                    <Clock size={13} /> ETA: <strong>{item.eta}</strong>
                  </span>
                </div>
              </div>

              {/* ROUTE ORIGIN -> DESTINATION */}
              <div className="dist-route-stepper">
                <div className="route-point">
                  <div className="point-dot origin" />
                  <div className="point-details">
                    <span className="point-type">Asal Pengiriman:</span>
                    <strong className="point-name">{item.asal}</strong>
                  </div>
                </div>

                <div className="route-arrow-connector">
                  <ChevronRight size={18} />
                </div>

                <div className="route-point">
                  <div className="point-dot dest" />
                  <div className="point-details">
                    <span className="point-type">Tujuan Posko Daerah:</span>
                    <strong className="point-name">{item.tujuan}</strong>
                  </div>
                </div>
              </div>

              {/* PROGRESS BAR */}
              <div className="dist-progress-box">
                <div className="progress-labels-row">
                  <span>Progres Pengiriman</span>
                  <strong>{item.progresPersen}%</strong>
                </div>
                <div className="dist-progress-bar">
                  <div
                    className={`progress-fill ${isArrived ? 'fill-green' : 'fill-blue'}`}
                    style={{ width: `${item.progresPersen}%` }}
                  />
                </div>
              </div>

              {/* ARRIVAL NOTES IF ARRIVED */}
              {isArrived && item.catatanPenerima && (
                <div className="dist-arrived-notes-box">
                  <CheckCircle2 size={14} className="text-emerald" />
                  <span>{item.catatanPenerima}</span>
                </div>
              )}

              {/* PHOTO EVIDENCE IF ARRIVED */}
              {isArrived && item.fotoBukti && (
                <div className="dist-evidence-photo-box" style={{
                  marginTop: '10px',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  position: 'relative',
                  background: '#0f172a'
                }}>
                  <img
                    src={item.fotoBukti}
                    alt="Bukti Foto Serah Terima Fisik (BAST)"
                    style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: '6px 10px',
                    background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.88))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.72rem',
                    color: '#ffffff'
                  }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Camera size={13} className="text-emerald" />
                      <strong>Bukti Foto Fisik Serah Terima</strong>
                    </span>
                    <span style={{ background: 'rgba(16, 185, 129, 0.9)', padding: '2px 7px', borderRadius: '4px', fontWeight: 800 }}>
                      ✓ BAST Terverifikasi
                    </span>
                  </div>
                </div>
              )}

              {/* PIC & MANIFEST */}
              <div className="dist-meta-footer">
                <div className="dist-pic-info">
                  <User size={13} />
                  <span>PIC: {item.picPusat}</span>
                </div>

                {!isArrived ? (
                  <button
                    type="button"
                    className="btn-mark-arrived"
                    onClick={() => openArrivalModal(item)}
                    title="Buka dialog konfirmasi penerimaan dan serah terima ke posko BPBD"
                  >
                    <PackageCheck size={14} />
                    <span>Konfirmasi Tiba</span>
                  </button>
                ) : (
                  <span className="arrived-check-badge">
                    <CheckCircle2 size={13} />
                    <span>Telah Diterima & Diserahterimakan</span>
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* ARRIVAL CONFIRMATION MODAL */}
      {selectedItemForArrival && (
        <div className="arrival-modal-backdrop" onClick={() => setSelectedItemForArrival(null)}>
          <div className="arrival-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="arrival-modal-header">
              <div className="arrival-header-left">
                <div className="arrival-icon-badge">
                  <PackageCheck size={22} />
                </div>
                <div>
                  <div className="arrival-eyebrow">VERIFIKASI SERAH TERIMA LOGISTIK BENCANA</div>
                  <h3 className="arrival-modal-title">Konfirmasi Kedatangan Bantuan di Posko</h3>
                  <span className="arrival-modal-subtitle">
                    Manifest #{selectedItemForArrival.noManifest} · {selectedItemForArrival.namaBantuan}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="arrival-btn-close"
                onClick={() => setSelectedItemForArrival(null)}
                aria-label="Tutup Dialog"
              >
                <X size={20} />
              </button>
            </div>

            <div className="arrival-modal-body">
              {/* SUMMARY INFO */}
              <div className="arrival-summary-box">
                <div className="sum-item">
                  <span className="sum-label">Bantuan / Armada:</span>
                  <strong>{selectedItemForArrival.namaBantuan} ({selectedItemForArrival.moda})</strong>
                </div>
                <div className="sum-item">
                  <span className="sum-label">Rute Pengiriman:</span>
                  <span>{selectedItemForArrival.asal} ➔ {selectedItemForArrival.tujuan}</span>
                </div>
              </div>

              {/* FORM FIELDS */}
              <div className="arrival-form-group">
                <label className="arrival-label" htmlFor="poskoPenerima">
                  Posko Penerima Akhir:
                </label>
                <input
                  id="poskoPenerima"
                  type="text"
                  className="arrival-input"
                  value={poskoPenerimaInput}
                  onChange={(e) => setPoskoPenerimaInput(e.target.value)}
                />
              </div>

              <div className="arrival-form-group">
                <label className="arrival-label" htmlFor="petugasPenerima">
                  Nama / Jabatan Petugas Penerima di Posko BPBD:
                </label>
                <input
                  id="petugasPenerima"
                  type="text"
                  className="arrival-input"
                  value={petugasPenerimaInput}
                  onChange={(e) => setPetugasPenerimaInput(e.target.value)}
                  placeholder="Contoh: Budi Santoso (Koordinator Logistik Posko Induk)"
                />
              </div>

              <div className="arrival-form-group">
                <label className="arrival-label" htmlFor="catatanKondisi">
                  Catatan Kondisi Fisik Muatan & Pemeriksaan Segel:
                </label>
                <textarea
                  id="catatanKondisi"
                  rows={2}
                  className="arrival-textarea"
                  value={catatanPenerimaanInput}
                  onChange={(e) => setCatatanPenerimaanInput(e.target.value)}
                />
              </div>

              {/* LAMPIRAN BUKTI FOTO SERAH TERIMA FISIK / BAST */}
              <div className="arrival-form-group" style={{ marginBottom: '16px' }}>
                <label className="arrival-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>
                    <Camera size={14} className="text-emerald" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    Lampirkan Bukti Foto Serah Terima Fisik (BAST) <span style={{ color: '#ef4444' }}>*</span>:
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 700 }}>
                    Wajib Audit BNPB
                  </span>
                </label>

                {/* FILE INPUT + DRAG & DROP BOX + PRESETS */}
                <div
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                      processFile(e.dataTransfer.files[0])
                    }
                  }}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    marginTop: '6px',
                    padding: '12px',
                    border: '1.5px dashed rgba(59, 130, 246, 0.4)',
                    borderRadius: '10px',
                    background: 'rgba(59, 130, 246, 0.04)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      id="bastPhotoUpload"
                      style={{ display: 'none' }}
                      accept="image/*"
                      onChange={handlePhotoUpload}
                    />
                    <label
                      htmlFor="bastPhotoUpload"
                      title="Klik untuk memilih foto dari komputer atau drag-and-drop file foto gambar ke sini"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: 'linear-gradient(135deg, #0284c7, #0369a1)',
                        border: 'none',
                        color: '#ffffff',
                        padding: '7px 14px',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)'
                      }}
                    >
                      <UploadCloud size={15} />
                      <span>Upload Foto BAST dari Komputer (Desktop)</span>
                    </label>

                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      📁 {fotoFileName || 'Seret foto ke kotak ini'}
                    </span>
                  </div>

                  {/* PRESET SAMPLES UNTUK DEMO CEPAT */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Atau pilih sampel bukti:</span>
                    {PRESET_EVIDENCE_PHOTOS.map((p) => {
                      const isSelected = fotoBuktiPreview === p.url
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setFotoBuktiPreview(p.url)
                            setFotoFileName(p.label)
                          }}
                          style={{
                            background: isSelected ? 'rgba(16, 185, 129, 0.2)' : 'var(--surface-hover)',
                            border: `1px solid ${isSelected ? '#10b981' : 'var(--border-subtle)'}`,
                            color: isSelected ? '#10b981' : 'var(--text-muted)',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 650,
                            cursor: 'pointer'
                          }}
                        >
                          {p.label}
                        </button>
                      )
                    })}
                  </div>

                  {/* LIVE PREVIEW CONTAINER */}
                  {fotoBuktiPreview && (
                    <div style={{
                      position: 'relative',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      height: '130px',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      marginTop: '4px'
                    }}>
                      <img
                        src={fotoBuktiPreview}
                        alt="Preview Bukti Foto Serah Terima"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'rgba(16, 185, 129, 0.92)',
                        color: '#ffffff',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}>
                        <Check size={12} />
                        <span>Foto Terlampir & Siap Verifikasi</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="arrival-form-group">
                <label className="arrival-label" htmlFor="operatorVerifikator">
                  Akun Petugas Verifikasi BNPB:
                </label>
                <input
                  id="operatorVerifikator"
                  type="text"
                  className="arrival-input"
                  value={operatorInput}
                  onChange={(e) => setOperatorInput(e.target.value)}
                />
              </div>
            </div>

            <div className="arrival-modal-footer">
              <button
                type="button"
                className="btn-arrival-cancel"
                onClick={() => setSelectedItemForArrival(null)}
              >
                Batalkan
              </button>

              <button
                type="button"
                className="btn-arrival-confirm"
                onClick={handleConfirmArrival}
              >
                <Check size={16} />
                <span>Konfirmasi Serah Terima Resmi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
