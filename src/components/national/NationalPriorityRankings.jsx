import { useState } from 'react'
import {
  AlertTriangle,
  Users,
  Boxes,
  ShieldCheck,
  Send,
  Compass,
  PhoneCall,
  Activity,
  Flame,
  CheckCircle2,
  ChevronRight,
  Settings,
  X,
  Save,
  CheckCircle,
  FileCheck
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import './NationalPriorityRankings.css'

// Fungsi kalkulasi skor urgensi dinamis berbasis status, kapasitas, dan eskalasi
export const hitungSkorUrgensi = (w) => {
  let score = 0

  // 1. Status Operasional (0 - 35 poin)
  if (w.status === 'Tanggap Darurat' || w.statusOperasional === 'Tanggap Darurat') score += 35
  else if (w.status === 'Siaga Bencana' || w.statusOperasional === 'Siaga Bencana') score += 20
  else if (w.status === 'Waspada' || w.statusOperasional === 'Waspada') score += 10

  // 2. Kebutuhan Eskalasi & Keparahan (0 - 25 poin)
  if (w.butuhEskalasi) score += 15
  if (w.keparahan === 'kritis') score += 10
  else if (w.keparahan === 'tinggi') score += 5

  // 3. Stok Logistik Kritis (0 - 20 poin)
  if (w.kapasitas) {
    if (w.kapasitas.stokLogistikPersen <= 25) score += 20
    else if (w.kapasitas.stokLogistikPersen <= 40) score += 12
    else if (w.kapasitas.stokLogistikPersen <= 60) score += 5
  }

  // 4. Okupansi Posko (0 - 10 poin)
  if (w.kapasitas && w.kapasitas.poskoKapasitas > 0) {
    const occ = (w.kapasitas.poskoTerisi / w.kapasitas.poskoKapasitas) * 100
    if (occ >= 90) score += 10
    else if (occ >= 75) score += 5
  }

  // 5. Skala Warga Terdampak (0 - 10 poin)
  if (w.wargaTerdampak > 3000 || w.korbanJiwa > 0) score += 10
  else if (w.wargaTerdampak > 1000) score += 5

  return Math.min(100, Math.max(15, score))
}

export default function NationalPriorityRankings({ onFocusRegionOnMap }) {
  const {
    wilayahNasionalList = [],
    setWilayahNasionalList,
    setNationalActiveTab,
    setSelectedWilayahNasional,
    setujuiPermintaanDukungan,
    permintaanDukunganList = [],
    setSupportQueueFilterRegion,
    catatAktivitasBNPB,
    showNotif,
  } = useApp()

  const [filterProvinsi, setFilterProvinsi] = useState('Semua')

  // Modal State Kelola Bencana
  const [manageModalTarget, setManageModalTarget] = useState(null)
  const [editStatus, setEditStatus] = useState('Tanggap Darurat')
  const [editEskalasi, setEditEskalasi] = useState(false)
  const [editTerdampak, setEditTerdampak] = useState(0)
  const [editMengungsi, setEditMengungsi] = useState(0)
  const [editKorbanLuka, setEditKorbanLuka] = useState(0)
  const [editKorbanJiwa, setEditKorbanJiwa] = useState(0)
  const [editInstruksi, setEditInstruksi] = useState('')

  const handleOpenManageModal = (w) => {
    setManageModalTarget(w)
    setEditStatus(w.status || 'Tanggap Darurat')
    setEditEskalasi(Boolean(w.butuhEskalasi))
    setEditTerdampak(w.wargaTerdampak || 0)
    setEditMengungsi(w.wargaMengungsi || 0)
    setEditKorbanLuka(w.korbanLuka || 0)
    setEditKorbanJiwa(w.korbanJiwa || 0)
    setEditInstruksi(w.alasanPrioritas || '')
  }

  const handleSaveManageModal = (e) => {
    e.preventDefault()
    if (!manageModalTarget) return

    setWilayahNasionalList((prev) =>
      prev.map((item) => {
        if (item.id === manageModalTarget.id) {
          return {
            ...item,
            status: editStatus,
            butuhEskalasi: editEskalasi,
            keparahan: editEskalasi ? 'kritis' : editStatus === 'Tanggap Darurat' ? 'tinggi' : editStatus === 'Siaga Bencana' ? 'sedang' : 'rendah',
            wargaTerdampak: Number(editTerdampak) || item.wargaTerdampak,
            wargaMengungsi: Number(editMengungsi) || item.wargaMengungsi,
            korbanLuka: Number(editKorbanLuka) || 0,
            korbanJiwa: Number(editKorbanJiwa) || 0,
            alasanPrioritas: editInstruksi || item.alasanPrioritas,
          }
        }
        return item
      })
    )

    if (catatAktivitasBNPB) {
      catatAktivitasBNPB(
        'kelola_bencana',
        'Pembaruan Status Bencana',
        `Pusdalops BNPB memperbarui status ${manageModalTarget.nama} menjadi "${editStatus}" (Eskalasi Pusat: ${editEskalasi ? 'Aktif' : 'Non-aktif'}).`,
        manageModalTarget.provinsi,
        'Pusdalops BNPB Pusat'
      )
    }

    if (showNotif) {
      showNotif(`Status dan parameter bencana ${manageModalTarget.nama} berhasil diperbarui oleh BNPB.`, 'success')
    }

    setManageModalTarget(null)
  }

  const handleResolveDisaster = () => {
    if (!manageModalTarget) return
    if (window.confirm(`Konfirmasi penutupan status darurat bencana di ${manageModalTarget.nama}? Wilayah akan dialihkan ke fase Pemulihan Pasca Bencana.`)) {
      setWilayahNasionalList((prev) =>
        prev.map((item) => {
          if (item.id === manageModalTarget.id) {
            return {
              ...item,
              status: 'Pemulihan Pasca Bencana',
              butuhEskalasi: false,
              keparahan: 'rendah',
              skorUrgensi: 20,
              alasanPrioritas: 'Penanganan darurat selesai. Memasuki tahap rehabilitasi dan rekonstruksi oleh BNPB & BPBD.',
            }
          }
          return item
        })
      )

      if (catatAktivitasBNPB) {
        catatAktivitasBNPB(
          'bencana_selesai',
          'Status Darurat Ditutup',
          `Keadaan darurat di ${manageModalTarget.nama} resmi ditutup oleh BNPB Pusat dan beralih ke Pemulihan Pasca Bencana.`,
          manageModalTarget.provinsi,
          'Pusdalops BNPB Pusat'
        )
      }

      if (showNotif) {
        showNotif(`Status darurat bencana di ${manageModalTarget.nama} berhasil diselesaikan.`, 'info')
      }

      setManageModalTarget(null)
    }
  }

  // Hitung ulang peringkat urgensi secara dinamis saat status atau kapasitas berubah
  const sortedRegions = [...wilayahNasionalList]
    .map((w) => {
      const dynamicScore = hitungSkorUrgensi(w)
      return {
        ...w,
        skorUrgensiDinamis: dynamicScore,
      }
    })
    .sort((a, b) => b.skorUrgensiDinamis - a.skorUrgensiDinamis)
    .map((w, idx) => ({
      ...w,
      rankDinamis: idx + 1,
    }))

  const provinsiList = ['Semua', ...new Set(wilayahNasionalList.map((w) => w.provinsi))]

  const filtered = filterProvinsi === 'Semua'
    ? sortedRegions
    : sortedRegions.filter((w) => w.provinsi === filterProvinsi)

  const handleActionSupport = (w) => {
    setSelectedWilayahNasional(w)
    if (setSupportQueueFilterRegion) {
      setSupportQueueFilterRegion(w.nama)
    }
    setNationalActiveTab('permintaan')
  }

  const handleActionMap = (w) => {
    setSelectedWilayahNasional(w)
    if (onFocusRegionOnMap) {
      onFocusRegionOnMap(w)
    }
  }

  return (
    <section className="national-priority-section" aria-label="Peringkat daerah prioritas nasional">
      {/* SECTION TITLEBAR */}
      <div className="priority-section-titlebar">
        <div className="titlebar-left">
          <div className="priority-title-beacon">
            <Flame size={20} />
          </div>
          <div>
            <h3 className="priority-main-title">Peringkat Daerah Prioritas Nasional</h3>
            <span className="priority-main-sub">
              Daftar wilayah krisis yang diurutkan secara dinamis berdasarkan indeks keparahan dampak, rasio pengungsi, dan batas kemampuan BPBD daerah
            </span>
          </div>
        </div>

        {/* PROVINCE FILTER */}
        <div className="priority-province-filter" role="group">
          {provinsiList.map((p) => (
            <button
              key={p}
              type="button"
              className={`btn-prov-filter ${filterProvinsi === p ? 'active' : ''}`}
              onClick={() => setFilterProvinsi(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* RANKINGS GRID FEED */}
      <div className="priority-cards-grid">
        {filtered.map((w) => {
          const isCritical = w.keparahan === 'kritis' || w.skorUrgensiDinamis >= 80
          const pendingReq = permintaanDukunganList.find(
            (r) =>
              (r.wilayahId === w.id || (r.wilayahNama && r.wilayahNama.toLowerCase().includes(w.nama.toLowerCase()))) &&
              r.status === 'Menunggu Persetujuan'
          )

          return (
            <article key={w.id} className={`priority-region-card ${isCritical ? 'critical' : ''}`}>
              {/* TOP HEADER */}
              <div className="card-top-header">
                <div className="card-rank-badge">
                  <span className="rank-num">#{w.rankDinamis}</span>
                  <span className="rank-label">Urgensi {w.skorUrgensiDinamis}/100</span>
                </div>

                <div className="card-badges-group">
                  <span className={`status-pill status-${(w.status || 'waspada').toLowerCase().replace(/\s+/g, '-')}`}>
                    {w.status}
                  </span>
                  {w.butuhEskalasi && (
                    <span className="badge-need-escalation">
                      🚨 Eskalasi Pusat
                    </span>
                  )}
                </div>
              </div>

              {/* REGION TITLE & EVENT */}
              <div className="card-identity-box">
                <h4 className="region-title">{w.nama}</h4>
                <span className="region-province">{w.provinsi}</span>
                <div className="disaster-tag-row">
                  <span className="disaster-chip">
                    <Activity size={13} /> {w.jenisBencana}
                  </span>
                  <span className="incident-counter-chip">
                    {w.kejadianAktif || 1} Titik Bencana
                  </span>
                </div>
              </div>

              {/* ALASAN PRIORITAS */}
              <div className="priority-reason-box">
                <span className="reason-label">Alasan Prioritas Nasional:</span>
                <p className="reason-text">{w.alasanPrioritas}</p>
              </div>

              {/* DEMOGRAPHICS STATS */}
              <div className="priority-metrics-row">
                <div className="rank-metric-box">
                  <strong className="metric-val">{(w.wargaTerdampak || 0).toLocaleString('id-ID')}</strong>
                  <span className="metric-lbl">Jiwa Terdampak</span>
                </div>
                <div className="rank-metric-box text-orange">
                  <strong className="metric-val">{(w.wargaMengungsi || 0).toLocaleString('id-ID')}</strong>
                  <span className="metric-lbl">Warga Mengungsi</span>
                </div>
                <div className="rank-metric-box text-red">
                  <strong className="metric-val">{w.korbanLuka || 0}</strong>
                  <span className="metric-lbl">Korban Luka</span>
                </div>
              </div>

              {/* KEBUTUHAN UTAMA */}
              <div className="priority-needs-dossier">
                <div className="needs-title">
                  <Boxes size={14} /> Kebutuhan Primer yang Belum Terpenuhi:
                </div>
                <p className="needs-content">{w.kebutuhanUtama || 'Logistik pangan darurat, tenda pengungsi, obat-obatan'}</p>
              </div>

              {/* STATUS RESPONS BPBD */}
              <div className="bpbd-response-status-bar">
                <ShieldCheck size={14} className="shield-icon" />
                <div className="response-info">
                  <span className="response-title">Status Respons BPBD:</span>
                  <span className="response-val">{w.responsBPBD || 'Koordinasi Satgas Lapangan'}</span>
                </div>
              </div>

              {/* FOOTER ACTIONS */}
              <div className="priority-card-actions">
                <button
                  type="button"
                  className="btn-action-view-map"
                  onClick={() => handleActionMap(w)}
                  title="Tinjau posisi wilayah ini di peta nasional"
                >
                  <Compass size={14} />
                  <span>Peta</span>
                </button>

                <button
                  type="button"
                  className="btn-action-manage-status"
                  onClick={() => handleOpenManageModal(w)}
                  title="Kelola status tanggap darurat dan eskalasi bencana wilayah ini"
                >
                  <Settings size={14} />
                  <span>Kelola Bencana</span>
                </button>

                <button
                  type="button"
                  className={pendingReq || w.butuhEskalasi ? "btn-action-escalate-now" : "btn-action-monitor-only"}
                  onClick={() => handleActionSupport(w)}
                  title={pendingReq ? "Tinjau permohonan dukungan yang menunggu persetujuan pusat" : "Buat formulir permohonan bantuan darurat resmi untuk wilayah ini"}
                >
                  <Send size={14} />
                  <span>{pendingReq ? 'Dukungan (1)' : 'Permohonan'}</span>
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {/* MODAL KELOLA STATUS BENCANA OLEH BNPB PUSAT */}
      {manageModalTarget && (
        <div className="modal-backdrop-priority" onClick={() => setManageModalTarget(null)}>
          <div className="modal-card-priority" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-priority">
              <div className="modal-title-wrap">
                <Settings size={20} className="modal-icon-settings" />
                <div>
                  <h3 className="modal-title-text">Kelola Bencana Skala Nasional</h3>
                  <span className="modal-subtitle-text">{manageModalTarget.nama} · {manageModalTarget.provinsi} ({manageModalTarget.jenisBencana})</span>
                </div>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setManageModalTarget(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveManageModal} className="modal-body-priority">
              <div className="form-group-priority">
                <label className="priority-form-label">Status Darurat Operasional Nasional</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="priority-select-field"
                >
                  <option value="Tanggap Darurat">🔴 Tanggap Darurat (Prioritas Kritis Lapangan)</option>
                  <option value="Siaga Bencana">🟠 Siaga Bencana (Siaga 1 Posko Aktif)</option>
                  <option value="Waspada">🟡 Waspada (Pemantauan Satelit & Patroli)</option>
                  <option value="Pemulihan Pasca Bencana">🟢 Pemulihan Pasca Bencana (Rehabilitasi)</option>
                </select>
              </div>

              <div className="form-group-priority checkbox-group">
                <label className="checkbox-container-priority">
                  <input
                    type="checkbox"
                    checked={editEskalasi}
                    onChange={(e) => setEditEskalasi(e.target.checked)}
                  />
                  <span className="checkbox-custom" />
                  <span className="checkbox-text">
                    <strong>🚨 Butuh Eskalasi Bantuan Pusat (BNPB)</strong>
                    <small>Aktifkan jika kemampuan logistik/armada BPBD setempat telah melampaui kapasitas (butuh helikopter/bantuan TNI/Polri).</small>
                  </span>
                </label>
              </div>

              <div className="form-grid-2-priority">
                <div className="form-group-priority">
                  <label className="priority-form-label">Estimasi Jiwa Terdampak</label>
                  <input
                    type="number"
                    min="0"
                    value={editTerdampak}
                    onChange={(e) => setEditTerdampak(e.target.value)}
                    className="priority-input-field"
                  />
                </div>
                <div className="form-group-priority">
                  <label className="priority-form-label">Jumlah Warga Mengungsi</label>
                  <input
                    type="number"
                    min="0"
                    value={editMengungsi}
                    onChange={(e) => setEditMengungsi(e.target.value)}
                    className="priority-input-field"
                  />
                </div>
              </div>

              <div className="form-grid-2-priority">
                <div className="form-group-priority">
                  <label className="priority-form-label">Korban Luka / Dirawat</label>
                  <input
                    type="number"
                    min="0"
                    value={editKorbanLuka}
                    onChange={(e) => setEditKorbanLuka(e.target.value)}
                    className="priority-input-field"
                  />
                </div>
                <div className="form-group-priority">
                  <label className="priority-form-label">Korban Jiwa</label>
                  <input
                    type="number"
                    min="0"
                    value={editKorbanJiwa}
                    onChange={(e) => setEditKorbanJiwa(e.target.value)}
                    className="priority-input-field"
                  />
                </div>
              </div>

              <div className="form-group-priority">
                <label className="priority-form-label">Instruksi & Alasan Penetapan Komando BNPB</label>
                <textarea
                  rows="3"
                  value={editInstruksi}
                  onChange={(e) => setEditInstruksi(e.target.value)}
                  className="priority-textarea-field"
                  placeholder="Catatan resmi komando, arahan pengerahan satgas, atau dasar penetapan status..."
                />
              </div>

              <div className="modal-footer-priority">
                <button
                  type="button"
                  className="btn-resolve-priority"
                  onClick={handleResolveDisaster}
                  title="Selesaikan keadaan darurat dan alihkan ke fase pemulihan pasca bencana"
                >
                  <CheckCircle size={15} />
                  <span>Selesaikan Status Darurat</span>
                </button>

                <div className="footer-right-buttons">
                  <button
                    type="button"
                    className="btn-cancel-priority"
                    onClick={() => setManageModalTarget(null)}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-save-priority"
                  >
                    <Save size={15} />
                    <span>Simpan Perubahan</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
