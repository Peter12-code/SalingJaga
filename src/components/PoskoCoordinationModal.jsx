import { useState } from 'react'
import {
  Building2,
  Users,
  Compass,
  Package,
  AlertTriangle,
  Plus,
  PhoneCall,
  Search,
  X,
  CheckCircle2,
  Sparkles,
  Sliders,
  Bed,
  UserPlus,
  UserMinus,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import './PoskoCoordinationModal.css'

export default function PoskoCoordinationModal({ isOpen, onClose, onOpenAddPosko, onFocusPoskoOnMap }) {
  const {
    poskoList = [],
    setActiveTab,
    bpbdWilayah = 'Tangerang',
    updatePoskoKapasitas,
    showNotif,
    catatAktivitas,
  } = useApp()

  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('semua') // 'semua' | 'kritis' | 'tersedia'

  // State untuk modal edit kapasitas
  const [editingPosko, setEditingPosko] = useState(null)
  const [editKapasitas, setEditKapasitas] = useState(0)
  const [editTerisi, setEditTerisi] = useState(0)
  const [editKebutuhan, setEditKebutuhan] = useState('')

  if (!isOpen) return null

  // Posko pengungsian
  const shelterList = poskoList.map((p) => {
    const totalCap = Number(p.kapasitas || 0)
    const filled = Number(p.terisi || 0)
    const remaining = Math.max(0, totalCap - filled)
    const ratio = totalCap > 0 ? filled / totalCap : 0
    const isFullOrCritical = ratio >= 0.85
    const needs = p.kebutuhanTerdesak || 'Makanan siap saji, Matras & selimut, Air bersih galon, Suplemen & P3K dasar'
    return {
      ...p,
      totalCap,
      filled,
      remaining,
      ratio,
      isFullOrCritical,
      needs,
    }
  })

  const totalCapAll = shelterList.reduce((acc, p) => acc + p.totalCap, 0)
  const totalFilledAll = shelterList.reduce((acc, p) => acc + p.filled, 0)
  const totalRemainingAll = Math.max(0, totalCapAll - totalFilledAll)
  const criticalCount = shelterList.filter((p) => p.isFullOrCritical).length

  const filteredShelters = shelterList.filter((p) => {
    if (filterStatus === 'kritis' && !p.isFullOrCritical) return false
    if (filterStatus === 'tersedia' && p.isFullOrCritical) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const text = `${p.nama || ''} ${p.alamat || ''} ${p.needs || ''} ${p.koordinator || ''}`.toLowerCase()
      return text.includes(q)
    }
    return true
  })

  const handleLihatPeta = (posko) => {
    onClose()
    if (setActiveTab) setActiveTab('map')
    if (onFocusPoskoOnMap) {
      setTimeout(() => onFocusPoskoOnMap(posko), 150)
    }
  }

  const handlePasokLogistik = () => {
    onClose()
    if (setActiveTab) setActiveTab('logistics')
  }

  const handleOpenManageCapacity = (posko) => {
    setEditingPosko(posko)
    setEditKapasitas(posko.totalCap || posko.kapasitas || 0)
    setEditTerisi(posko.filled || posko.terisi || 0)
    setEditKebutuhan(posko.needs || posko.kebutuhanTerdesak || '')
  }

  const addKapasitas = (amount) => {
    setEditKapasitas((prev) => Math.max(1, Number(prev) + amount))
  }

  const addTerisi = (amount) => {
    setEditTerisi((prev) => Math.max(0, Number(prev) + amount))
  }

  const handleSaveCapacity = (e) => {
    e?.preventDefault()
    if (!editingPosko) return
    const finalCap = Math.max(1, Number(editKapasitas))
    const finalTerisi = Math.max(0, Number(editTerisi))
    const remaining = Math.max(0, finalCap - finalTerisi)

    if (updatePoskoKapasitas) {
      updatePoskoKapasitas(editingPosko.id, {
        kapasitas: finalCap,
        terisi: finalTerisi,
        kebutuhanTerdesak: editKebutuhan,
      })
    }

    if (catatAktivitas) {
      catatAktivitas(
        'kapasitas_posko_diperbarui',
        `Memperbarui kapasitas ${editingPosko.nama}: Daya Tampung ${finalCap} Jiwa, Terisi ${finalTerisi} Jiwa (Sisa ${remaining} Jiwa)`
      )
    }

    if (showNotif) {
      showNotif(`Daya tampung ${editingPosko.nama} berhasil diperbarui! Sisa siap tampung: ${remaining} jiwa.`)
    }

    setEditingPosko(null)
  }

  return (
    <div
      className="posko-modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Modal Pusat Koordinasi Posko"
    >
      <div className="posko-modal-container">
        {/* Header */}
        <div className="posko-modal-header">
          <div className="posko-header-left">
            <div className="posko-header-icon-badge">
              <Building2 size={22} />
            </div>
            <div>
              <div className="posko-header-eyebrow">
                KOMANDO EVAKUASI · BPBD KOTA {bpbdWilayah.toUpperCase()}
              </div>
              <h2 className="posko-modal-title">Pusat Koordinasi Posko</h2>
            </div>
          </div>

          <div className="posko-header-actions">
            <button
              type="button"
              className="btn-posko-add-trigger"
              onClick={() => {
                onClose()
                if (onOpenAddPosko) onOpenAddPosko()
              }}
            >
              <Plus size={15} />
              <span>Tambah Posko Baru</span>
            </button>
            <button
              type="button"
              className="btn-posko-close"
              onClick={onClose}
              aria-label="Tutup pusat koordinasi posko"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Ringkasan Kapasitas Wilayah */}
        <div className="posko-metrics-row">
          <div className="metric-card-posko">
            <span className="metric-icon-wrap total">
              <Building2 size={18} />
            </span>
            <div className="metric-meta">
              <span className="metric-val">{shelterList.length}</span>
              <span className="metric-lbl">Titik Posko Terdaftar</span>
            </div>
          </div>

          <div className="metric-card-posko">
            <span className="metric-icon-wrap remaining">
              <Users size={18} />
            </span>
            <div className="metric-meta">
              <span className="metric-val text-green">{totalRemainingAll.toLocaleString('id-ID')}</span>
              <span className="metric-lbl">Total Kapasitas Tersisa (Jiwa)</span>
            </div>
          </div>

          <div className="metric-card-posko">
            <span className="metric-icon-wrap critical">
              <AlertTriangle size={18} />
            </span>
            <div className="metric-meta">
              <span className={`metric-val ${criticalCount > 0 ? 'text-red' : 'text-green'}`}>
                {criticalCount}
              </span>
              <span className="metric-lbl">Posko Kapasitas Kritis (≥85%)</span>
            </div>
          </div>
        </div>

        {/* Transparency Banner: Penjelasan Asal Perhitungan Kapasitas */}
        <div className="posko-formula-ribbon">
          <Sparkles size={14} className="formula-icon" />
          <span>
            <strong>Perhitungan Otomatis:</strong> Total Daya Tampung ({totalCapAll.toLocaleString('id-ID')} Jiwa) − Terisi ({totalFilledAll.toLocaleString('id-ID')} Jiwa) = <strong className="formula-highlight">{totalRemainingAll.toLocaleString('id-ID')} Jiwa Siap Tampung</strong>. Klik tombol <em>"Kelola Kapasitas"</em> di kartu posko mana pun untuk menambah velbed/tenda darurat atau mencatat warga masuk/pulang.
          </span>
        </div>

        {/* Toolbar & Filter */}
        <div className="posko-toolbar">
          <div className="posko-search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Cari posko, alamat, atau kebutuhan logistik..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="posko-filter-tabs">
            <button
              type="button"
              className={`filter-tab-btn ${filterStatus === 'semua' ? 'active' : ''}`}
              onClick={() => setFilterStatus('semua')}
            >
              Semua ({shelterList.length})
            </button>
            <button
              type="button"
              className={`filter-tab-btn ${filterStatus === 'kritis' ? 'active' : ''}`}
              onClick={() => setFilterStatus('kritis')}
            >
              Kapasitas Kritis ({criticalCount})
            </button>
            <button
              type="button"
              className={`filter-tab-btn ${filterStatus === 'tersedia' ? 'active' : ''}`}
              onClick={() => setFilterStatus('tersedia')}
            >
              Siap Tampung ({shelterList.length - criticalCount})
            </button>
          </div>
        </div>

        {/* Daftar Posko Koordinasi */}
        <div className="posko-cards-scroll">
          {filteredShelters.length === 0 ? (
            <div className="posko-empty-state">
              <Building2 size={36} />
              <h4>Tidak ada posko yang cocok</h4>
              <p>Periksa kata kunci pencarian atau sesuaikan filter status.</p>
            </div>
          ) : (
            <div className="posko-grid-cards">
              {filteredShelters.map((item) => {
                const percent = Math.round(item.ratio * 100)
                const isVeryFull = percent >= 90
                return (
                  <article key={item.id} className="posko-coordination-card">
                    {/* Top Row: Nama & Status Kapasitas */}
                    <div className="posko-card-header">
                      <div>
                        <div className="posko-card-ident">
                          <span className="posko-id">{item.id}</span>
                          <span className="posko-badge-tag">{item.kategori?.toUpperCase() || 'POSKO'}</span>
                        </div>
                        <h4 className="posko-card-name">{item.nama}</h4>
                        <p className="posko-card-address">{item.alamat || 'Kota Tangerang'}</p>
                      </div>

                      <div className="posko-capacity-pill-box">
                        <span className={`capacity-status-chip ${isVeryFull ? 'critical' : item.isFullOrCritical ? 'warning' : 'safe'}`}>
                          {item.remaining === 0 ? 'Penuh 100%' : `${item.remaining} Jiwa Tersisa`}
                        </span>
                        <small className="capacity-sub-ratio">
                          Terisi {item.filled} / {item.totalCap} ({percent}%)
                        </small>
                      </div>
                    </div>

                    {/* Progress Bar Keterisian */}
                    <div className="posko-progress-wrapper">
                      <div className="posko-progress-bar">
                        <div
                          className={`progress-fill ${isVeryFull ? 'fill-red' : item.isFullOrCritical ? 'fill-amber' : 'fill-green'}`}
                          style={{ width: `${Math.min(100, percent)}%` }}
                        />
                      </div>
                    </div>

                    {/* KEBUTUHAN TERDESAK */}
                    <div className="posko-urgent-needs-box">
                      <div className="urgent-needs-header">
                        <AlertTriangle size={13} className="needs-icon-warn" />
                        <span className="urgent-needs-label">Kebutuhan Terdesak Posko:</span>
                      </div>
                      <p className="urgent-needs-text">{item.needs}</p>
                    </div>

                    {/* Fasilitas & Koordinator */}
                    <div className="posko-footer-meta">
                      <div className="posko-contact-pill">
                        <PhoneCall size={12} />
                        <span>{item.kontak || 'Satgas BPBD (0812-9988-7711)'}</span>
                      </div>

                      {item.fasilitas && (
                        <div className="posko-facilities-preview">
                          <span>Fasilitas: {Array.isArray(item.fasilitas) ? item.fasilitas.slice(0, 3).join(' · ') : item.fasilitas}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions: Tombol Melihat Lokasi di Peta, Kelola Kapasitas, & Pasok Logistik */}
                    <div className="posko-card-actions">
                      <button
                        type="button"
                        className="btn-posko-view-map"
                        onClick={() => handleLihatPeta(item)}
                        title="Tinjau langsung titik koordinat posko di Peta GIS"
                      >
                        <Compass size={14} />
                        <span>Peta</span>
                      </button>

                      <button
                        type="button"
                        className="btn-posko-manage-capacity"
                        onClick={() => handleOpenManageCapacity(item)}
                        title="Kelola daya tampung dan perbarui jumlah pengungsi saat ini"
                      >
                        <Sliders size={14} />
                        <span>Kelola Kapasitas</span>
                      </button>

                      <button
                        type="button"
                        className="btn-posko-supply-logistics"
                        onClick={handlePasokLogistik}
                        title="Buka Gudang Logistik untuk mengirimkan bantuan ke posko ini"
                      >
                        <Package size={14} />
                        <span>Logistik</span>
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="posko-modal-footer">
          <span className="posko-footer-count">
            Menampilkan <strong>{filteredShelters.length}</strong> titik posko wilayah Kota {bpbdWilayah}
          </span>
          <button type="button" className="btn-posko-close-action" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* SUB-MODAL: KELOLA KAPASITAS & JUMLAH PENGUNGSI POSKO (BPBD)    */}
      {/* ============================================================== */}
      {editingPosko && (
        <div
          className="posko-edit-modal-backdrop"
          onClick={(e) => e.target === e.currentTarget && setEditingPosko(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="posko-edit-modal-box">
            <div className="posko-edit-modal-header">
              <div className="posko-edit-header-title">
                <div className="posko-edit-icon-tag">
                  <Sliders size={20} />
                </div>
                <div>
                  <h3 className="posko-edit-main-title">Kelola Kapasitas & Pengungsian</h3>
                  <p className="posko-edit-sub-title">
                    {editingPosko.nama} <span className="posko-edit-badge">{editingPosko.id}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="posko-edit-close-btn"
                onClick={() => setEditingPosko(null)}
                aria-label="Tutup edit kapasitas"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCapacity} className="posko-edit-form">
              {/* Live Calculation Preview Banner */}
              <div className="posko-live-calc-banner">
                <div className="calc-col">
                  <span className="calc-label">Daya Tampung Max</span>
                  <span className="calc-val">{Number(editKapasitas).toLocaleString('id-ID')} Jiwa</span>
                </div>
                <span className="calc-operator">−</span>
                <div className="calc-col">
                  <span className="calc-label">Pengungsi Terisi</span>
                  <span className="calc-val text-amber">{Number(editTerisi).toLocaleString('id-ID')} Jiwa</span>
                </div>
                <span className="calc-operator">=</span>
                <div className="calc-col">
                  <span className="calc-label">Sisa Kuota Siap Tampung</span>
                  <span className={`calc-val ${(editKapasitas - editTerisi) <= 0 ? 'text-red' : 'text-green'}`}>
                    {Math.max(0, editKapasitas - editTerisi).toLocaleString('id-ID')} Jiwa
                  </span>
                </div>
              </div>

              {/* Progress Bar Simulasi */}
              <div className="posko-edit-sim-progress">
                {(() => {
                  const cap = Math.max(1, Number(editKapasitas))
                  const filled = Math.max(0, Number(editTerisi))
                  const pct = Math.round((filled / cap) * 100)
                  return (
                    <>
                      <div className="sim-progress-bar">
                        <div
                          className={`sim-progress-fill ${pct >= 90 ? 'fill-red' : pct >= 80 ? 'fill-amber' : 'fill-green'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <div className="sim-progress-meta">
                        <span>Status Keterisian: <strong>{pct}%</strong></span>
                        <span className={pct >= 90 ? 'text-red' : pct >= 80 ? 'text-amber' : 'text-green'}>
                          {pct >= 95 ? '⚠️ Penuh 100%' : pct >= 85 ? '⚠️ Kapasitas Kritis' : '✓ Siap Tampung'}
                        </span>
                      </div>
                    </>
                  )
                })()}
              </div>

              {/* SECTION 1: DAYA TAMPUNG MAKSIMAL (TAMBAH VELBED / TENDA) */}
              <div className="posko-edit-field-group">
                <label className="posko-edit-label">
                  <span className="label-bold">Daya Tampung Maksimal (Total Ranjang / Velbed Fisik)</span>
                  <small className="posko-edit-hint">Kapasitas maksimal yang mampu ditampung lokasi ini</small>
                </label>
                <div className="posko-input-with-stepper">
                  <input
                    type="number"
                    min="1"
                    className="posko-number-input"
                    value={editKapasitas}
                    onChange={(e) => setEditKapasitas(e.target.value)}
                    required
                  />
                  <span className="unit-suffix">Jiwa</span>
                </div>
                <div className="posko-quick-adjust-row">
                  <span className="quick-adjust-label">Tambah Daya Tampung:</span>
                  <button type="button" className="btn-quick-chip" onClick={() => addKapasitas(20)}>
                    <Bed size={12} /> +20 Velbed
                  </button>
                  <button type="button" className="btn-quick-chip" onClick={() => addKapasitas(50)}>
                    <Building2 size={12} /> +50 Tenda BNPB
                  </button>
                  <button type="button" className="btn-quick-chip" onClick={() => addKapasitas(100)}>
                    <Plus size={12} /> +100 Barak TNI
                  </button>
                </div>
              </div>

              {/* SECTION 2: JUMLAH WARGA TERISI (EVAKUASI MASUK / KELUAR) */}
              <div className="posko-edit-field-group">
                <label className="posko-edit-label">
                  <span className="label-bold">Jumlah Pengungsi Terisi Saat Ini</span>
                  <small className="posko-edit-hint">Data warga yang saat ini menginap/mengungsi di posko</small>
                </label>
                <div className="posko-input-with-stepper">
                  <input
                    type="number"
                    min="0"
                    className="posko-number-input"
                    value={editTerisi}
                    onChange={(e) => setEditTerisi(e.target.value)}
                    required
                  />
                  <span className="unit-suffix">Jiwa</span>
                </div>
                <div className="posko-quick-adjust-row">
                  <span className="quick-adjust-label">Catat Masuk / Pulang:</span>
                  <button type="button" className="btn-quick-chip green" onClick={() => addTerisi(5)}>
                    <UserPlus size={12} /> +5 Warga
                  </button>
                  <button type="button" className="btn-quick-chip green" onClick={() => addTerisi(15)}>
                    <Users size={12} /> +15 Rombongan
                  </button>
                  <button type="button" className="btn-quick-chip orange" onClick={() => addTerisi(-5)}>
                    <UserMinus size={12} /> -5 Pulang
                  </button>
                  <button type="button" className="btn-quick-chip orange" onClick={() => addTerisi(-15)}>
                    <UserMinus size={12} /> -15 Relokasi
                  </button>
                </div>
              </div>

              {/* SECTION 3: KEBUTUHAN TERDESAK */}
              <div className="posko-edit-field-group">
                <label className="posko-edit-label">
                  <span className="label-bold">Kebutuhan Terdesak Posko</span>
                  <small className="posko-edit-hint">Catatan logistik & medis darurat untuk tim suplai BPBD</small>
                </label>
                <textarea
                  rows="2"
                  className="posko-textarea-input"
                  value={editKebutuhan}
                  onChange={(e) => setEditKebutuhan(e.target.value)}
                  placeholder="Contoh: Susu balita, 50 matras tidur, 800 liter air mineral, selimut"
                />
              </div>

              {/* ACTION BUTTONS */}
              <div className="posko-edit-actions">
                <button type="button" className="btn-cancel-edit" onClick={() => setEditingPosko(null)}>
                  Batal
                </button>
                <button type="submit" className="btn-submit-edit">
                  <CheckCircle2 size={16} />
                  <span>Simpan Pembaruan Kapasitas</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
