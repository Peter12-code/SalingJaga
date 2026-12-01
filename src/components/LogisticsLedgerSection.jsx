import { useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  Package,
  Camera,
  Boxes,
  CheckCircle2,
  AlertTriangle,
  Check,
  Plus,
  X,
  Truck,
  MapPin,
  Eye,
  UploadCloud,
  Building2,
  Plane,
  Clock,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import RequestBNPBSupportModal from './RequestBNPBSupportModal'
import './LogisticsLedgerSection.css'

export default function LogisticsLedgerSection() {
  const {
    logistikList,
    setDonationModalOpen,
    setDonationTargetItem,
    userRole,
    isAuthenticated,
    konfirmasiDonasi,
    updateStatusTahapDonasi,
    tolakDonasi,
    tambahKebutuhanLogistik,
    distribusiNasionalList = [],
    tandaiBantuanTiba,
    showNotif,
  } = useApp()

  const [filterCat, setFilterCat] = useState('Semua')
  const [fotoBuktiDonasi, setFotoBuktiDonasi] = useState({})
  const [previewPhotoModal, setPreviewPhotoModal] = useState(null)
  const [isBnpbModalOpen, setIsBnpbModalOpen] = useState(false)

  // Modal Input Kebutuhan Posko Baru oleh Petugas / Koordinator
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newNama, setNewNama] = useState('')
  const [newKategori, setNewKategori] = useState('Pangan')
  const [newSatuan, setNewSatuan] = useState('Paket')
  const [newTarget, setNewTarget] = useState('100')
  const [newUrgensi, setNewUrgensi] = useState('kritis')
  const [newLokasiTujuan, setNewLokasiTujuan] = useState('Posko Pengungsian Balai Warga RW 06')
  const [newKeterangan, setNewKeterangan] = useState('')

  const handleCreateNeed = (e) => {
    e.preventDefault()
    if (!newNama.trim()) return

    if (tambahKebutuhanLogistik) {
      tambahKebutuhanLogistik({
        nama: newNama.trim(),
        kategori: newKategori,
        satuan: newSatuan.trim() || 'Paket',
        target: Number(newTarget) || 50,
        urgensi: newUrgensi,
        lokasiTujuan: newLokasiTujuan.trim(),
        keterangan: newKeterangan.trim() || 'Kebutuhan mendesak penyintas posko pengungsian.',
        diinputOleh: 'Koordinator Logistik Posko (Satgas BPBD)',
      })
    }

    // Reset Form & Tutup Modal
    setNewNama('')
    setNewKeterangan('')
    setIsAddModalOpen(false)
  }

  const totalPendingDonasi = (logistikList || []).reduce(
    (acc, i) => acc + (i.menungguVerifikasi?.length || 0),
    0
  )

  const categories = [
    'Semua',
    ...(totalPendingDonasi > 0 ? ['Menunggu Verifikasi'] : []),
    'Evakuasi',
    'Pangan',
    'Medis',
    'Shelter',
    'Khusus Balita',
    'Sandang',
  ]

  const filtered = filterCat === 'Menunggu Verifikasi'
    ? logistikList.filter((i) => i.menungguVerifikasi && i.menungguVerifikasi.length > 0)
    : filterCat === 'Semua'
    ? logistikList
    : logistikList.filter((i) => i.kategori === filterCat)

  const handleDonate = (item) => {
    setDonationTargetItem(item)
    setDonationModalOpen(true)
  }

  const criticalItemsCount = logistikList.filter((i) => i.urgensi === 'kritis').length

  return (
    <div className="logistics-section-wrapper">
      {/* SECTION HEADER */}
      <div className="section-head-bar">
        <div className="head-bar-info">
          <div className="head-bar-icon-wrap icon-purple">
            <Package size={22} />
          </div>
          <div>
            <h2 className="l-section-title">Pusat Logistik & Gudang Bantuan Darurat</h2>
            <p className="l-section-sub">
              Pelacakan akuntabel stok sembako, peralatan evakuasi, medis, dan pasokan penyintas bencana
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div className="l-stats-pill">
            <span className="l-stats-dot" />
            <span>Total: <strong>{logistikList.length} Kebutuhan</strong> ({criticalItemsCount} Urgensi Kritis)</span>
          </div>
          <button
            type="button"
            className="btn-create-need-action"
            onClick={() => setIsBnpbModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 15px',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(2, 132, 199, 0.25)',
              transition: 'all 0.2s',
            }}
          >
            <Building2 size={15} />
            <span>+ Minta Bantuan BNPB Pusat</span>
          </button>
          <button
            type="button"
            className="btn-create-need-action"
            onClick={() => setIsAddModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '9px 15px',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(22, 163, 74, 0.25)',
              transition: 'all 0.2s',
            }}
          >
            <Plus size={15} />
            <span>+ Input Kebutuhan Posko Baru</span>
          </button>
        </div>
      </div>

      {/* FILTER TOOLBAR */}
      <div className="l-filter-toolbar">
        {categories.map((c) => {
          const count = c === 'Semua'
            ? logistikList.length
            : c === 'Menunggu Verifikasi'
            ? totalPendingDonasi
            : logistikList.filter((i) => i.kategori === c).length
          return (
            <button
              key={c}
              type="button"
              className={`l-filter-btn ${filterCat === c ? 'active' : ''} ${c === 'Menunggu Verifikasi' ? 'btn-filter-pending-tab' : ''}`}
              onClick={() => setFilterCat(c)}
            >
              <span>{c === 'Menunggu Verifikasi' ? '⏳ ' + c : c}</span>
              <span className={`l-filter-count ${c === 'Menunggu Verifikasi' ? 'count-pending-highlight' : ''}`}>{count}</span>
            </button>
          )
        })}
      </div>

      {/* BANNER PERINGATAN PENGESAHAN BANTUAN MASUK BPBD */}
      {totalPendingDonasi > 0 && (
        <div className="l-pending-alert-banner">
          <div className="l-pending-alert-content">
            <AlertTriangle size={20} className="text-amber" />
            <div>
              <strong>Ada {totalPendingDonasi} Pengajuan Bantuan Masuk Menunggu Pengesahan Fisik BPBD:</strong>
              <p>Bantuan dari warga belum masuk ke total stok resmi hingga petugas menekan tombol 'Sahkan'.</p>
            </div>
          </div>
          {filterCat !== 'Menunggu Verifikasi' && (
            <button
              type="button"
              className="btn-filter-pending-only"
              onClick={() => setFilterCat('Menunggu Verifikasi')}
            >
              Tinjau Sekarang ({totalPendingDonasi})
            </button>
          )}
        </div>
      )}

      {/* CARDS GRID */}
      <div className="l-cards-grid">
        {filtered.map((item) => {
          const pct = Math.min(100, Math.round((item.terkumpul / item.target) * 100))
          const isCritical = item.urgensi === 'kritis'

          return (
            <div key={item.id} className="l-item-card">
              <div className="l-card-top">
                <span className="l-cat-badge">{item.kategori}</span>
                <span className={`l-urgency-badge ${item.urgensi}`}>
                  {isCritical && <span className="urgency-ping-dot" />}
                  Urgensi {item.urgensi.toUpperCase()}
                </span>
              </div>

              <h3 className="l-item-title">{item.nama}</h3>
              <p className="l-item-desc">{item.keterangan}</p>

              <div className="l-progress-area">
                <div className="l-progress-header">
                  <span className="l-progress-label">Tingkat Pemenuhan:</span>
                  <span className="l-progress-pct">{pct}% Terpenuhi</span>
                </div>
                <div className="l-bar-track">
                  <div
                    className={`l-bar-fill ${pct >= 100 ? 'done' : isCritical ? 'danger' : 'normal'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="l-numbers-row">
                  <span>
                    Terkumpul: <strong>{item.terkumpul.toLocaleString('id-ID')}</strong> {item.satuan}
                  </span>
                  <span>
                    Target: <strong>{item.target.toLocaleString('id-ID')}</strong> {item.satuan}
                  </span>
                </div>
              </div>

              <div className="l-card-bottom">
                <div className="l-shortage">
                  {item.target - item.terkumpul > 0 ? (
                    <span className="shortage-text">
                      Kurang <strong>{(item.target - item.terkumpul).toLocaleString('id-ID')}</strong> {item.satuan}
                    </span>
                  ) : (
                    <span className="target-reached-text">
                      <CheckCircle2 size={13} /> Target Terpenuhi
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-item-donate"
                  onClick={() => handleDonate(item)}
                >
                  Catat Pasokan
                </button>
              </div>

              {(userRole === 'petugas' || isAuthenticated) && item.menungguVerifikasi && item.menungguVerifikasi.length > 0 && (
                <div className="l-pending-verifications">
                  <div className="l-pending-title">
                    <span>⏳ Menunggu Pengesahan BPBD ({item.menungguVerifikasi.length}):</span>
                  </div>
                  {item.menungguVerifikasi.map((donasi) => {
                    const currentTahap = donasi.statusTahap || (donasi.noResi ? 'dalam_perjalanan' : 'diajukan')
                    const hasPhoto = Boolean(fotoBuktiDonasi[donasi.id])

                    return (
                      <div key={donasi.id} className="l-pending-item">
                        <div className="l-pending-info">
                          <div className="l-pending-header-row">
                            <strong>+{donasi.jumlah} {item.satuan}</strong> dari <em>{donasi.namaDonatur}</em>
                            <span className={`l-tahap-badge tahap-${currentTahap}`}>
                              {currentTahap === 'tiba_di_posko'
                                ? '🏢 Tiba di Posko'
                                : currentTahap === 'dalam_perjalanan'
                                ? '🚚 Dalam Pengiriman'
                                : '📝 Diajukan di Manifes'}
                            </span>
                          </div>
                          {donasi.penerimaNama && (
                            <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 650, marginTop: '2px' }}>
                              🎯 Sasaran: {donasi.penerimaNama} {donasi.jarakKm ? `(~${donasi.jarakKm} km)` : ''}
                            </div>
                          )}
                          {donasi.noResi && (
                            <div style={{ fontSize: '0.7rem', color: '#b45309', fontWeight: 600 }}>
                              🚚 {donasi.ekspedisi || 'Ekspedisi'}: <strong>{donasi.noResi}</strong>
                            </div>
                          )}
                          <span className="l-pending-time">
                            🕒 {donasi.waktu ? new Date(donasi.waktu).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : 'Baru saja'}
                          </span>

                          {/* Quick stage transition buttons */}
                          <div className="l-tahap-quick-actions">
                            {currentTahap === 'diajukan' && (
                              <button
                                type="button"
                                className="btn-set-tahap"
                                onClick={() => updateStatusTahapDonasi(item.id, donasi.id, 'dalam_perjalanan', 'Bantuan diberangkatkan dalam pengiriman logistik.')}
                                title="Tandai dalam perjalanan menuju posko"
                              >
                                <Truck size={11} /> Tandai Sedang Dikirim
                              </button>
                            )}
                            {currentTahap !== 'tiba_di_posko' && (
                              <button
                                type="button"
                                className="btn-set-tahap arrival"
                                onClick={() => updateStatusTahapDonasi(item.id, donasi.id, 'tiba_di_posko', 'Bantuan fisik telah tiba di lokasi posko penerima.')}
                                title="Tandai sudah tiba di posko"
                              >
                                <MapPin size={11} /> Konfirmasi Tiba di Posko
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="l-pending-actions">
                          {/* File input for mandatory photo proof */}
                          <input
                            type="file"
                            id={`foto-bukti-${donasi.id}`}
                            style={{ display: 'none' }}
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files && e.target.files[0]
                              if (file) {
                                const reader = new FileReader()
                                reader.onload = () => {
                                  setFotoBuktiDonasi((prev) => ({ ...prev, [donasi.id]: reader.result }))
                                }
                                reader.readAsDataURL(file)
                              }
                            }}
                          />

                          <div
                            className="l-photo-attach-container"
                            onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                            onDrop={(e) => {
                              e.preventDefault()
                              e.stopPropagation()
                              if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                                const file = e.dataTransfer.files[0]
                                if (file.type && file.type.startsWith('image/')) {
                                  const reader = new FileReader()
                                  reader.onload = () => {
                                    setFotoBuktiDonasi((prev) => ({ ...prev, [donasi.id]: reader.result }))
                                  }
                                  reader.readAsDataURL(file)
                                }
                              }
                            }}
                          >
                            <label
                              htmlFor={`foto-bukti-${donasi.id}`}
                              className={`btn-attach-foto ${hasPhoto ? 'attached' : 'required-flag'}`}
                              title={hasPhoto ? 'Klik untuk mengganti foto bukti fisik' : 'Pilih atau drag-and-drop foto bukti serah terima barang dari komputer (Desktop)'}
                            >
                              <UploadCloud size={13} />
                              {hasPhoto ? 'Foto Siap (PC)' : 'Upload Foto (PC) *'}
                            </label>

                            {hasPhoto && (
                              <div className="l-photo-mini-preview" title="Klik untuk pratinjau foto bukti">
                                <img
                                  src={fotoBuktiDonasi[donasi.id]}
                                  alt="Preview Bukti"
                                  onClick={() => setPreviewPhotoModal(fotoBuktiDonasi[donasi.id])}
                                />
                                <button
                                  type="button"
                                  className="btn-del-mini-photo"
                                  onClick={() =>
                                    setFotoBuktiDonasi((prev) => {
                                      const next = { ...prev }
                                      delete next[donasi.id]
                                      return next
                                    })
                                  }
                                  title="Hapus foto ini"
                                >
                                  ×
                                </button>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            className={`btn-konfirmasi-donasi ${!hasPhoto ? 'disabled-hint' : ''}`}
                            onClick={() => {
                              if (!fotoBuktiDonasi[donasi.id]) {
                                alert(
                                  '⚠️ WAJIB MELAMPIRKAN FOTO BUKTI SERAH TERIMA!\n\nUntuk menjamin integritas dan akuntabilitas bantuan kemanusiaan, petugas BPBD wajib melampirkan foto fisik penerimaan barang sebelum bantuan dapat disahkan ke stok posko.\n\nSilakan klik tombol "Wajib Foto *" terlebih dahulu.'
                                )
                                return
                              }
                              konfirmasiDonasi(item.id, donasi.id, fotoBuktiDonasi[donasi.id])
                              setFotoBuktiDonasi((prev) => {
                                const next = { ...prev }
                                delete next[donasi.id]
                                return next
                              })
                            }}
                            title={hasPhoto ? 'Sahkan penerimaan fisik dan masukkan ke stok resmi posko' : 'Wajib melampirkan foto bukti fisik sebelum dapat disahkan'}
                          >
                            <Check size={13} /> Sahkan
                          </button>

                          <button
                            type="button"
                            className="btn-tolak-donasi"
                            onClick={() => {
                              if (window.confirm(`Batalkan/tolak pengajuan bantuan ${donasi.jumlah} ${item.satuan} dari ${donasi.namaDonatur}?`)) {
                                tolakDonasi(item.id, donasi.id)
                              }
                            }}
                            title="Tolak / batalkan jika bantuan fisik tidak ada"
                          >
                            <X size={13} /> Tolak
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 📦 PASOKAN BANTUAN MASUK DARI BNPB PUSAT */}
      <div className="bnpb-incoming-section" style={{ marginTop: '2rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #0284c7, #0369a1)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Pasokan Logistik & Armada Bantuan Masuk dari BNPB Pusat
              </h3>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Pemantauan real-time status distribusi bantuan berskala nasional menuju Kota Tangerang
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsBnpbModalOpen(true)}
            style={{
              background: 'transparent',
              border: '1px solid rgba(2, 132, 199, 0.4)',
              color: '#0284c7',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            + Ajukan Bantuan Lainnya ke BNPB
          </button>
        </div>

        {(() => {
          const bnpbIncoming = (distribusiNasionalList || []).filter(
            (d) =>
              (d.tujuan && d.tujuan.toLowerCase().includes('tangerang')) ||
              (d.targetWilayah && d.targetWilayah.toLowerCase().includes('tangerang'))
          )

          if (bnpbIncoming.length === 0) {
            return (
              <div style={{ padding: '1.5rem', background: 'var(--surface)', border: '1px dashed var(--border-subtle)', borderRadius: '14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                Belum ada armada bantuan dari BNPB Pusat yang sedang bergerak ke posko Tangerang saat ini.
              </div>
            )
          }

          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
              {bnpbIncoming.map((item) => {
                const isArrived = item.status === 'Tiba di Posko'
                return (
                  <div
                    key={item.id}
                    style={{
                      background: 'var(--surface)',
                      border: `1px solid ${isArrived ? 'rgba(16, 185, 129, 0.4)' : 'rgba(2, 132, 199, 0.4)'}`,
                      borderRadius: '14px',
                      padding: '1.15rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0284c7', background: 'rgba(2, 132, 199, 0.1)', padding: '2px 8px', borderRadius: '6px' }}>
                        {item.noManifest || item.id}
                      </span>
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: isArrived ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                          color: isArrived ? '#10b981' : '#d97706',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        {isArrived ? <CheckCircle2 size={13} /> : <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#d97706' }} />}
                        {item.status}
                      </span>
                    </div>

                    <div>
                      <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>
                        {item.namaBantuan}
                      </h4>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block' }}>
                        Moda: <strong>{item.moda}</strong> · Asal: <strong>{item.asal}</strong>
                      </span>
                    </div>

                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', background: 'var(--surface-hover)', padding: '8px 10px', borderRadius: '8px' }}>
                      <span>Posko Tujuan: <strong>{item.tujuan}</strong></span>
                      {!isArrived && item.eta && (
                        <div style={{ marginTop: '2px', color: '#0284c7', fontWeight: 600 }}>
                          Estimasi Waktu Tiba: {item.eta}
                        </div>
                      )}
                      {isArrived && item.poskoPenerima && (
                        <div style={{ marginTop: '2px', color: '#10b981', fontWeight: 600 }}>
                          ✓ Diterima di: {item.poskoPenerima}
                        </div>
                      )}
                    </div>

                    {!isArrived && (
                      <button
                        type="button"
                        onClick={() => {
                          if (tandaiBantuanTiba) {
                            tandaiBantuanTiba(item.id, {
                              poskoPenerima: 'Posko Pengungsian GOR Dimyati',
                              petugasPenerima: 'Koordinator Logistik BPBD Kota Tangerang',
                              catatanPenerimaan: 'Bantuan dari BNPB Pusat telah tiba dan diserahterimakan dalam kondisi baik dan lengkap.',
                            })
                            if (showNotif) {
                              showNotif(`📦 Kedatangan ${item.namaBantuan} berhasil dikonfirmasi! Stok posko bertambah.`, 'success')
                            }
                          }
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          background: '#16a34a',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '8px 12px',
                          fontSize: '0.8rem',
                          fontWeight: 750,
                          cursor: 'pointer',
                          marginTop: 'auto',
                          boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)'
                        }}
                      >
                        <CheckCircle2 size={15} />
                        <span>Konfirmasi Bantuan Tiba di Posko</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })()}
      </div>

      {/* MODAL INPUT KEBUTUHAN POSKO BARU */}
      {isAddModalOpen && (
        <div
          className="modal-backdrop"
          onClick={(e) => e.target === e.currentTarget && setIsAddModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="donation-modal-card" style={{ maxWidth: '540px' }}>
            <div className="donation-modal-header">
              <div className="donation-header-title">
                <span className="donation-box-icon">📦</span>
                <div>
                  <h3>Input Kebutuhan Pasokan Posko Baru</h3>
                  <p>Mendaftarkan item bantuan mendesak ke katalog publik & BPBD</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-close-dispatch"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateNeed} className="donation-form">
              <div className="form-group-dispatch" style={{ marginBottom: '14px' }}>
                <label>Nama Pasokan / Barang yang Dibutuhkan <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  className="input-dispatch"
                  placeholder="contoh: Susu & Popok Bayi Balita, Selimut Tebal, Genset 5kVA"
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  required
                />
              </div>

              <div className="form-row-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group-dispatch">
                  <label>Kategori Logistik</label>
                  <select
                    className="input-dispatch"
                    value={newKategori}
                    onChange={(e) => setNewKategori(e.target.value)}
                  >
                    <option value="Pangan">Pangan & Makanan</option>
                    <option value="Evakuasi">Peralatan Evakuasi / SAR</option>
                    <option value="Medis">Obat & Medis Darurat</option>
                    <option value="Shelter">Shelter & Tenda</option>
                    <option value="Khusus Balita">Khusus Bayi & Balita</option>
                    <option value="Sandang">Pakaian & Selimut</option>
                  </select>
                </div>

                <div className="form-group-dispatch">
                  <label>Tingkat Urgensi</label>
                  <select
                    className="input-dispatch"
                    value={newUrgensi}
                    onChange={(e) => setNewUrgensi(e.target.value)}
                  >
                    <option value="kritis">🔴 Kritis (Mendesak Sekali)</option>
                    <option value="sedang">🟡 Sedang (Kebutuhan Harian)</option>
                    <option value="rendah">🟢 Rendah (Stok Cadangan)</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div className="form-group-dispatch">
                  <label>Target Kuantitas <span style={{ color: '#ef4444' }}>*</span></label>
                  <input
                    type="number"
                    min="1"
                    className="input-dispatch"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group-dispatch">
                  <label>Satuan Barang</label>
                  <input
                    type="text"
                    className="input-dispatch"
                    placeholder="Paket, Dus, Unit, Botol, Pcs"
                    value={newSatuan}
                    onChange={(e) => setNewSatuan(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group-dispatch" style={{ marginBottom: '14px' }}>
                <label>Posko Penerima / Titik Distribusi</label>
                <input
                  type="text"
                  className="input-dispatch"
                  placeholder="contoh: Posko Pengungsian Balai Desa RW 06"
                  value={newLokasiTujuan}
                  onChange={(e) => setNewLokasiTujuan(e.target.value)}
                  required
                />
              </div>

              <div className="form-group-dispatch" style={{ marginBottom: '16px' }}>
                <label>Catatan / Keterangan Kebutuhan</label>
                <textarea
                  className="input-dispatch"
                  rows="2"
                  placeholder="contoh: Untuk 45 balita yang mengungsi kedinginan karena banjir masuk pemukiman"
                  value={newKeterangan}
                  onChange={(e) => setNewKeterangan(e.target.value)}
                />
              </div>

              <div className="donation-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="btn-dispatch-cancel"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Batal
                </button>
                <button type="submit" className="btn-donation-submit" style={{ background: '#16a34a' }}>
                  Daftarkan ke Publik & Posko
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX PRATINJAU FOTO BUKTI */}
      {previewPhotoModal && (
        <div
          className="modal-backdrop"
          onClick={() => setPreviewPhotoModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-card-dispatch"
            style={{ maxWidth: '520px', padding: '16px', textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-dispatch" style={{ marginBottom: '12px', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Camera size={18} color="#059669" />
                <h4 style={{ margin: 0, fontSize: '0.95rem' }}>Pratinjau Foto Bukti Serah Terima</h4>
              </div>
              <button
                type="button"
                className="btn-close-dispatch"
                onClick={() => setPreviewPhotoModal(null)}
              >
                ×
              </button>
            </div>
            <img
              src={previewPhotoModal}
              alt="Bukti Serah Terima"
              style={{
                width: '100%',
                maxHeight: '400px',
                objectFit: 'contain',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: '#000',
              }}
            />
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-dispatch-cancel"
                onClick={() => setPreviewPhotoModal(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL MINTA BANTUAN BNPB PUSAT */}
      <RequestBNPBSupportModal
        isOpen={isBnpbModalOpen}
        onClose={() => setIsBnpbModalOpen(false)}
      />
    </div>
  )
}
