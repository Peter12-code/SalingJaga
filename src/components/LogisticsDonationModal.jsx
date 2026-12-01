import { useState, useEffect, useMemo } from 'react'
import {
  MapPin,
  Navigation,
  Phone,
  MessageSquare,
  Copy,
  Check,
  Package,
  Truck,
  Building,
  AlertTriangle,
  ChevronDown,
  Globe,
  Search,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import './LogisticsDonationModal.css'

// Perhitungan Jarak Geodesi (Formula Haversine) dalam Kilometer
function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (lat1 === undefined || lng1 === undefined || lat2 === undefined || lng2 === undefined || lat1 === null || lat2 === null) return null
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

const COURIER_OPTIONS = [
  'Kantor Pos Indonesia (Bebas Ongkir Peduli Bencana)',
  'JNE Disaster Relief Cargo',
  'J&T Cargo Bencana',
  'Lion Parcel Cargo Udara',
  'SiCepat Peduli Bencana',
  'Ekspedisi Darat / Truk Carter Mandiri',
  'Diserahkan Langsung ke Drop Point BPBD',
]

export default function LogisticsDonationModal() {
  const {
    donationModalOpen,
    setDonationModalOpen,
    donationTargetItem,
    logistikList,
    donasiLogistik,
    poskoList,
    laporan,
    showNotif,
  } = useApp()

  // Koordinat Pengguna (Default: Tangerang / GPS Disimpan)
  const userCoords = useMemo(() => {
    try {
      const saved = localStorage.getItem('salingjaga_user_gps')
      if (saved) return JSON.parse(saved)
    } catch {}
    return { lat: -6.2088, lng: 106.6385, name: 'Kota Tangerang & Banten' }
  }, [])

  // Kompilasi Seluruh Daftar Sasaran / Penerima Bantuan Se-Indonesia
  const allRecipients = useMemo(() => {
    const list = []

    // 1. Opsi Terbuka: Alokasi Prioritas Terdesak BNPB & BPBD
    list.push({
      id: 'umum-bnpb',
      originId: 'UMUM-01',
      tipe: 'umum',
      tipeBadge: '🌐 Prioritas Nasional',
      icon: '🌐',
      nama: 'Alokasi Prioritas Terdesak BNPB & BPBD (Disalurkan Otomatis)',
      wilayah: 'Nasional / Terdekat',
      alamat: 'Gedung Graha BNPB, Jl. Pramuka Kav. 38, Matraman, Jakarta Timur 13120',
      lat: -6.2000,
      lng: 106.8166,
      jarakKm: 28,
      picNama: 'Pusdalops Logistik BNPB Pusat',
      picKontak: '117 / 0812-1237-500',
      instruksiKargo: 'Bantuan akan otomatis dialokasikan ke posko atau warga dengan defisit logistik tertinggi.',
      kebutuhanTerdesak: 'Makanan siap saji, air bersih, tenda pleton & matras tidur',
    })

    // 2. Dari seluruh Posko Evakuasi & Fasilitas Medis
    ;(poskoList || []).forEach((p) => {
      const dist = calculateDistanceKm(userCoords.lat, userCoords.lng, p.lat, p.lng)
      list.push({
        id: `posko-${p.id}`,
        originId: p.id,
        tipe: p.kategori === 'faskes' ? 'faskes' : 'posko',
        tipeBadge: p.kategori === 'faskes' ? '🏥 Fasilitas Medis' : '🏕️ Posko Pengungsian',
        icon: p.kategori === 'faskes' ? '🏥' : '🏕️',
        nama: p.nama,
        wilayah: p.wilayah || 'Kota Tangerang',
        alamat: p.alamatLengkap || p.alamat || `${p.nama}, ${p.wilayah}`,
        lat: p.lat,
        lng: p.lng,
        jarakKm: dist !== null ? dist : 15,
        picNama: p.picNama || p.koordinator || 'Satgas Posko BPBD',
        picKontak: p.picKontak || p.kontak || '0812-9988-7711',
        instruksiKargo: p.instruksiKargo || 'Pengiriman pasokan ditujukan ke Gudang Posko BPBD.',
        kebutuhanTerdesak: p.kebutuhanTerdesak || 'Sembako darurat, selimut hangat, & obat-obatan',
      })
    })

    // 3. Dari Laporan Musibah Warga Terdampak
    ;(laporan || []).forEach((l) => {
      const dist = calculateDistanceKm(userCoords.lat, userCoords.lng, l.lat, l.lng)
      list.push({
        id: `laporan-${l.id}`,
        originId: l.id,
        tipe: 'laporan',
        tipeBadge: '⚠️ Warga Terdampak',
        icon: '⚠️',
        nama: `Warga Terdampak ${l.jenis} (${l.lokasi || l.wilayah})`,
        wilayah: l.wilayah || 'Banten',
        alamat: `${l.lokasi || l.wilayah} (Titik Musibah #${l.id})`,
        lat: l.lat,
        lng: l.lng,
        jarakKm: dist !== null ? dist : 20,
        picNama: l.saksiList?.[0]?.nama ? `${l.saksiList[0].nama} (Saksi Lapangan)` : 'Satgas Relawan Posko Terdekat',
        picKontak: 'Pusdalops BNPB / BPBD (117)',
        instruksiKargo: `Disalurkan melalui Posko Lapangan Wilayah ${l.wilayah}.`,
        kebutuhanTerdesak: l.kebutuhan || 'Bantuan sembako, perahu, & pakaian layak',
      })
    })

    return list
  }, [poskoList, laporan, userCoords])

  // State Form & Pilihan Sasaran
  const [selectedRecipientId, setSelectedRecipientId] = useState('umum-bnpb')
  const [recipientSearchQuery, setRecipientSearchQuery] = useState('')
  const [radiusFilter, setRadiusFilter] = useState('all') // 'all' | 'dekat' | 'regional' | 'jauh'
  const [tipeFilter, setTipeFilter] = useState('all') // 'all' | 'posko' | 'laporan' | 'faskes'
  const [showRecipientDropdown, setShowRecipientDropdown] = useState(false)

  // State Barang Bantuan
  const [selectedItemId, setSelectedItemId] = useState(null)
  const [isCustomItem, setIsCustomItem] = useState(false)
  const [customNamaBarang, setCustomNamaBarang] = useState('')
  const [customSatuan, setCustomSatuan] = useState('Paket')
  const [jumlah, setJumlah] = useState('10')
  const [namaDonatur, setNamaDonatur] = useState('')

  // State Pengiriman Keluar Daerah (Ekspedisi & Resi)
  const [ekspedisi, setEkspedisi] = useState(COURIER_OPTIONS[0])
  const [noResi, setNoResi] = useState('')
  const [catatanKirim, setCatatanKirim] = useState('')
  const [copiedLabel, setCopiedLabel] = useState(false)

  // Inisialisasi saat modal dibuka
  useEffect(() => {
    if (!donationModalOpen) return

    setJumlah('10')
    setNoResi('')
    setCatatanKirim('')
    setCopiedLabel(false)

    // Jika dibuka dari konteks laporan bencana tertentu
    if (donationTargetItem?._reportContext) {
      const rep = donationTargetItem._reportContext
      const matchedRecipient = allRecipients.find((r) => r.originId === rep.id || (r.wilayah && rep.wilayah && r.wilayah.toLowerCase() === rep.wilayah.toLowerCase()))
      if (matchedRecipient) {
        setSelectedRecipientId(matchedRecipient.id)
      }
    } else if (donationTargetItem?.lokasiTujuan) {
      const match = allRecipients.find(
        (r) =>
          r.nama.toLowerCase().includes(donationTargetItem.lokasiTujuan.toLowerCase().split(' ')[0]) ||
          r.wilayah.toLowerCase().includes(donationTargetItem.wilayah?.toLowerCase() || '')
      )
      if (match) {
        setSelectedRecipientId(match.id)
      }
    }

    setSelectedItemId(donationTargetItem?.id || (logistikList[0] && logistikList[0].id))
  }, [donationModalOpen, donationTargetItem, logistikList, allRecipients])

  if (!donationModalOpen) return null

  // Penerima yang sedang aktif dipilih
  const selectedRecipient = allRecipients.find((r) => r.id === selectedRecipientId) || allRecipients[0]
  const jarakKm = selectedRecipient?.jarakKm || 0
  const isKeluarDaerah = jarakKm > 80 || (selectedRecipient?.wilayah && !/tangerang|banten/i.test(selectedRecipient.wilayah) && selectedRecipient.id !== 'umum-bnpb')

  // Target item yang sedang aktif dipilih
  const targetItem = logistikList.find((i) => i.id === selectedItemId) || logistikList[0]

  // Filter daftar penerima untuk pencarian & dropdown
  const filteredRecipients = allRecipients.filter((r) => {
    if (recipientSearchQuery.trim()) {
      const q = recipientSearchQuery.toLowerCase()
      const matchText = `${r.nama} ${r.wilayah} ${r.alamat} ${r.picNama}`.toLowerCase()
      if (!matchText.includes(q)) return false
    }

    if (tipeFilter !== 'all') {
      if (tipeFilter === 'posko' && r.tipe !== 'posko') return false
      if (tipeFilter === 'laporan' && r.tipe !== 'laporan') return false
      if (tipeFilter === 'faskes' && r.tipe !== 'faskes') return false
    }

    if (radiusFilter === 'dekat' && r.jarakKm > 25) return false
    if (radiusFilter === 'regional' && (r.jarakKm <= 25 || r.jarakKm > 150)) return false
    if (radiusFilter === 'jauh' && r.jarakKm <= 150) return false

    return true
  }).sort((a, b) => a.jarakKm - b.jarakKm)

  // Format label pengiriman siap salin
  const formatShippingLabel = () => {
    const barangNama = isCustomItem ? customNamaBarang || 'Bantuan Sembako' : targetItem?.nama || 'Logistik Bencana'
    const satuanNama = isCustomItem ? customSatuan : targetItem?.satuan || 'Paket'
    return `[BANTUAN KEMANUSIAAN - SALINGJAGA]
KEPADA: ${selectedRecipient?.nama}
U.P / PIC: ${selectedRecipient?.picNama} (Telp: ${selectedRecipient?.picKontak})
ALAMAT TUJUAN:
${selectedRecipient?.alamat}
WILAYAH: ${selectedRecipient?.wilayah}
ISI BANTUAN: ${jumlah} ${satuanNama} (${barangNama})
PENGIRIM: ${namaDonatur.trim() || 'Warga Peduli (Perangkat Ini)'}
${noResi ? `NO. RESI / EKSPEDISI: ${ekspedisi} - ${noResi}\n` : ''}CATATAN: Bantuan Kemanusiaan Darurat - Mohon Segera Diteruskan ke Posko Pengungsian`
  }

  const handleCopyLabel = () => {
    try {
      navigator.clipboard.writeText(formatShippingLabel())
      setCopiedLabel(true)
      if (showNotif) showNotif('📋 Format label pengiriman berhasil disalin!', 'success')
      setTimeout(() => setCopiedLabel(false), 2500)
    } catch {
      alert('Gagal menyalin otomatis. Silakan salin teks secara manual.')
    }
  }

  const cleanPhone = String(selectedRecipient?.picKontak || '').replace(/[^0-9]/g, '')
  const waPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone

  const handleSubmit = (e) => {
    e.preventDefault()

    const finalNamaBarang = isCustomItem ? (customNamaBarang.trim() || 'Paket Bantuan Warga') : targetItem.nama
    const finalSatuan = isCustomItem ? customSatuan.trim() || 'Paket' : targetItem.satuan

    if (!finalNamaBarang || !jumlah || Number(jumlah) < 1) {
      alert('Masukkan rincian dan jumlah bantuan yang valid.')
      return
    }

    const donId = `DON-${Date.now().toString().slice(-6)}`

    const extraData = {
      penerimaId: selectedRecipient.id,
      penerimaNama: selectedRecipient.nama,
      penerimaTipe: selectedRecipient.tipe,
      penerimaWilayah: selectedRecipient.wilayah,
      penerimaAlamat: selectedRecipient.alamat,
      jarakKm,
      isKeluarDaerah,
      picNama: selectedRecipient.picNama,
      picKontak: selectedRecipient.picKontak,
      ekspedisi: isKeluarDaerah ? ekspedisi : 'Pengantaran Langsung / Drop Point Lokal',
      noResi: noResi.trim() || null,
      catatanKirim: catatanKirim.trim() || null,
      isCustomItem,
      customNamaBarang: isCustomItem ? finalNamaBarang : null,
    }

    const waktuNow = new Date().toISOString()
    const initialTahap = isKeluarDaerah || noResi.trim() ? 'dalam_perjalanan' : 'diajukan'
    const statusText = initialTahap === 'dalam_perjalanan' ? '🚚 Dalam Pengiriman / Ekspedisi' : '⏳ Menunggu Verifikasi BPBD'

    donasiLogistik(
      targetItem?.id || 'LOG-TGR-01',
      Number(jumlah),
      namaDonatur.trim() || 'Donatur Peduli SalingJaga',
      donId,
      {
        ...extraData,
        statusTahap: initialTahap,
      }
    )

    try {
      const myDonationRecord = {
        id: donId,
        itemNama: finalNamaBarang,
        kategori: isCustomItem ? 'Kebutuhan Mendesak' : targetItem?.kategori || 'Bantuan Umum',
        jumlah: Number(jumlah),
        satuan: finalSatuan,
        penerimaNama: selectedRecipient.nama,
        lokasiTujuan: selectedRecipient.alamat || selectedRecipient.nama,
        wilayahTujuan: selectedRecipient.wilayah,
        jarakKm,
        isKeluarDaerah,
        picNama: selectedRecipient.picNama,
        picKontak: selectedRecipient.picKontak,
        ekspedisi: isKeluarDaerah ? (ekspedisi || 'Ekspedisi Logistik') : 'Drop Point Posko Langsung',
        noResi: noResi.trim() || null,
        namaDonatur: namaDonatur.trim() || 'Warga Peduli (Perangkat Ini)',
        waktu: waktuNow,
        status: statusText,
        statusTahap: initialTahap,
        koordinatorPosko: selectedRecipient.picNama || 'Satgas Logistik BPBD Lapangan',
        timeline: [
          {
            tahap: 'diajukan',
            judul: 'Pengajuan Bantuan Masuk Manifes',
            waktu: waktuNow,
            catatan: `Bantuan sebanyak ${jumlah} ${finalSatuan} (${finalNamaBarang}) dicatat di sistem untuk disalurkan ke ${selectedRecipient.nama}.`,
          },
          ...(initialTahap === 'dalam_perjalanan'
            ? [
                {
                  tahap: 'dalam_perjalanan',
                  judul: 'Dalam Pengiriman / Ekspedisi',
                  waktu: waktuNow,
                  catatan: `Paket bantuan diserahkan ke kurir ${ekspedisi || 'Ekspedisi'}${noResi.trim() ? ` dengan No. Resi: ${noResi.trim()}` : ''} menuju lokasi posko.`,
                },
              ]
            : []),
        ],
      }
      const existing = JSON.parse(localStorage.getItem('salingjaga_my_donations') || '[]')
      localStorage.setItem('salingjaga_my_donations', JSON.stringify([myDonationRecord, ...existing]))
      window.dispatchEvent(new Event('salingjaga_data_updated'))
    } catch {}
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && setDonationModalOpen(false)}
      role="dialog"
      aria-modal="true"
    >
      <div className="donation-modal-card donation-modal-flexible">
        {/* HEADER MODAL */}
        <div className="donation-modal-header">
          <div className="donation-header-title">
            <span className="donation-box-icon">📦</span>
            <div>
              <h3>Salurkan Bantuan Bebas Lintas Wilayah</h3>
              <p>Dukungan pasokan untuk posko atau warga mana saja berbasis radius</p>
            </div>
          </div>
          <button
            type="button"
            className="btn-close-dispatch"
            onClick={() => setDonationModalOpen(false)}
            aria-label="Tutup formulir pasokan"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="donation-form-scrollable">
          {/* ========================================================= */}
          {/* 1. BAGIAN PEMILIH PENERIMA BANTUAN (BISA KE SIAPA SAJA)  */}
          {/* ========================================================= */}
          <div className="donation-section-group">
            <div className="donation-section-head">
              <div className="sec-step-badge">1</div>
              <div>
                <label className="sec-step-title">Pilih Sasaran Penerima Bantuan (Bisa ke Siapa Saja):</label>
                <span className="sec-step-sub">Pilih posko pengungsian, warga terdampak bencana, faskes, atau alokasi bebas.</span>
              </div>
            </div>

            {/* Kartu Penerima yang Sedang Terpilih */}
            <div className="selected-recipient-summary-card">
              <div className="recipient-summary-top">
                <div className="recipient-identity">
                  <span className="recipient-type-chip">{selectedRecipient.tipeBadge}</span>
                  <h4 className="recipient-title-name">{selectedRecipient.nama}</h4>
                </div>
                <div className={`recipient-dist-badge ${jarakKm <= 25 ? 'dist-near' : jarakKm <= 150 ? 'dist-mid' : 'dist-far'}`}>
                  {jarakKm <= 25 ? <Navigation size={12} /> : isKeluarDaerah ? <Truck size={12} /> : <MapPin size={12} />}
                  <span>{jarakKm <= 0 ? 'Pusat Nasional' : `~${jarakKm} km dari Anda`}</span>
                  <span className="dist-tag-label">
                    {jarakKm <= 25 ? '• Sekitar Anda' : jarakKm <= 150 ? '• Regional' : '• Keluar Daerah'}
                  </span>
                </div>
              </div>

              <div className="recipient-address-meta">
                <MapPin size={13} className="text-emerald" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{selectedRecipient.alamat}</span>
              </div>

              <div className="recipient-pic-row">
                <span className="pic-lbl">👤 PIC Penerima:</span>
                <strong className="pic-val">{selectedRecipient.picNama}</strong>
                <span className="pic-contact">({selectedRecipient.picKontak})</span>
              </div>

              <button
                type="button"
                className="btn-toggle-recipient-picker"
                onClick={() => setShowRecipientDropdown(!showRecipientDropdown)}
              >
                <span>{showRecipientDropdown ? 'Tutup Pilihan Sasaran' : 'Ganti Sasaran Penerima Lain (Cari Posko / Wilayah)'}</span>
                <ChevronDown size={14} style={{ transform: showRecipientDropdown ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </button>
            </div>

            {/* Panel Dropdown Pemilih Penerima & Filter Radius */}
            {showRecipientDropdown && (
              <div className="recipient-picker-tray">
                {/* Search Bar Penerima */}
                <div className="recipient-search-row">
                  <Search size={14} className="search-icon-muted" />
                  <input
                    type="text"
                    placeholder="Cari nama posko, kota, faskes, atau warga terdampak..."
                    value={recipientSearchQuery}
                    onChange={(e) => setRecipientSearchQuery(e.target.value)}
                  />
                  {recipientSearchQuery && (
                    <button type="button" className="btn-clear-q" onClick={() => setRecipientSearchQuery('')}>
                      ×
                    </button>
                  )}
                </div>

                {/* Filter Radius Pills */}
                <div className="picker-filter-row">
                  <span className="filter-row-lbl">Radius:</span>
                  <button
                    type="button"
                    className={`btn-picker-filter ${radiusFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setRadiusFilter('all')}
                  >
                    Semua Jarak
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter filter-near ${radiusFilter === 'dekat' ? 'active' : ''}`}
                    onClick={() => setRadiusFilter('dekat')}
                  >
                    🟢 Sekitar (&lt;25 km)
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter filter-mid ${radiusFilter === 'regional' ? 'active' : ''}`}
                    onClick={() => setRadiusFilter('regional')}
                  >
                    🟡 Regional (25-150 km)
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter filter-far ${radiusFilter === 'jauh' ? 'active' : ''}`}
                    onClick={() => setRadiusFilter('jauh')}
                  >
                    ✈️ Keluar Daerah (&gt;150 km)
                  </button>
                </div>

                {/* Filter Tipe Penerima */}
                <div className="picker-filter-row">
                  <span className="filter-row-lbl">Sasaran:</span>
                  <button
                    type="button"
                    className={`btn-picker-filter ${tipeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setTipeFilter('all')}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter ${tipeFilter === 'posko' ? 'active' : ''}`}
                    onClick={() => setTipeFilter('posko')}
                  >
                    🏕️ Posko
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter ${tipeFilter === 'laporan' ? 'active' : ''}`}
                    onClick={() => setTipeFilter('laporan')}
                  >
                    ⚠️ Warga Bencana
                  </button>
                  <button
                    type="button"
                    className={`btn-picker-filter ${tipeFilter === 'faskes' ? 'active' : ''}`}
                    onClick={() => setTipeFilter('faskes')}
                  >
                    🏥 Fasilitas Medis
                  </button>
                </div>

                {/* Daftar Pilihan Penerima */}
                <div className="recipient-options-list">
                  {filteredRecipients.length === 0 ? (
                    <div className="recipient-empty">Tidak ada posko atau penerima yang cocok dengan filter ini.</div>
                  ) : (
                    filteredRecipients.map((rec) => {
                      const isSelected = rec.id === selectedRecipientId
                      return (
                        <div
                          key={rec.id}
                          className={`recipient-option-item ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedRecipientId(rec.id)
                            setShowRecipientDropdown(false)
                          }}
                        >
                          <div className="opt-left">
                            <span className="opt-icon">{rec.icon}</span>
                            <div>
                              <div className="opt-title-row">
                                <strong className="opt-nama">{rec.nama}</strong>
                                <span className={`opt-dist-chip ${rec.jarakKm <= 25 ? 'near' : rec.jarakKm <= 150 ? 'mid' : 'far'}`}>
                                  ~{rec.jarakKm} km
                                </span>
                              </div>
                              <span className="opt-alamat">{rec.alamat}</span>
                              <span className="opt-pic">👤 PIC: {rec.picNama} ({rec.picKontak})</span>
                            </div>
                          </div>
                          {isSelected && <Check size={16} className="text-emerald" />}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* 2. PETUNJUK PENGIRIMAN & PIC (JIKA KELUAR DAERAH ATAU LOKAL) */}
          {/* ========================================================= */}
          {isKeluarDaerah ? (
            <div className="shipping-guide-box out-of-town">
              <div className="shipping-guide-header">
                <Truck size={18} className="text-amber" />
                <div>
                  <h4>📦 Petunjuk Pengiriman Bantuan Keluar Daerah (Ekspedisi & Kargo)</h4>
                  <p>Lokasi sasaran berjarak ~{jarakKm} km. Gunakan ekspedisi logistik atau kargo udara di bawah ini.</p>
                </div>
              </div>

              {/* Detail Alamat Drop Point & PIC */}
              <div className="guide-dest-card">
                <div className="dest-row">
                  <Building size={14} className="text-slate" />
                  <div>
                    <span className="dest-lbl">Gudang / Posko Tujuan Resmi BPBD:</span>
                    <strong className="dest-val">{selectedRecipient.nama}</strong>
                  </div>
                </div>
                <div className="dest-row">
                  <MapPin size={14} className="text-slate" />
                  <div>
                    <span className="dest-lbl">Alamat Lengkap Pengiriman:</span>
                    <span className="dest-val address-text">{selectedRecipient.alamat}</span>
                  </div>
                </div>
                <div className="dest-row pic-highlight-row">
                  <Phone size={14} className="text-emerald" />
                  <div className="pic-actions-cluster">
                    <div>
                      <span className="dest-lbl">PIC Lapangan Bertugas:</span>
                      <strong className="dest-val text-emerald">{selectedRecipient.picNama}</strong>
                      <span className="dest-contact-text"> • Telp: {selectedRecipient.picKontak}</span>
                    </div>
                    <div className="pic-quick-buttons">
                      {cleanPhone && (
                        <a href={`tel:${cleanPhone}`} className="btn-pic-action btn-pic-call" title="Telepon PIC Posko">
                          <Phone size={12} />
                          <span>Panggil PIC</span>
                        </a>
                      )}
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Halo ${selectedRecipient.picNama}, saya ingin mengirim bantuan logistik ke ${selectedRecipient.nama} via SalingJaga.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-pic-action btn-pic-wa"
                          title="Chat WhatsApp PIC"
                        >
                          <MessageSquare size={12} />
                          <span>Chat WA</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Label Pengiriman Siap Salin */}
              <div className="shipping-label-preview-wrap">
                <div className="label-preview-head">
                  <span>🏷️ Format Label Tempel Paket Ekspedisi:</span>
                  <button type="button" className={`btn-copy-label ${copiedLabel ? 'copied' : ''}`} onClick={handleCopyLabel}>
                    {copiedLabel ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedLabel ? 'Berhasil Disalin!' : 'Salin Label Pengiriman'}</span>
                  </button>
                </div>
                <pre className="label-preview-text">{formatShippingLabel()}</pre>
              </div>

              {/* Input Nomor Resi / Ekspedisi Donatur */}
              <div className="courier-input-grid">
                <div className="form-group-dispatch">
                  <label>Pilihan Layanan Ekspedisi / Kargo:</label>
                  <select
                    className="input-dispatch select-courier"
                    value={ekspedisi}
                    onChange={(e) => setEkspedisi(e.target.value)}
                  >
                    {COURIER_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group-dispatch">
                  <label>Nomor Resi / AWB Pengiriman (Opsional):</label>
                  <input
                    type="text"
                    className="input-dispatch"
                    placeholder="contoh: JNE-019283921 / POS-9921"
                    value={noResi}
                    onChange={(e) => setNoResi(e.target.value)}
                  />
                  <span className="field-hint">Petugas posko tujuan dapat memantau kedatangan paket fisik via resi ini.</span>
                </div>
              </div>
            </div>
          ) : (
            /* JIKA RADIUS DEKAT (PENGANTARAN LOKAL) */
            <div className="shipping-guide-box local-radius">
              <div className="shipping-guide-header">
                <Navigation size={18} className="text-emerald" />
                <div>
                  <h4>📍 Petunjuk Penyerahan Langsung (Radius Dekat: ~{jarakKm} km)</h4>
                  <p>Lokasi berada di sekitar wilayah Anda. Anda dapat menyerahkan pasokan langsung ke drop point posko.</p>
                </div>
              </div>
              <div className="local-posko-details">
                <div>
                  <span className="dest-lbl">Titik Kumpul / Drop Point:</span>
                  <strong className="dest-val">{selectedRecipient.nama} ({selectedRecipient.alamat})</strong>
                </div>
                <div className="local-pic-line">
                  <span>👤 Koordinator: <strong>{selectedRecipient.picNama}</strong> ({selectedRecipient.picKontak})</span>
                  {cleanPhone && (
                    <a href={`tel:${cleanPhone}`} className="btn-pic-action btn-pic-call">
                      <Phone size={12} /> Panggil Satgas
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 3. PEMILIH JENIS BARANG BANTUAN                          */}
          {/* ========================================================= */}
          <div className="donation-section-group">
            <div className="donation-section-head">
              <div className="sec-step-badge">2</div>
              <div>
                <label className="sec-step-title">Pilih Jenis Barang & Jumlah Bantuan:</label>
                <span className="sec-step-sub">Pilih kebutuhan mendesak posko atau tentukan pasokan barang kustom.</span>
              </div>
            </div>

            <div className="item-selection-tabs">
              <button
                type="button"
                className={`btn-item-mode ${!isCustomItem ? 'active' : ''}`}
                onClick={() => setIsCustomItem(false)}
              >
                Pilih dari Katalog Posko
              </button>
              <button
                type="button"
                className={`btn-item-mode ${isCustomItem ? 'active' : ''}`}
                onClick={() => setIsCustomItem(true)}
              >
                + Bantuan Barang Kustom / Lainnya
              </button>
            </div>

            {!isCustomItem ? (
              <div>
                <div className="related-items-pills">
                  {logistikList.slice(0, 6).map((item) => {
                    const isSelected = item.id === targetItem?.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedItemId(item.id)}
                        className={`btn-related-pill ${isSelected ? 'active' : ''}`}
                      >
                        <span>{item.nama.split('(')[0].trim()}</span>
                        <span className="pill-satuan">({item.satuan})</span>
                      </button>
                    )
                  })}
                </div>

                {targetItem && (
                  <div className="target-item-box-clean">
                    <div className="target-item-top">
                      <span className="target-item-cat">{targetItem.kategori}</span>
                      <span className={`target-item-urgency ${targetItem.urgensi}`}>
                        Urgensi {targetItem.urgensi.toUpperCase()}
                      </span>
                    </div>
                    <h4 className="target-item-name">{targetItem.nama}</h4>
                    <div className="target-item-stats">
                      <span>Stok Resmi: <strong>{targetItem.terkumpul}</strong> / {targetItem.target} {targetItem.satuan}</span>
                      <span>Target: {targetItem.target} {targetItem.satuan}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="form-row-2">
                <div className="form-group-dispatch">
                  <label>Nama Pasokan / Barang Bantuan <span className="req">*</span></label>
                  <input
                    type="text"
                    className="input-dispatch"
                    placeholder="contoh: Selimut Wol, Paket Sembako, Popok Bayi..."
                    value={customNamaBarang}
                    onChange={(e) => setCustomNamaBarang(e.target.value)}
                    required={isCustomItem}
                  />
                </div>
                <div className="form-group-dispatch">
                  <label>Satuan Barang</label>
                  <input
                    type="text"
                    className="input-dispatch"
                    placeholder="Paket / Kardus / Pcs / Kg"
                    value={customSatuan}
                    onChange={(e) => setCustomSatuan(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="form-row-2" style={{ marginTop: '12px' }}>
              <div className="form-group-dispatch">
                <label>
                  Jumlah Donasi / Pasokan ({isCustomItem ? customSatuan : targetItem?.satuan}) <span className="req">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  className="input-dispatch"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  required
                />
              </div>
              <div className="form-group-dispatch">
                <label>Nama Donatur / Komunitas / Instansi</label>
                <input
                  type="text"
                  className="input-dispatch"
                  placeholder="contoh: Komunitas Alumni / PT Sinergi"
                  value={namaDonatur}
                  onChange={(e) => setNamaDonatur(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group-dispatch" style={{ marginTop: '10px' }}>
              <label>Catatan Tambahan untuk Satgas Posko (Opsional):</label>
              <input
                type="text"
                className="input-dispatch"
                placeholder="contoh: Dus isi 24 botol minyak goreng, estimasi tiba lusa..."
                value={catatanKirim}
                onChange={(e) => setCatatanKirim(e.target.value)}
              />
            </div>
          </div>

          {/* ========================================================= */}
          {/* 4. PERINGATAN RESMI VERIFIKASI BPBD                       */}
          {/* ========================================================= */}
          <div className="donation-official-notice">
            <ShieldCheck size={18} className="notice-icon" />
            <div>
              <strong>🛡️ Prosedur Verifikasi BPBD (Anti-Fiktif & Akuntabel):</strong>
              <p>
                Bantuan akan berstatus <strong>Menunggu Verifikasi BPBD</strong>. Total pasokan resmi di posko tujuan{' '}
                <strong>hanya akan bertambah</strong> setelah petugas satgas fisik memeriksa dan mengesahkan penerimaan barang.
              </p>
            </div>
          </div>

          {/* TOMBOL AKSI */}
          <div className="donation-actions">
            <button
              type="button"
              className="btn-dispatch-cancel"
              onClick={() => setDonationModalOpen(false)}
            >
              Batal
            </button>
            <button type="submit" className="btn-donation-submit">
              Ajukan Bantuan ({isKeluarDaerah ? 'Ekspedisi Keluar Daerah' : 'Verifikasi BPBD'})
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
