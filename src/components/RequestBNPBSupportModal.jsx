import { useState, useEffect } from 'react'
import {
  Building2,
  AlertTriangle,
  X,
  Send,
  Boxes,
  Truck,
  Plane,
  Users,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import './RequestBNPBSupportModal.css'

export default function RequestBNPBSupportModal({ isOpen, onClose }) {
  const {
    bpbdWilayah = 'Tangerang',
    ajukanPermintaanDukunganBaru,
    showNotif,
    catatAktivitas,
  } = useApp()

  const rawWilayah = (bpbdWilayah || 'Tangerang').trim()
  const cleanWilayahName = rawWilayah.replace(/^kota\s+/i, '')
  const displayWilayah = `Kota ${cleanWilayahName}`

  const [kategori, setKategori] = useState('Peralatan & Armada Evakuasi')
  const [urgensi, setUrgensi] = useState('kritis')
  const [rincian, setRincian] = useState('')
  const [alasanKhusus, setAlasanKhusus] = useState('')
  const [diajukanOleh, setDiajukanOleh] = useState(`Pusdalops BPBD ${displayWilayah}`)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Esc keyboard close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const KATEGORI_OPTIONS = [
    { label: 'Peralatan & Armada Evakuasi', icon: Truck, desc: 'Perahu karet fiber, truk amfibi, motor trail SAR' },
    { label: 'Logistik Pengungsi & Makanan Bayi', icon: Boxes, desc: 'Makanan siap saji, biskuit balita, air minum, hygiene kit' },
    { label: 'Alat Berat & Pompa Air Mobile', icon: Truck, desc: 'Pompa sedot banjir 500m³/jam, excavator, genset 50 KVA' },
    { label: 'Evakuasi Udara / Helikopter', icon: Plane, desc: 'Helikopter BNPB/TNI untuk daerah terisolir' },
    { label: 'Personel Medis & Obat Darurat', icon: Users, desc: 'Tim EMT darurat, tandu spinal, obat-obatan pascabanjir' },
  ]

  const PRESET_NEEDS = [
    '6 Unit Perahu Karet Fiber & Dayung Komando',
    '2 Unit Pompa Sedot Mobile 500 m³/jam (Alkon Heavy Duty)',
    '1.000 Paket Makanan Siap Saji & Dapur Umum BNPB',
    '50 Unit Tenda Pengungsi Keluarga & 300 Selimut Thermal',
    '500 Paket Susu Balita & Popok Bayi Darurat',
  ]

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!rincian.trim()) {
      alert('Harap isi rincian bantuan yang diminta ke BNPB Pusat.')
      return
    }

    setIsSubmitting(true)

    if (ajukanPermintaanDukunganBaru) {
      ajukanPermintaanDukunganBaru({
        wilayahId: 'WIL-TANGERANG',
        wilayahNama: displayWilayah,
        provinsi: 'Banten',
        kategori,
        urgensi,
        rincian: rincian.trim(),
        alasanKhusus: alasanKhusus.trim() || `Peningkatan eskalasi situasi banjir di ${displayWilayah}, stok dan kapasitas lokal memerlukan dukungan BNPB Pusat.`,
        diajukanOleh: diajukanOleh.trim() || `Pusdalops BPBD ${displayWilayah}`,
      })
    }

    if (catatAktivitas) {
      catatAktivitas(
        'dukungan_diminta',
        `Mengajukan permohonan dukungan resmi ke PUSDALOPS BNPB Pusat: "${rincian.trim()}" (Urgensi: ${urgensi.toUpperCase()})`
      )
    }

    if (showNotif) {
      showNotif(`🚨 Permintaan bantuan berhasil diajukan ke PUSDALOPS BNPB Pusat!`, 'success')
    }

    setIsSubmitting(false)
    setRincian('')
    setAlasanKhusus('')
    onClose()
  }

  return (
    <div className="req-bnpb-backdrop" onClick={onClose}>
      <div
        className="req-bnpb-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="req-bnpb-title"
      >
        {/* HEADER */}
        <div className="req-bnpb-header">
          <div className="req-bnpb-header-left">
            <div className="req-bnpb-icon-badge">
              <Building2 size={22} />
            </div>
            <div>
              <div className="req-bnpb-eyebrow">ESKALASI OPERASIONAL PUSAT · BNPB PUSAT</div>
              <h2 id="req-bnpb-title" className="req-bnpb-title">
                Ajukan Permintaan Dukungan ke BNPB Pusat
              </h2>
              <span className="req-bnpb-sub">
                Pusdalops BPBD {displayWilayah} meneruskan permintaan sumber daya darurat ke Pusat Krisis Nasional Graha BNPB
              </span>
            </div>
          </div>
          <button type="button" className="req-bnpb-close-btn" onClick={onClose} aria-label="Tutup">
            <X size={20} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="req-bnpb-form">
          <div className="req-bnpb-body">
            {/* NOTICE BANNER */}
            <div className="req-bnpb-notice">
              <ShieldCheck size={18} className="notice-icon-emerald" />
              <div className="notice-text">
                <strong>Protokol Perbantuan Tanggap Darurat Nasional:</strong>
                <span>
                  Permintaan ini akan langsung masuk ke Antrean Permintaan Dukungan BNPB Pusat secara real-time dan diprioritaskan berdasarkan skor keparahan wilayah.
                </span>
              </div>
            </div>

            {/* KATEGORI PILIHAN */}
            <div className="req-form-group">
              <label className="req-label">
                <Boxes size={15} /> Kategori Sumber Daya / Bantuan yang Diminta:
              </label>
              <div className="req-category-grid">
                {KATEGORI_OPTIONS.map((k) => {
                  const Icon = k.icon
                  const isSelected = kategori === k.label
                  return (
                    <button
                      key={k.label}
                      type="button"
                      className={`category-select-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => setKategori(k.label)}
                    >
                      <div className="cat-card-header">
                        <Icon size={16} />
                        <span className="cat-card-name">{k.label}</span>
                      </div>
                      <span className="cat-card-desc">{k.desc}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* TINGKAT URGENSI */}
            <div className="req-form-group">
              <label className="req-label">
                <AlertTriangle size={15} /> Tingkat Urgensi Kebutuhan:
              </label>
              <div className="urgency-selector-row">
                <label className={`urgency-option-pill critical ${urgensi === 'kritis' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="urgensi"
                    value="kritis"
                    checked={urgensi === 'kritis'}
                    onChange={() => setUrgensi('kritis')}
                  />
                  <span>🚨 Kritis (Segera / Evakuasi Jiwa)</span>
                </label>
                <label className={`urgency-option-pill high ${urgensi === 'tinggi' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="urgensi"
                    value="tinggi"
                    checked={urgensi === 'tinggi'}
                    onChange={() => setUrgensi('tinggi')}
                  />
                  <span>⚠️ Mendesak (&lt; 24 Jam)</span>
                </label>
                <label className={`urgency-option-pill normal ${urgensi === 'sedang' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="urgensi"
                    value="sedang"
                    checked={urgensi === 'sedang'}
                    onChange={() => setUrgensi('sedang')}
                  />
                  <span>📦 Siaga Cadangan</span>
                </label>
              </div>
            </div>

            {/* RINCIAN BANTUAN */}
            <div className="req-form-group">
              <div className="rincian-header-row">
                <label htmlFor="rincianBantuan" className="req-label">
                  Rincian Kebutuhan Spesifik & Kuantitas:
                </label>
                <span className="rincian-hint">Klik rekomendasi cepat di bawah untuk mengisi</span>
              </div>

              {/* QUICK CHIPS */}
              <div className="preset-chips-row">
                {PRESET_NEEDS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="preset-chip-btn"
                    onClick={() => {
                      if (rincian.includes(preset)) return
                      setRincian(rincian ? `${rincian}, ${preset}` : preset)
                    }}
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <textarea
                id="rincianBantuan"
                className="req-textarea"
                rows={3}
                required
                value={rincian}
                onChange={(e) => setRincian(e.target.value)}
                placeholder="Contoh: 6 Unit Perahu Karet Fiber, 2 Unit Pompa Alkon 500m³/jam, 1000 Paket Pangan Siap Saji..."
              />
            </div>

            {/* ALASAN & SITUASI LAPANGAN */}
            <div className="req-form-group">
              <label htmlFor="alasanKhusus" className="req-label">
                Alasan & Kondisi Darurat Terkini di Lapangan:
              </label>
              <textarea
                id="alasanKhusus"
                className="req-textarea"
                rows={2}
                value={alasanKhusus}
                onChange={(e) => setAlasanKhusus(e.target.value)}
                placeholder="Contoh: Ketinggian luapan air Kali Angke di Ciledug Indah mencapai 1.5m. Akses jalan terputus dan stok logistik sembako posko lokal menipis..."
              />
            </div>

            {/* PETUGAS PENGAJU */}
            <div className="req-form-group">
              <label htmlFor="diajukanOleh" className="req-label">
                Identitas Petugas Pengaju / Yurisdiksi:
              </label>
              <input
                id="diajukanOleh"
                type="text"
                className="req-input-text"
                value={diajukanOleh}
                onChange={(e) => setDiajukanOleh(e.target.value)}
              />
            </div>
          </div>

          {/* FOOTER */}
          <div className="req-bnpb-footer">
            <button type="button" className="btn-cancel-req" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn-submit-req" disabled={isSubmitting}>
              <Send size={16} />
              <span>{isSubmitting ? 'Mengirim ke BNPB...' : 'Kirim Permintaan ke BNPB Pusat'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

