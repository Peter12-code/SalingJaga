import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Users,
  Search,
  CheckCircle2,
  Share2,
  Building2,
  ArrowRight,
  ShieldCheck,
  Check,
  MapPin,
  HeartHandshake,
  PhoneCall,
  FileCheck,
  Video,
  Truck,
  X,
  AlertCircle,
  ExternalLink,
  Filter,
  Sparkles,
  RefreshCw,
  Eye,
  User,
  Clock,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react'
import axios from 'axios'
import { API_BASE } from '../../config/api'
import { useApp } from '../../context/AppContext'
import './NationalFamilyAggregator.css'

const TAHAPAN_OPTIONS = [
  {
    kode: 1,
    label: 'Tahap 1: Verifikasi Berkas & Identitas',
    desc: 'Pengecekan NIK/KK, foto pelapor, dan catatan fisik pengungsi di posko tujuan',
  },
  {
    kode: 2,
    label: 'Tahap 2: Video Call & Konfirmasi Keluarga',
    desc: 'Panggilan daring tatap muka didampingi petugas BPBD kedua posko',
  },
  {
    kode: 3,
    label: 'Tahap 3: Koordinasi Armada Penjemputan / Evakuasi',
    desc: 'Pengaturan transportasi antarposko/antarprovinsi untuk reuni fisik',
  },
  {
    kode: 4,
    label: 'Berhasil Dipertemukan (Reuni Selesai)',
    desc: 'Keluarga telah berkumpul kembali dan berita acara serah terima rampung',
  },
]

const FALLBACK_REPORTS = [
  {
    id: 'mp-001',
    fullName: 'Sri Wahyuni',
    nickname: 'Bu Yuni',
    age: 'Sekitar 60 tahun',
    origin: 'Ciledug Indah, Tangerang',
    lastKnownLocation: 'Komplek Ciledug Indah RW 06',
    lastKnownTime: 'Kemarin sore saat tanggul jebol',
    lastClothing: 'Daster batik ungu bunga-bunga',
    notes: 'Terpisah saat perahu evakuasi pertama merapat.',
    relationship: 'Anak (Rian)',
    reporterContact: '0812-3456-7890',
    status: 'Menunggu verifikasi petugas',
    wilayah: 'Kota Tangerang',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'mp-002',
    fullName: 'Budi Santoso',
    nickname: 'Budi',
    age: '32 tahun',
    origin: 'Periuk Damai, Tangerang',
    lastKnownLocation: 'Pintu Air Ledug Periuk',
    lastKnownTime: 'Pagi ini',
    lastClothing: 'Kaos hitam celana jeans',
    notes: 'Sempat membantu evakuasi warga lanjut usia.',
    relationship: 'Istri',
    reporterContact: '0898-7654-3210',
    status: 'Kecocokan terkonfirmasi',
    wilayah: 'Kota Tangerang',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'mp-003',
    fullName: 'Anisa',
    nickname: 'Ica',
    age: '8 tahun',
    origin: 'Pasar Lama, Sukasari, Tangerang',
    lastKnownLocation: 'Area ruko Pasar Lama',
    lastKnownTime: 'Kemarin malam saat luapan',
    lastClothing: 'Baju merah celana pendek',
    notes: 'Terpisah dari ibu saat kobaran air merambat.',
    relationship: 'Ayah',
    reporterContact: '0811-2233-4455',
    status: 'Pencarian dibuat',
    wilayah: 'Kota Tangerang',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'mp-004',
    fullName: 'Dewi Sartika',
    nickname: 'Dewi',
    age: '28 tahun',
    origin: 'Padang Barat, Sumatera Barat',
    lastKnownLocation: 'Pantai Muaro Padang',
    lastKnownTime: 'Kemarin siang',
    lastClothing: 'Jilbab cokelat, jaket denim',
    notes: 'Gempa pesisir pantai meruntuhkan deretan ruko.',
    relationship: 'Suami',
    reporterContact: '0813-4455-6677',
    status: 'Pencarian dibuat',
    wilayah: 'Kota Padang',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'mp-005',
    fullName: 'Rian Hidayat',
    nickname: 'Rian',
    age: '25 tahun',
    origin: 'Ciledug Indah, Tangerang',
    lastKnownLocation: 'Toko Roti Ciledug',
    lastKnownTime: 'Sore hari',
    lastClothing: 'Kaos biru, celana pendek',
    notes: 'Membantu warga lanjut usia saat air naik cepat.',
    relationship: 'Kakak',
    reporterContact: '0812-9988-7766',
    status: 'Pencarian dibuat',
    wilayah: 'Kota Tangerang',
    timestamp: new Date().toISOString(),
  },
]

