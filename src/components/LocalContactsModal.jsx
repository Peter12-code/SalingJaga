import { useState, useMemo } from 'react'
import { useApp } from '../context/AppContext'
import {
  PhoneCall,
  MessageSquare,
  Search,
  X,
  Copy,
  Check,
  Building2,
  Shield,
  Truck,
  HeartPulse,
  Flame,
  Tent,
  Users,
  Radio,
  MapPin,
  UserCheck,
  Globe,
  RadioTower,
  Sparkles
} from 'lucide-react'
import './LocalContactsModal.css'

const KATEGORI_OPTIONS = [
  { key: 'all', label: 'Semua Instansi', icon: Users },
  { key: 'faskes', label: 'Faskes / RS', icon: HeartPulse },
  { key: 'damkar', label: 'Damkar & Rescue', icon: Flame },
  { key: 'pmi', label: 'PMI & Relawan', icon: Shield },
  { key: 'aparat', label: 'Aparat Kecamatan', icon: Building2 },
  { key: 'alat_berat', label: 'Alat Berat PUPR', icon: Truck },
  { key: 'posko', label: 'Pengelola Posko', icon: Tent },
  { key: 'sar', label: 'Basarnas & SAR', icon: Radio },
]

export default function LocalContactsModal({ isOpen, onClose }) {
  const { kontakPentingList = [], bpbdWilayah = 'Tangerang', showNotif } = useApp()
  const [selectedKategori, setSelectedKategori] = useState('all')
  const [selectedWilayahScope, setSelectedWilayahScope] = useState('all') // 'all' | 'lokal'
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  if (!isOpen) return null

  // Format clean eyebrow without duplicate "KOTA KOTA"
  const rawWilayah = (bpbdWilayah || 'Tangerang').trim()
  const cleanWilayahName = rawWilayah.replace(/^kota\s+/i, '')
  const displayEyebrow = `DIREKTORI TANGGAP DARURAT · KOTA ${cleanWilayahName.toUpperCase()}`

  const filteredContacts = kontakPentingList.filter((k) => {
    // 1. Kategori Matching (Flexible by key or label)
    const matchCat =
      selectedKategori === 'all' ||
      k.kategori === selectedKategori ||
      (k.kategoriLabel && k.kategoriLabel.toLowerCase().includes(selectedKategori.toLowerCase()))

    // 2. Wilayah Scope Filter
    let matchScope = true
    if (selectedWilayahScope === 'lokal') {
      const targetW = cleanWilayahName.toLowerCase()
      const itemW = (k.wilayah || '').toLowerCase()
      const itemA = (k.alamat || '').toLowerCase()
      matchScope = itemW.includes(targetW) || itemA.includes(targetW)
    }

    // 3. Search Query Matching
    const q = searchQuery.trim().toLowerCase()
    const nameStr = (k.instansi || k.nama || '').toLowerCase()
    const picStr = (k.pic || k.kontakPerson || '').toLowerCase()
    const armadaStr = (k.armada || k.keterangan || k.siaga || '').toLowerCase()
    const addrStr = (k.alamat || '').toLowerCase()
    const telStr = (k.telepon || '').toLowerCase()
    const radioStr = (k.radioHT || '').toLowerCase()

    const matchQuery =
      q === '' ||
      nameStr.includes(q) ||
      picStr.includes(q) ||
      armadaStr.includes(q) ||
      addrStr.includes(q) ||
      telStr.includes(q) ||
      radioStr.includes(q)

    return matchCat && matchScope && matchQuery
  })

  const handleCopyContact = (kontak) => {
    const textToCopy = `${kontak.instansi || kontak.nama}\nPIC: ${kontak.pic || kontak.kontakPerson || '-'}\nTelp: ${kontak.telepon}\nWA: ${kontak.wa || kontak.telepon}\nAlamat: ${kontak.alamat}\nArmada: ${kontak.armada || kontak.keterangan || '-'}\nRadio: ${kontak.radioHT || '-'}`
    navigator.clipboard.writeText(textToCopy)
    setCopiedId(kontak.id)
    if (showNotif) {
      showNotif(`📋 Kontak darurat ${kontak.instansi || kontak.nama} berhasil disalin!`)
    }
    setTimeout(() => setCopiedId(null), 2500)
  }

  const getCategoryBadgeInfo = (kat) => {
    switch (kat) {
      case 'faskes':
      case 'Faskes / RS':
        return { label: 'Faskes & IGD', icon: <HeartPulse size={13} />, className: 'cat-faskes' }
      case 'damkar':
      case 'Damkar':
        return { label: 'Damkar & Penyelamatan', icon: <Flame size={13} />, className: 'cat-damkar' }
      case 'pmi':
      case 'PMI':
        return { label: 'PMI & Relawan', icon: <Shield size={13} />, className: 'cat-pmi' }
      case 'aparat':
      case 'Aparat Kecamatan':
        return { label: 'Satgas Kecamatan', icon: <Building2 size={13} />, className: 'cat-aparat' }
      case 'alat_berat':
      case 'Operator Alat Berat':
        return { label: 'Alat Berat PU', icon: <Truck size={13} />, className: 'cat-alat' }
      case 'posko':
      case 'Pengelola Posko':
        return { label: 'Koordinator Posko', icon: <Tent size={13} />, className: 'cat-posko' }
      case 'sar':
      case 'Basarnas & SAR':
        return { label: 'Basarnas & SAR', icon: <Radio size={13} />, className: 'cat-sar' }
      default:
        return { label: 'Instansi Siaga', icon: <Users size={13} />, className: 'cat-default' }
    }
  }

  return (
    <div className="contacts-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="contacts-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* 1. HEADER */}
        <div className="contacts-header">
          <div className="contacts-header-left">
            <div className="contacts-icon-badge">
              <PhoneCall size={22} />
            </div>
            <div>
              <div className="contacts-eyebrow">{displayEyebrow}</div>
              <h2 className="contacts-title">Kontak Penting & Komando Lapangan</h2>
              <span className="contacts-subtitle">
                Direktori taktis faskes IGD, damkar, PMI, camat, operator alat berat PUPR, pengelola posko, dan Basarnas siaga 24 jam.
              </span>
            </div>
          </div>
          <button type="button" className="contacts-btn-close" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>

        {/* 2. SEARCH & FILTER TOOLBAR */}
        <div className="contacts-filter-strip">
          <div className="contacts-search-row">
            <div className="contacts-search-box">
              <Search size={16} className="contacts-search-icon" />
              <input
                type="text"
                placeholder="Cari nama instansi, dokter/PIC, armada alat berat, lokasi, frekuensi HT..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="btn-clear-contacts-search"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Scope Switcher: Khusus Wilayah Lokal vs Semua Wilayah Terhubung */}
            <div className="contacts-scope-switcher">
              <button
                type="button"
                className={`scope-switch-pill ${selectedWilayahScope === 'lokal' ? 'active' : ''}`}
                onClick={() => setSelectedWilayahScope('lokal')}
                title={`Hanya tampilkan instansi tanggap darurat wilayah Kota ${cleanWilayahName}`}
              >
                <span>📍 Kota {cleanWilayahName}</span>
              </button>
              <button
                type="button"
                className={`scope-switch-pill ${selectedWilayahScope === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedWilayahScope('all')}
                title="Tampilkan seluruh kontak tanggap darurat lokal dan nasional"
              >
                <span>🌐 Semua Wilayah</span>
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="contacts-category-tabs" role="tablist">
            {KATEGORI_OPTIONS.map((cat) => {
              const IconComp = cat.icon
              const countInCat = kontakPentingList.filter(
                (k) => cat.key === 'all' || k.kategori === cat.key || (k.kategoriLabel && k.kategoriLabel.toLowerCase().includes(cat.key))
              ).length

              return (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  className={`cat-pill-btn ${selectedKategori === cat.key ? 'active' : ''}`}
                  onClick={() => setSelectedKategori(cat.key)}
                >
                  <IconComp size={13} />
                  <span>{cat.label}</span>
                  <span className="cat-count-tag">{countInCat}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* 3. CONTACT CARDS GRID */}
        <div className="contacts-grid-content">
          {filteredContacts.length === 0 ? (
            <div className="contacts-empty-state">
              <Search size={36} className="empty-search-icon" />
              <h4>Tidak Ada Kontak yang Sesuai</h4>
              <p>Tidak ditemukan instansi yang cocok dengan kata kunci atau filter yang Anda pilih.</p>
              <button
                type="button"
                className="btn-reset-filter"
                onClick={() => {
                  setSelectedKategori('all')
                  setSelectedWilayahScope('all')
                  setSearchQuery('')
                }}
              >
                Reset Semua Filter
              </button>
            </div>
          ) : (
            filteredContacts.map((c) => {
              const badgeInfo = getCategoryBadgeInfo(c.kategori || c.kategoriLabel)
              const orgName = c.instansi || c.nama || 'Instansi Tanggap Darurat'
              const picName = c.pic || c.kontakPerson || 'Pusdalops Siaga Bencana'
              const armadaText = c.armada || c.keterangan || c.siaga || 'Armada tanggap bencana siaga 24 jam'

              // WhatsApp link formatting
              const waNumber = (c.wa || c.telepon || '').replace(/\D/g, '').replace(/^0/, '62')
              const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
                `Halo ${orgName}, kami dari Pusdalops Satgas Komando Bencana berkoordinasi darurat terkait penanganan situasi di lapangan.`
              )}`
              const telLink = `tel:${(c.telepon || '').replace(/[^0-9+]/g, '')}`

              return (
                <div key={c.id || orgName} className="contact-tactical-card">
                  {/* Card Header Top */}
                  <div className="contact-card-top">
                    <span className={`contact-cat-badge ${badgeInfo.className}`}>
                      {badgeInfo.icon}
                      <span>{badgeInfo.label}</span>
                    </span>
                    <span className="contact-status-available">
                      <span className="status-indicator-dot" />
                      {c.siaga || 'Siaga 24 Jam Penuh'}
                    </span>
                  </div>

                  {/* Institution Name */}
                  <h3 className="contact-org-name">{orgName}</h3>

                  {/* Region badge */}
                  <div className="contact-jurisdiction-row">
                    <span className="jurisdiction-pill">
                      <MapPin size={11} /> {c.wilayah || 'Wilayah Komando'}
                    </span>
                    {c.radioHT && (
                      <span className="radio-freq-pill" title="Frekuensi Radio Komunikasi Handy Talkie Taktis">
                        <Radio size={11} /> {c.radioHT}
                      </span>
                    )}
                  </div>

                  {/* PIC / Officer in charge */}
                  <div className="contact-pic-row">
                    <UserCheck size={13} className="contact-row-icon text-emerald" />
                    <div>
                      <span className="contact-lbl">PIC Lapangan:</span>
                      <strong className="contact-pic-val">{picName}</strong>
                    </div>
                  </div>

                  {/* Complete Address */}
                  <div className="contact-address-row">
                    <MapPin size={13} className="contact-row-icon text-muted" />
                    <span>{c.alamat}</span>
                  </div>

                  {/* Armada & Resource Capacity Note */}
                  <div className="contact-armada-box">
                    <div className="armada-box-header">
                      <Truck size={12} className="text-blue" />
                      <strong>Armada & Kesiapan Tanggap Darurat:</strong>
                    </div>
                    <p className="armada-box-text">{armadaText}</p>
                  </div>

                  {/* Action Buttons Toolbar */}
                  <div className="contact-card-actions">
                    <a
                      href={telLink}
                      className="btn-contact-action btn-call"
                      title={`Panggil langsung ke nomor telepon ${c.telepon}`}
                    >
                      <PhoneCall size={14} />
                      <span>{c.telepon}</span>
                    </a>

                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-contact-action btn-wa"
                      title={`Buka obrolan WhatsApp resmi dengan ${picName}`}
                    >
                      <MessageSquare size={14} />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      className="btn-contact-copy"
                      onClick={() => handleCopyContact(c)}
                      title="Salin rincian kontak lengkap ke clipboard"
                      aria-label="Salin kontak"
                    >
                      {copiedId === c.id ? (
                        <Check size={15} className="text-emerald" />
                      ) : (
                        <Copy size={15} />
                      )}
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* 4. FOOTER */}
        <div className="contacts-modal-footer">
          <span className="contacts-footer-counter">
            Menampilkan <strong>{filteredContacts.length}</strong> dari {kontakPentingList.length} instansi tanggap darurat terverifikasi.
          </span>
          <button type="button" className="btn-contacts-done" onClick={onClose}>
            Tutup Direktori
          </button>
        </div>
      </div>
    </div>
  )
}