const FALLBACK_REGISTRATIONS = [
  {
    id: 'reg-001',
    name: 'Yuni',
    nickname: 'Bu Yuni',
    ageEstimate: 'Sekitar 65 tahun',
    origin: 'Ciledug Indah, Tangerang',
    currentShelter: 'Posko Pengungsian GOR Dimyati',
    wilayah: 'Kota Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Evakuasi Ciledug Indah RW 06',
    companions: 'Sendiri',
    notes: 'Agak linglung, lansia hipertensi',
    isVerified: true,
  },
  {
    id: 'reg-002',
    name: 'Budi Santoso',
    nickname: 'Budi',
    ageEstimate: '32 tahun',
    origin: 'Periuk Jaya, Tangerang',
    currentShelter: 'Posko Siaga Banjir Periuk',
    wilayah: 'Kota Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Tanggul Kali Ledug Periuk',
    companions: 'Istri dan 1 anak balita',
    notes: 'Rumah terendam 1.8m, butuh popok bayi',
    isVerified: true,
  },
  {
    id: 'reg-003',
    name: 'Anisa',
    nickname: 'Ica',
    ageEstimate: '8 tahun',
    origin: 'Sukasari, Tangerang',
    currentShelter: 'Posko Evakuasi Balai Warga Ciledug',
    wilayah: 'Kota Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Atap ruko Pasar Lama',
    companions: 'Terpisah dari orang tua',
    notes: 'Mencari ibunya (Sri Wahyuni)',
    isVerified: false,
  },
  {
    id: 'reg-004',
    name: 'Suparman',
    nickname: 'Pak Parman',
    ageEstimate: '70 tahun',
    origin: 'Ciledug Indah, Tangerang',
    currentShelter: 'Posko Pengungsian GOR Dimyati',
    wilayah: 'Kota Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Evakuasi Ciledug Indah',
    companions: 'Istri (Yuni)',
    notes: 'Sakit asma, butuh inhaler',
    isVerified: true,
  },
  {
    id: 'reg-005',
    name: 'Dewi Sartika',
    nickname: 'Dewi',
    ageEstimate: '28 tahun',
    origin: 'Padang Barat, Sumbar',
    currentShelter: 'Posko Komando BNPB Padang Barat',
    wilayah: 'Kota Padang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Pantai Muaro Padang',
    companions: 'Anak (1 tahun)',
    notes: 'Penyintas gempa pesisir',
    isVerified: true,
  },
  {
    id: 'reg-006',
    name: 'Lia Lestari',
    nickname: 'Lia',
    ageEstimate: '31 tahun',
    origin: 'Sungai Kunjang, Samarinda',
    currentShelter: 'Posko Darurat GOR Segiri Samarinda',
    wilayah: 'Samarinda',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Kawasan Karhutla Palaran',
    companions: 'Sendiri',
    notes: 'Sesak napas akibat kabut asap',
    isVerified: false,
  },
]

export default function NationalFamilyAggregator() {
  const {
    keluargaLintasDaerahData,
    setKeluargaLintasDaerahData,
    rekonsiliasiKasusLintasDaerah,
    catatAktivitasBNPB,
    showNotif,
  } = useApp()

  const { agregatNasional, kasusEskalasi = [] } = keluargaLintasDaerahData || {}

  // SUB-TABS: 'eskalasi' | 'laporan' | 'posko' | 'klaim'
  const [activeSubTab, setActiveSubTab] = useState('eskalasi')

  // DATA STATES
  const [reports, setReports] = useState([])
  const [registrations, setRegistrations] = useState([])
  const [claims, setClaims] = useState([])
  const [isLoadingData, setIsLoadingData] = useState(false)

  // FILTER & SEARCH
  const [searchQuery, setSearchQuery] = useState('')
  const [filterWilayah, setFilterWilayah] = useState('Semua')

  // RECONCILIATION MODAL STATE
  const [activeModalCase, setActiveModalCase] = useState(null)
  const [selectedTahap, setSelectedTahap] = useState(TAHAPAN_OPTIONS[0].label)
  const [catatanInput, setCatatanInput] = useState('')
  const [operatorInput, setOperatorInput] = useState('Satgas Reuni BNPB Regional 2')
  const [checkedEvidence, setCheckedEvidence] = useState([
    'Fotokopi Kartu Keluarga / Akta Kelahiran',
    'Ciri Fisik & Pakaian Terakhir Terverifikasi',
  ])

  // ESCALATE MODAL STATE
  const [escalateTargetReport, setEscalateTargetReport] = useState(null)
  const [escalatePoskoAsal, setEscalatePoskoAsal] = useState('')
  const [escalatePoskoTujuan, setEscalatePoskoTujuan] = useState('Posko Rujukan Lintas Daerah')
  const [escalateWilayahTujuan, setEscalateWilayahTujuan] = useState('DKI Jakarta / Luar Daerah')
  const [escalateCatatan, setEscalateCatatan] = useState('Keluarga terpisah antarwilayah administratif, membutuhkan koordinasi satgas BNPB Pusat.')

  // FETCH ALL DATA (CITIZEN REPORTS, SHELTERS, CLAIMS)
  const fetchAllNationalData = useCallback(async () => {
    setIsLoadingData(true)
    try {
      const [resReports, resRegs, resClaims] = await Promise.all([
        axios.get(`${API_BASE}/admin/missing-persons`, { timeout: 3500 }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/admin/shelter-registrations`, { timeout: 3500 }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/admin/family-claims`, { timeout: 3500 }).catch(() => ({ data: [] })),
      ])

      // 1. Process Reports
      let mergedReports = resReports.data && resReports.data.length > 0 ? resReports.data : FALLBACK_REPORTS
      try {
        const localSaved = JSON.parse(localStorage.getItem('salingjaga_my_missing_persons') || '[]')
        if (localSaved.length > 0) {
          const map = new Map()
          mergedReports.forEach((r) => map.set(r.id, r))
          localSaved.forEach((r) => map.set(r.id, r))
          mergedReports = Array.from(map.values())
        }
      } catch (err) {
        console.warn('Failed parsing local missing persons:', err)
      }
      setReports(mergedReports)

      // 2. Process Registrations
      const mergedRegs = resRegs.data && resRegs.data.length > 0 ? resRegs.data : FALLBACK_REGISTRATIONS
      setRegistrations(mergedRegs)

      // 3. Process Claims
      const mergedClaims = resClaims.data && resClaims.data.length > 0 ? resClaims.data : [
        {
          id: 'CLM-001',
          claimantName: 'Elmer Sukardi',
          claimantPhone: '0812-9988-7711',
          relationship: 'Anak Kandung',
          refugeeName: 'Yuni',
          shelterName: 'Posko Pengungsian GOR Dimyati',
          wilayah: 'Kota Tangerang',
          status: 'verified',
          notes: 'Telah diverifikasi petugas posko melalui pencocokan foto Kartu Keluarga.',
          createdAt: new Date().toISOString(),
        },
      ]
      setClaims(mergedClaims)
    } catch (e) {
      console.warn('Error loading national family data:', e.message)
      setReports(FALLBACK_REPORTS)
      setRegistrations(FALLBACK_REGISTRATIONS)
    } finally {
      setIsLoadingData(false)
    }
  }, [])

  useEffect(() => {
    fetchAllNationalData()
  }, [fetchAllNationalData])

  // Live SSE / Cross-Tab Sync untuk agregasi keluarga nasional
  useEffect(() => {
    const onLiveFamilyUpdate = () => {
      fetchAllNationalData()
    }
    window.addEventListener('salingjaga_family_updated', onLiveFamilyUpdate)
    return () => window.removeEventListener('salingjaga_family_updated', onLiveFamilyUpdate)
  }, [fetchAllNationalData])

  // ESC KEYBOARD LISTENER
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activeModalCase) setActiveModalCase(null)
        if (escalateTargetReport) setEscalateTargetReport(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeModalCase, escalateTargetReport])

  // DYNAMIC MACRO KPIS
  const totalLaporanPencarian = reports.length + (kasusEskalasi?.length || 0)
  const totalBerhasil = (agregatNasional?.berhasilDipertemukan || 1041) + claims.filter((c) => c.status === 'verified').length
  const totalPengungsiNasional = registrations.length
  const percentResolved = totalLaporanPencarian > 0
    ? Math.min(100, Math.round((totalBerhasil / (totalLaporanPencarian + totalBerhasil)) * 100))
    : 85

  // RECONCILIATION MODAL HANDLERS
  const openReconcileModal = (kasus) => {
    setActiveModalCase(kasus)
    setSelectedTahap(kasus.status || TAHAPAN_OPTIONS[0].label)
    setCatatanInput(kasus.catatanVerifikasi || 'Pencocokan data dasar telah diverifikasi oleh petugas posko kedua daerah.')
    setOperatorInput(kasus.petugasPenghubung || 'Satgas Reuni BNPB Pusat')

    if (Array.isArray(kasus.buktiPencocokan)) {
      setCheckedEvidence([...kasus.buktiPencocokan])
    } else if (typeof kasus.buktiPencocokan === 'string' && kasus.buktiPencocokan.trim()) {
      setCheckedEvidence(kasus.buktiPencocokan.split(',').map((s) => s.trim()).filter(Boolean))
    } else {
      setCheckedEvidence([
        'Fotokopi Kartu Keluarga / Akta Kelahiran',
        'Ciri Fisik & Pakaian Terakhir Terverifikasi',
      ])
    }
  }

  const handleToggleEvidence = (item) => {
    if (checkedEvidence.includes(item)) {
      setCheckedEvidence(checkedEvidence.filter((e) => e !== item))
    } else {
      setCheckedEvidence([...checkedEvidence, item])
    }
  }

  const handleSaveReconciliation = () => {
    if (!activeModalCase) return

    const matchedTahap = TAHAPAN_OPTIONS.find((t) => t.label === selectedTahap)
    const tahapKode = matchedTahap ? matchedTahap.kode : 1

    rekonsiliasiKasusLintasDaerah(activeModalCase.id, {
      tahapKode,
      statusBaru: selectedTahap,
      catatanVerifikasi: catatanInput,
      buktiPencocokan: [...checkedEvidence],
      picPoskoAsal: activeModalCase.picPoskoAsal || 'PIC Posko Pelapor',
      picPoskoTujuan: activeModalCase.picPoskoTujuan || 'PIC Posko Rujukan',
      operator: operatorInput || 'Satgas Pusdalops Reuni BNPB Pusat',
    })

    if (showNotif) {
      showNotif(`✅ Progres rekonsiliasi #${activeModalCase.id} diperbarui ke "${selectedTahap}".`, 'success')
    }

    setActiveModalCase(null)
  }

  // ESCALATE REPORT TO CROSS-REGIONAL CASE
  const handleOpenEscalateModal = (report) => {
    setEscalateTargetReport(report)
    setEscalatePoskoAsal(`Posko Evakuasi ${report.wilayah || 'Kota Tangerang'}`)
    setEscalatePoskoTujuan('Posko Induk Rujukan Lintas Daerah')
    setEscalateWilayahTujuan('Luar Daerah / Provinsi')
    setEscalateCatatan(`Keluarga terpisah saat musibah di ${report.lastKnownLocation || report.origin || 'daerah bencana'}. Membutuhkan pencarian di posko pengungsian provinsi lain.`)
  }

  const handleConfirmEscalation = (e) => {
    e.preventDefault()
    if (!escalateTargetReport) return

    const nextId = `KS-2026-0${(kasusEskalasi?.length || 0) + 1}`
    const newCase = {
      id: nextId,
      idLaporanWarga: escalateTargetReport.id,
      idRegistrasiPosko: '',
      namaOrangHilang: escalateTargetReport.fullName || escalateTargetReport.name,
      deskripsi: escalateTargetReport.notes || escalateTargetReport.lastClothing || 'Pencarian keluarga terpisah antarwilayah administratif',
      status: 'Tahap 1: Verifikasi Berkas & Identitas',
      pelapor: escalateTargetReport.relationship ? `${escalateTargetReport.relationship} (${escalateTargetReport.reporterContact || 'Pelapor'})` : 'Keluarga Pelapor',
      poskoAsal: escalatePoskoAsal,
      wilayahAsal: escalateTargetReport.wilayah || 'Kota Tangerang',
      provinsiAsal: 'Banten',
      picPoskoAsal: 'Satgas BPBD Daerah Pelapor',
      kontakPoskoAsal: '021-5582-144',
      poskoDitemukan: escalatePoskoTujuan,
      wilayahDitemukan: escalateWilayahTujuan,
      provinsiDitemukan: 'Indonesia',
      picPoskoTujuan: 'Satgas Posko Rujukan Lintas Wilayah',
      kontakPoskoTujuan: '0811-2233-4455',
      petugasPenghubung: 'Pusdalops BNPB Pusat - Deputi Penanganan Darurat',
      buktiPencocokan: ['Dokumen Kartu Keluarga / Akta Kelahiran', 'Ciri Fisik Terverifikasi'],
      catatanVerifikasi: escalateCatatan,
    }

    setKeluargaLintasDaerahData((prev) => ({
      ...prev,
      kasusEskalasi: [newCase, ...(prev?.kasusEskalasi || [])],
      agregatNasional: {
        ...prev?.agregatNasional,
        kasusEskalasiLintasWilayah: (prev?.agregatNasional?.kasusEskalasiLintasWilayah || 0) + 1,
      },
    }))

    catatAktivitasBNPB(
      'eskalasi_kasus',
      'Kasus Antarposko Dibuat',
      `Kasus baru #${nextId} (${newCase.namaOrangHilang}) berhasil dieskalasikan ke koordinasi antarposko BNPB Pusat.`,
      newCase.wilayahAsal,
      'Satgas Pusdalops BNPB Pusat'
    )

    if (showNotif) {
      showNotif(`⚡ Kasus ${newCase.namaOrangHilang} berhasil dieskalasikan ke Koordinasi Antarposko BNPB!`, 'success')
    }

    setEscalateTargetReport(null)
    setActiveSubTab('eskalasi')
  }

  // FILTERED DATA
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const q = searchQuery.toLowerCase()
      const matchQuery =
        !q ||
        (r.fullName && r.fullName.toLowerCase().includes(q)) ||
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.nickname && r.nickname.toLowerCase().includes(q)) ||
        (r.origin && r.origin.toLowerCase().includes(q)) ||
        (r.id && r.id.toLowerCase().includes(q))

      const matchWilayah =
        filterWilayah === 'Semua' ||
        (r.wilayah && r.wilayah.toLowerCase().includes(filterWilayah.toLowerCase())) ||
        (r.origin && r.origin.toLowerCase().includes(filterWilayah.toLowerCase()))

      return matchQuery && matchWilayah
    })
  }, [reports, searchQuery, filterWilayah])

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((reg) => {
      const q = searchQuery.toLowerCase()
      const matchQuery =
        !q ||
        (reg.name && reg.name.toLowerCase().includes(q)) ||
        (reg.nickname && reg.nickname.toLowerCase().includes(q)) ||
        (reg.currentShelter && reg.currentShelter.toLowerCase().includes(q)) ||
        (reg.origin && reg.origin.toLowerCase().includes(q))

      const matchWilayah =
        filterWilayah === 'Semua' ||
        (reg.wilayah && reg.wilayah.toLowerCase().includes(filterWilayah.toLowerCase())) ||
        (reg.currentShelter && reg.currentShelter.toLowerCase().includes(filterWilayah.toLowerCase()))

      return matchQuery && matchWilayah
    })
  }, [registrations, searchQuery, filterWilayah])

  return (
    <section className="national-family-section" aria-label="Temukan keluarga lintas daerah dan eskalasi antarposko">
      {/* HEADER */}
      <div className="family-section-header">
        <div className="family-header-left">
          <div className="family-icon-badge">
            <HeartHandshake size={22} />
          </div>
          <div>
            <div className="family-eyebrow">REKONSILIASI PENYINTAS BENCANA ANTARPROVINSI</div>
            <h3 className="family-title">Temukan Keluarga Lintas Daerah & Pengungsi Nasional</h3>
            <span className="family-sub">
              Monitoring agregat pencarian orang hilang se-Indonesia, data pengungsi antarposko, dan fasilitasi reuni keluarga terpisah
            </span>
          </div>
        </div>

        <button
          type="button"
          className="btn-refresh-family-data"
          onClick={fetchAllNationalData}
          title="Perbarui data pencarian dan pengungsi dari posko se-Indonesia"
        >
          <RefreshCw size={14} className={isLoadingData ? 'spinning' : ''} />
          <span>Segarkan Data Posko</span>
        </button>
      </div>

      {/* AGREGAT MACRO KPI GRID */}
      <div className="family-macro-kpi-grid">
        <div className="macro-kpi-card">
          <span className="macro-kpi-num">{totalLaporanPencarian.toLocaleString('id-ID')}</span>
          <span className="macro-kpi-label">Total Laporan Pencarian Nasional</span>
          <span className="macro-kpi-hint">Warga Kota Tangerang, Padang, Samarinda, dll.</span>
        </div>

        <div className="macro-kpi-card highlight-green">
          <span className="macro-kpi-num">{totalBerhasil.toLocaleString('id-ID')}</span>
          <span className="macro-kpi-label">Berhasil Dipertemukan ({percentResolved}%)</span>
          <span className="macro-kpi-hint">Selesai diverifikasi posko & BNPB</span>
        </div>

        <div className="macro-kpi-card highlight-blue">
          <span className="macro-kpi-num">{totalPengungsiNasional.toLocaleString('id-ID')}</span>
          <span className="macro-kpi-label">Pengungsi Terdata di Seluruh Posko</span>
          <span className="macro-kpi-hint">GOR Dimyati, Periuk, Padang, Segiri, dll.</span>
        </div>

        <div className="macro-kpi-card highlight-amber">
          <span className="macro-kpi-num">{kasusEskalasi.length}</span>
          <span className="macro-kpi-label">Eskalasi Antarposko / Provinsi</span>
          <span className="macro-kpi-hint">Membutuhkan koordinasi BNPB Pusat</span>
        </div>
      </div>

      {/* STRATEGIC NOTICE */}
      <div className="family-strategic-notice">
        <ShieldCheck size={18} className="notice-icon" />
        <div className="notice-content">
          <strong>Pusat Rekonsiliasi & Integrasi Data Nasional BNPB:</strong>
          <p>
            Modul ini menyatukan laporan orang hilang dari warga di portal warga, registrasi penyintas posko pengungsian oleh BPBD daerah, dan permohonan klaim keluarga. Pusdalops BNPB memfasilitasi rekonsiliasi data, verifikasi kartu keluarga, dan video call daring antarposko.
          </p>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION BAR */}
      <div className="family-subtabs-toolbar">
        <div className="family-subtabs-group" role="tablist">
          <button
            type="button"
            className={`family-subtab-btn ${activeSubTab === 'eskalasi' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('eskalasi')}
          >
            <Share2 size={15} />
            <span>Antrean Kasus Eskalasi Antarposko</span>
            <span className="family-subtab-count badge-amber">{kasusEskalasi.length}</span>
          </button>

          <button
            type="button"
            className={`family-subtab-btn ${activeSubTab === 'laporan' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('laporan')}
          >
            <Users size={15} />
            <span>Seluruh Laporan Warga se-Indonesia</span>
            <span className="family-subtab-count badge-blue">{reports.length}</span>
          </button>

          <button
            type="button"
            className={`family-subtab-btn ${activeSubTab === 'posko' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('posko')}
          >
            <Building2 size={15} />
            <span>Data Pengungsi Seluruh Posko</span>
            <span className="family-subtab-count badge-emerald">{registrations.length}</span>
          </button>

          <button
            type="button"
            className={`family-subtab-btn ${activeSubTab === 'klaim' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('klaim')}
          >
            <HeartHandshake size={15} />
            <span>Pantau Klaim Keluarga Masuk</span>
            <span className="family-subtab-count badge-purple">{claims.length}</span>
          </button>
        </div>

        {/* SEARCH & REGION FILTER */}
        {(activeSubTab === 'laporan' || activeSubTab === 'posko') && (
          <div className="family-filter-toolbar">
            <div className="family-search-input-wrapper">
              <Search size={14} className="search-icon-muted" />
              <input
                type="text"
                placeholder="Cari nama korban, asal, posko, atau ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="family-search-input"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="btn-clear-search"
                  onClick={() => setSearchQuery('')}
                >
                  ×
                </button>
              )}
            </div>

            <div className="family-region-chips">
              {['Semua', 'Kota Tangerang', 'Kota Padang', 'Samarinda'].map((wil) => (
                <button
                  key={wil}
                  type="button"
                  className={`family-region-chip ${filterWilayah === wil ? 'active' : ''}`}
                  onClick={() => setFilterWilayah(wil)}
                >
                  {wil}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 1. TAB: KASUS ESKALASI ANTARPOSKO */}
      {activeSubTab === 'eskalasi' && (
        <div className="inter-region-cases-wrapper">
          <div className="cases-header-row">
            <h4 className="cases-section-title">
              Antrean Kasus Terpisah Lintas Wilayah ({kasusEskalasi.length} Kasus Terpantau)
            </h4>
            <span className="cases-instruction-hint">
              Klik “Fasilitasi Penghubungan Antarposko” untuk memverifikasi kontak, bukti, dan tahapan proses reuni.
            </span>
          </div>

          <div className="cases-cards-feed">
            {kasusEskalasi.map((kasus) => {
              const isResolved =
                kasus.status?.includes('Berhasil Dipertemukan') || kasus.status?.includes('Reuni Selesai')

              return (
                <div key={kasus.id} className={`inter-case-card ${isResolved ? 'case-resolved' : ''}`}>
                  {/* TOP IDENTIFIERS */}
                  <div className="case-card-top">
                    <div className="case-identifiers-cluster">
                      <span className="case-id">#{kasus.id}</span>
                      {kasus.idLaporanWarga && (
                        <span className="case-link-pill pill-citizen">
                          Laporan Warga: <strong>{kasus.idLaporanWarga}</strong>
                        </span>
                      )}
                      {kasus.idRegistrasiPosko && (
                        <span className="case-link-pill pill-shelter">
                          Posko Rujukan: <strong>{kasus.idRegistrasiPosko}</strong>
                        </span>
                      )}
                    </div>

                    <span className={`case-status-pill ${isResolved ? 'pill-resolved' : 'pill-pending'}`}>
                      {kasus.status}
                    </span>
                  </div>

                  <div className="case-body-main">
                    <h5 className="case-person-name">{kasus.namaOrangHilang}</h5>
                    <p className="case-desc">{kasus.deskripsi}</p>
                  </div>

                  {/* TWO SHELTERS COMPARISON MATRIX */}
                  <div className="case-shelters-dual-grid">
                    {/* ASAL */}
                    <div className="shelter-col origin-col">
                      <div className="shelter-col-header">
                        <span className="dot-shelter origin-dot" />
                        <span className="shelter-kicker">POSKO PELAPOR (ASAL)</span>
                      </div>
                      <strong className="shelter-title">{kasus.poskoAsal || kasus.pelapor}</strong>
                      <span className="shelter-geo">{kasus.wilayahAsal || kasus.provinsiAsal}</span>

                      <div className="shelter-contacts-sub">
                        <span>Pelapor: <strong>{kasus.pelapor}</strong></span>
                        {kasus.kontakPelapor && <span className="contact-small">Telp: {kasus.kontakPelapor}</span>}
                        {kasus.picPoskoAsal && (
                          <div className="pic-line">
                            <PhoneCall size={11} />
                            <span>PIC: <strong>{kasus.picPoskoAsal}</strong> ({kasus.kontakPoskoAsal})</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shelter-bridge-divider">
                      <div className="bridge-line" />
                      <div className="bridge-icon">
                        <ArrowRight size={14} />
                      </div>
                    </div>

                    {/* DITEMUKAN */}
                    <div className="shelter-col dest-col">
                      <div className="shelter-col-header">
                        <span className="dot-shelter dest-dot" />
                        <span className="shelter-kicker">LOKASI TERLACAK (POSKO RUJUKAN)</span>
                      </div>
                      <strong className="shelter-title">{kasus.poskoDitemukan || kasus.statusTerkini}</strong>
                      <span className="shelter-geo">{kasus.wilayahDitemukan || kasus.provinsiDitemukan}</span>

                      <div className="shelter-contacts-sub">
                        {kasus.picPoskoTujuan && (
                          <div className="pic-line">
                            <PhoneCall size={11} />
                            <span>PIC Posko: <strong>{kasus.picPoskoTujuan}</strong> ({kasus.kontakPoskoTujuan})</span>
                          </div>
                        )}
                        {kasus.catatanVerifikasi && (
                          <span className="notes-small">
                            Catatan: {kasus.catatanVerifikasi}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* BUKTI PENCOCOKAN TAGS */}
                  {(() => {
                    const buktiList = Array.isArray(kasus.buktiPencocokan)
                      ? kasus.buktiPencocokan
                      : typeof kasus.buktiPencocokan === 'string' && kasus.buktiPencocokan.trim()
                      ? kasus.buktiPencocokan.split(',').map((s) => s.trim()).filter(Boolean)
                      : []

                    return buktiList.length > 0 ? (
                      <div className="case-evidence-tags-row">
                        <span className="evidence-label">Bukti Pencocokan:</span>
                        {buktiList.map((b, idx) => (
                          <span key={idx} className="evidence-tag">
                            <Check size={11} /> {b}
                          </span>
                        ))}
                      </div>
                    ) : null
                  })()}

                  {/* CARD FOOTER */}
                  <div className="case-card-footer">
                    <span className="case-contact-officer">
                      Penghubung BNPB: <strong>{kasus.petugasPenghubung}</strong>
                    </span>

                    <button
                      type="button"
                      className={`btn-reconcile-case ${isResolved ? 'btn-resolved-state' : ''}`}
                      onClick={() => openReconcileModal(kasus)}
                      title="Buka panel pencocokan data dan verifikasi antarposko"
                    >
                      {isResolved ? (
                        <>
                          <CheckCircle2 size={14} />
                          <span>Lihat Berkas Rekonsiliasi (Selesai)</span>
                        </>
                      ) : (
                        <>
                          <Share2 size={14} />
                          <span>Fasilitasi Penghubungan Antarposko</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 2. TAB: SELURUH LAPORAN WARGA SE-INDONESIA */}
      {activeSubTab === 'laporan' && (
        <div className="family-data-table-section">
          <div className="cases-header-row">
            <h4 className="cases-section-title">
              Laporan Orang Hilang dari Warga Se-Indonesia ({filteredReports.length} Laporan Ditampilkan)
            </h4>
            <span className="cases-instruction-hint">
              Laporan dari warga terintegrasi langsung. Klik "⚡ Eskalasi ke Antarposko" jika korban dicurigai berada di provinsi lain.
            </span>
          </div>

          <div className="family-table-container">
            <table className="family-data-table">
              <thead>
                <tr>
                  <th>ID & Waktu</th>
                  <th>Orang Yang Dicari</th>
                  <th>Asal & Terakhir Terlihat</th>
                  <th>Wilayah & Pelapor</th>
                  <th>Status Pencarian</th>
                  <th>Aksi BNPB Pusat</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((r) => {
                  const name = r.fullName || r.name
                  const nickname = r.nickname || '-'
                  const hasCandidate = r.status?.includes('kandidat') || r.hasAiMatch
                  const isConfirmed = r.status?.includes('terkonfirmasi')

                  return (
                    <tr key={r.id}>
                      <td>
                        <span className="family-id-chip">#{r.id}</span>
                        <span className="family-date-small">
                          {r.timestamp ? new Date(r.timestamp).toLocaleDateString('id-ID') : 'Hari ini'}
                        </span>
                      </td>

                      <td>
                        <div className="family-person-cell">
                          <div className="family-avatar-circle">
                            {name ? name.slice(0, 2).toUpperCase() : 'WR'}
                          </div>
                          <div>
                            <strong className="family-person-title">{name}</strong>
                            <span className="family-meta-text">{r.age || 'Usia tdk disebut'} · Panggilan: {nickname}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="family-location-cell">
                          <span className="geo-strong">{r.origin || 'Indonesia'}</span>
                          <span className="geo-sub"><MapPin size={11} /> {r.lastKnownLocation || '-'}</span>
                          {r.lastClothing && <span className="clothing-hint">Pakaian: {r.lastClothing}</span>}
                        </div>
                      </td>

                      <td>
                        <span className="family-wilayah-pill">{r.wilayah || 'Kota Tangerang'}</span>
                        <span className="family-reporter-sub">Pelapor: {r.relationship || 'Keluarga'}</span>
                      </td>

                      <td>
                        <span
                          className={`family-status-badge ${
                            isConfirmed ? 'status-confirmed' : hasCandidate ? 'status-candidate' : 'status-pending'
                          }`}
                        >
                          {isConfirmed ? '✓ Kecocokan Terkonfirmasi' : hasCandidate ? '✨ Ada Kandidat AI' : r.status || 'Pencarian dibuat'}
                        </span>
                      </td>

                      <td>
                        <div className="family-actions-cell">
                          <button
                            type="button"
                            className="btn-action-escalate"
                            onClick={() => handleOpenEscalateModal(r)}
                            title="Eskalasikan laporan ini ke antrean kasus antarposko BNPB Pusat"
                          >
                            <Share2 size={13} />
                            <span>Eskalasi ke Antarposko</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. TAB: DATA PENGUNGSI SELURUH POSKO */}
      {activeSubTab === 'posko' && (
        <div className="family-data-table-section">
          <div className="cases-header-row">
            <h4 className="cases-section-title">
              Data Pengungsi Terdata di Seluruh Posko Nasional ({filteredRegistrations.length} Pengungsi)
            </h4>
            <span className="cases-instruction-hint">
              Sinkronisasi real-time registrasi pengungsi dari posko GOR Dimyati, Periuk, Balai Warga, Padang, Samarinda, dll.
            </span>
          </div>

          <div className="family-table-container">
            <table className="family-data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama Pengungsi</th>
                  <th>Posko Penampungan</th>
                  <th>Asal & Titik Evakuasi</th>
                  <th>Pendamping & Catatan Medis</th>
                  <th>Status Verifikasi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRegistrations.map((reg) => (
                  <tr key={reg.id}>
                    <td>
                      <span className="family-id-chip">#{reg.id}</span>
                    </td>

                    <td>
                      <div className="family-person-cell">
                        <div className="family-avatar-circle circle-teal">
                          {reg.name ? reg.name.slice(0, 2).toUpperCase() : 'PG'}
                        </div>
                        <div>
                          <strong className="family-person-title">{reg.name}</strong>
                          <span className="family-meta-text">{reg.ageEstimate || 'Usia tdk disebut'}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="family-shelter-cell">
                        <Building2 size={14} className="text-emerald" />
                        <div>
                          <strong className="shelter-name-text">{reg.currentShelter}</strong>
                          <span className="shelter-region-text">{reg.wilayah || 'Kota Tangerang'}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="family-location-cell">
                        <span className="geo-strong">{reg.origin || '-'}</span>
                        <span className="geo-sub">Titik jemput: {reg.pickupLocation || '-'}</span>
                      </div>
                    </td>

                    <td>
                      <div className="family-notes-cell">
                        <span>Pendamping: <strong>{reg.companions || 'Sendiri'}</strong></span>
                        {reg.notes && <span className="notes-pill">{reg.notes}</span>}
                      </div>
                    </td>

                    <td>
                      <span className={`family-verify-pill ${reg.isVerified ? 'verified' : 'unverified'}`}>
                        {reg.isVerified ? '✓ Terverifikasi Posko' : 'Belum Verifikasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. TAB: PANTAU KLAIM WARGA MASUK */}
      {activeSubTab === 'klaim' && (
        <div className="family-data-table-section">
          <div className="cases-header-row">
            <h4 className="cases-section-title">
              Permintaan Klaim & Verifikasi Keluarga Dari Warga ({claims.length} Klaim Masuk)
            </h4>
            <span className="cases-instruction-hint">
              Warga mengklaim hubungan kekerabatan dengan pengungsi posko melalui Portal Warga SalingJaga.
            </span>
          </div>

          <div className="family-table-container">
            <table className="family-data-table">
              <thead>
                <tr>
                  <th>ID Klaim</th>
                  <th>Pemohon (Warga)</th>
                  <th>Hubungan Keluarga</th>
                  <th>Pengungsi Sasaran & Posko</th>
                  <th>Status Pengesahan</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((clm) => (
                  <tr key={clm.id}>
                    <td>
                      <span className="family-id-chip">#{clm.id}</span>
                    </td>

                    <td>
                      <div className="family-person-cell">
                        <div className="family-avatar-circle circle-purple">
                          {clm.claimantName ? clm.claimantName.slice(0, 2).toUpperCase() : 'KL'}
                        </div>
                        <div>
                          <strong className="family-person-title">{clm.claimantName}</strong>
                          <span className="family-meta-text"><PhoneCall size={11} /> {clm.claimantPhone || '-'}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="family-relationship-badge">{clm.relationship || 'Keluarga'}</span>
                    </td>

                    <td>
                      <div className="family-shelter-cell">
                        <User size={14} className="text-purple" />
                        <div>
                          <strong className="shelter-name-text">{clm.refugeeName}</strong>
                          <span className="shelter-region-text">{clm.shelterName || 'Posko Pengungsian'}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className={`family-verify-pill ${clm.status === 'verified' ? 'verified' : 'pending'}`}>
                        {clm.status === 'verified' ? '✓ Hubungan Resmi Disahkan' : 'Menunggu Panggilan Verifikasi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RECONCILIATION MULTI-STEP DIALOG MODAL */}
      {activeModalCase && (
        <div className="reconciliation-modal-backdrop" onClick={() => setActiveModalCase(null)}>
          <div
            className="reconciliation-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="recon-modal-title"
          >
            {/* MODAL HEADER */}
            <div className="recon-modal-header">
              <div className="recon-header-left">
                <div className="recon-badge-icon">
                  <HeartHandshake size={22} />
                </div>
                <div>
                  <div className="recon-eyebrow">PROTOKOL REKONSILIASI KELUARGA BNPB PUSAT</div>
                  <h3 id="recon-modal-title" className="recon-modal-title">
                    Fasilitasi Penghubungan & Verifikasi Antarposko
                  </h3>
                  <span className="recon-modal-subtitle">
                    Kasus #{activeModalCase.id} · {activeModalCase.namaOrangHilang}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="recon-btn-close"
                onClick={() => setActiveModalCase(null)}
                aria-label="Tutup Dialog"
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY */}
            <div className="recon-modal-body">
              {/* CROSS-LINKING SUMMARY CARD */}
              <div className="recon-cross-link-card">
                <div className="cross-box">
                  <span className="cross-kicker">Posko Pelapor (Asal):</span>
                  <strong>{activeModalCase.poskoAsal || activeModalCase.pelapor}</strong>
                  <span className="cross-detail">{activeModalCase.wilayahAsal}</span>
                  <div className="cross-contact">
                    <PhoneCall size={12} />
                    <span>PIC: {activeModalCase.picPoskoAsal} ({activeModalCase.kontakPoskoAsal})</span>
                  </div>
                </div>

                <div className="cross-arrow">
                  <ArrowRight size={20} />
                </div>

                <div className="cross-box">
                  <span className="cross-kicker">Posko Rujukan (Ditemukan):</span>
                  <strong>{activeModalCase.poskoDitemukan || activeModalCase.statusTerkini}</strong>
                  <span className="cross-detail">{activeModalCase.wilayahDitemukan}</span>
                  <div className="cross-contact">
                    <PhoneCall size={12} />
                    <span>PIC: {activeModalCase.picPoskoTujuan} ({activeModalCase.kontakPoskoTujuan})</span>
                  </div>
                </div>
              </div>

              {/* TAHAPAN PROSES SELECTION */}
              <div className="recon-form-group">
                <label className="recon-label">
                  <FileCheck size={15} /> Status Tahapan Rekonsiliasi Saat Ini:
                </label>
                <div className="tahapan-selector-grid">
                  {TAHAPAN_OPTIONS.map((t) => (
                    <button
                      key={t.kode}
                      type="button"
                      className={`tahap-card-btn ${selectedTahap === t.label ? 'active' : ''}`}
                      onClick={() => setSelectedTahap(t.label)}
                    >
                      <div className="tahap-num-circle">{t.kode}</div>
                      <div className="tahap-content">
                        <strong className="tahap-name">{t.label}</strong>
                        <span className="tahap-desc">{t.desc}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* BUKTI PENCOCOKAN CHECKLIST */}
              <div className="recon-form-group">
                <label className="recon-label">
                  <ShieldCheck size={15} /> Bukti Fisik & Dokumen Yang Terverifikasi:
                </label>
                <div className="evidence-checkbox-grid">
                  {[
                    'Fotokopi Kartu Keluarga / Akta Kelahiran',
                    'Ciri Fisik & Pakaian Terakhir Terverifikasi',
                    'Pencocokan Foto Wajah oleh Sistem AI SalingJaga',
                    'Konfirmasi Langsung via Video Call Antarposko',
                    'Berita Acara Serah Terima Keluarga Resmi (BAST)',
                  ].map((item, idx) => {
                    const isChecked = checkedEvidence.includes(item)
                    return (
                      <label key={idx} className={`evidence-checkbox-item ${isChecked ? 'checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleEvidence(item)}
                        />
                        <span className="check-box-custom">{isChecked && <Check size={12} />}</span>
                        <span className="evidence-text">{item}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* CATATAN VERIFIKASI PUSDALOPS */}
              <div className="recon-form-group">
                <label htmlFor="catatanVerifikasi" className="recon-label">
                  Catatan Progres / Arahan Petugas Satgas:
                </label>
                <textarea
                  id="catatanVerifikasi"
                  className="recon-textarea"
                  rows={2}
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  placeholder="Tuliskan catatan koordinasi posko, jam video call, atau armada evakuasi..."
                />
              </div>

              {/* OPERATOR PIC */}
              <div className="recon-form-group">
                <label htmlFor="operatorPic" className="recon-label">
                  Petugas Penghubung BNPB Pusat:
                </label>
                <input
                  id="operatorPic"
                  type="text"
                  className="recon-input-text"
                  value={operatorInput}
                  onChange={(e) => setOperatorInput(e.target.value)}
                />
              </div>
            </div>

            {/* MODAL FOOTER */}
            <div className="recon-modal-footer">
              <button type="button" className="btn-recon-cancel" onClick={() => setActiveModalCase(null)}>
                Batal
              </button>
              <button type="button" className="btn-recon-submit" onClick={handleSaveReconciliation}>
                <CheckCircle2 size={16} />
                <span>Simpan Progres Rekonsiliasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ESCALATE MODAL DIALOG */}
      {escalateTargetReport && (
        <div className="reconciliation-modal-backdrop" onClick={() => setEscalateTargetReport(null)}>
          <div
            className="reconciliation-modal-card"
            style={{ maxWidth: '580px' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="recon-modal-header">
              <div className="recon-header-left">
                <div className="recon-badge-icon" style={{ background: '#d97706' }}>
                  <Share2 size={22} />
                </div>
                <div>
                  <div className="recon-eyebrow" style={{ color: '#d97706' }}>
                    ESKALASI KOORDINASI LINTAS WILAYAH
                  </div>
                  <h3 className="recon-modal-title">Eskalasikan Laporan ke Kasus Antarposko</h3>
                  <span className="recon-modal-subtitle">
                    Laporan #{escalateTargetReport.id} · {escalateTargetReport.fullName || escalateTargetReport.name}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="recon-btn-close"
                onClick={() => setEscalateTargetReport(null)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleConfirmEscalation} className="recon-modal-body">
              <div className="req-bnpb-notice" style={{ borderColor: '#d97706', background: 'rgba(217, 119, 6, 0.08)' }}>
                <ShieldAlert size={18} style={{ color: '#d97706' }} />
                <div className="notice-text">
                  <strong style={{ color: '#d97706' }}>Dukungan Pusat Komando BNPB:</strong>
                  <span>
                    Laporan ini akan dihubungkan secara resmi antar-satgas posko pengungsian dua wilayah administratif berbeda dan dimonitor hingga reuni selesai.
                  </span>
                </div>
              </div>

              <div className="recon-form-group">
                <label className="recon-label">Posko Pelapor (Asal):</label>
                <input
                  type="text"
                  className="recon-input-text"
                  value={escalatePoskoAsal}
                  onChange={(e) => setEscalatePoskoAsal(e.target.value)}
                  required
                />
              </div>

              <div className="recon-form-group">
                <label className="recon-label">Posko Dugaan Keberadaan / Rujukan:</label>
                <input
                  type="text"
                  className="recon-input-text"
                  value={escalatePoskoTujuan}
                  onChange={(e) => setEscalatePoskoTujuan(e.target.value)}
                  required
                />
              </div>

              <div className="recon-form-group">
                <label className="recon-label">Wilayah / Provinsi Tujuan:</label>
                <input
                  type="text"
                  className="recon-input-text"
                  value={escalateWilayahTujuan}
                  onChange={(e) => setEscalateWilayahTujuan(e.target.value)}
                  required
                />
              </div>

              <div className="recon-form-group">
                <label className="recon-label">Catatan Analisis Kasus:</label>
                <textarea
                  className="recon-textarea"
                  rows={2}
                  value={escalateCatatan}
                  onChange={(e) => setEscalateCatatan(e.target.value)}
                />
              </div>

              <div className="recon-modal-footer" style={{ margin: '1rem -1.5rem -1.5rem', padding: '1rem 1.5rem' }}>
                <button
                  type="button"
                  className="btn-recon-cancel"
                  onClick={() => setEscalateTargetReport(null)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-recon-submit"
                  style={{ background: '#d97706' }}
                >
                  <Share2 size={16} />
                  <span>Buat Kasus Eskalasi Antarposko</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
