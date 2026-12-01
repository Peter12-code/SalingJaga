import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  Home,
  Map as MapIcon,
  ClipboardList,
  Package,
  Search,
  Phone,
  AlertTriangle,
  Camera,
  Radio,
  ShieldCheck,
  CheckCircle2,
  Users,
  MapPin,
  Sparkles,
  HeartHandshake,
  ThumbsUp,
  ThumbsDown,
  Activity,
  Layers,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  AlertOctagon,
  Clock,
  Smartphone,
  CheckCircle,
  Check,
  XCircle,
  Truck,
  Plus,
  CloudRain,
  Bed,
  Globe,
  Navigation,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import DisasterMap from './DisasterMap'
import FamilySearchWarga from './FamilySearchWarga'
import BMKGLiveWidget from './BMKGLiveWidget'
import BMKGFullDashboard from './BMKGFullDashboard'
import SaksiVerifikasiModal from './SaksiVerifikasiModal'
import './CitizenView.css'
import { API_BASE } from '../config/api'

export const REGION_OPTIONS = [
  { id: 'semua', label: '🌐 Semua Wilayah (Lintas Pulau / Nasional)', shortLabel: '🌐 Semua Nasional' },
  { id: 'banten', label: '📍 Kota Tangerang & Banten', shortLabel: '📍 Tangerang & Banten' },
  { id: 'sumbar', label: '📍 Kab. Agam & Sumbar (Marapi)', shortLabel: '📍 Sumbar (Marapi)' },
  { id: 'ntt', label: '📍 Kab. Flores Timur (NTT)', shortLabel: '📍 Flores Timur (NTT)' },
  { id: 'kaltim', label: '📍 Kota Samarinda (Kaltim)', shortLabel: '📍 Samarinda (Kaltim)' },
  { id: 'jabar', label: '📍 Kab. Cianjur & Majalengka (Jabar)', shortLabel: '📍 Cianjur (Jabar)' },
  { id: 'sulteng', label: '📍 Kota Palu & Sigi (Sulteng)', shortLabel: '📍 Palu (Sulteng)' },
]

export const matchRegion = (itemWilayah, itemLokasi, regionKey) => {
  if (!regionKey || regionKey === 'semua') return true
  const text = `${itemWilayah || ''} ${itemLokasi || ''}`.toLowerCase()
  if (regionKey === 'banten') {
    return /tangerang|banten|ciledug|periuk|karawaci|cipondoh/i.test(text)
  }
  if (regionKey === 'sumbar') {
    return /agam|padang|sumbar|sumatera barat|marapi|bukittinggi|anai/i.test(text)
  }
  if (regionKey === 'ntt') {
    return /flores|ntt|lewotobi|konga|lewolaga|nusa tenggara|wulanggitang|eputobi/i.test(text)
  }
  if (regionKey === 'kaltim') {
    return /samarinda|kaltim|kalimantan timur|palaran|kunjang/i.test(text)
  }
  if (regionKey === 'jabar') {
    return /cianjur|majalengka|jawa barat|jabar|cigasong|cugenang/i.test(text)
  }
  if (regionKey === 'sulteng') {
    return /palu|sigi|donggala|sulawesi tengah|sulteng/i.test(text)
  }
  return true
}

export default function CitizenView() {
  const {
    setShowForm,
    isEmergencyCameraOpen,
    setIsEmergencyCameraOpen,
    poskoList,
    laporan,
    zonaRawanList,
    logistikList,
    setDonationModalOpen,
    setDonationTargetItem,
    citizenTab: activeTab,
    setCitizenTab: setActiveTab,
    setSelectedId,
    showNotif,
    validasiKomunitas,
  } = useApp()

  const [selectedCategory, setSelectedCategory] = useState('semua')

  // Sub-tabs Riwayat Warga (Bebas Login / Device-based)
  const [reportSubTab, setReportSubTab] = useState('publik') // 'publik' | 'riwayat'
  const [logisticsSubTab, setLogisticsSubTab] = useState('katalog') // 'katalog' | 'riwayat'
  const [logisticsRadiusFilter, setLogisticsRadiusFilter] = useState('all') // 'all' | 'dekat' | 'regional' | 'jauh'

  const [myDisasterReports, setMyDisasterReports] = useState(() => {
    try {
      const saved = localStorage.getItem('salingjaga_my_disaster_reports')
      if (saved) return JSON.parse(saved)
    } catch { }
    return [
      {
        id: 'LPR-001',
        jenis: 'Banjir Luapan Kali',
        lokasi: 'Perumahan Ciledug Indah 1 RW 06, Tangerang',
        jumlahWarga: 45,
        waktuLapor: new Date(Date.now() - 3600000 * 2.5).toISOString(),
        kondisi: 'Genangan setinggi 80cm masuk ke pemukiman warga. Butuh perahu karet dan bantuan evakuasi lansia.',
        kebutuhan: 'Perahu Karet, Makanan Siap Saji, Selimut',
        status: 'Sedang Ditangani',
        pelapor: 'Warga Pelapor (Perangkat Ini)',
        analisisAI: { prioritas: 'tinggi', skor: 88, ringkasan: 'Genangan naik cepat, perahu evakuasi prioritas' }
      }
    ]
  })

  const [trackingDonationTarget, setTrackingDonationTarget] = useState(null)
  const [selectedProofPhoto, setSelectedProofPhoto] = useState(null)

  // Validasi Komunitas / Saksi Mata Lapangan (Ide 8)
  const [witnessModalOpen, setWitnessModalOpen] = useState(false)
  const [witnessTargetReport, setWitnessTargetReport] = useState(null)
  const [witnessMode, setWitnessMode] = useState('saksi') // 'saksi' | 'hoaks'

  const handleOpenWitness = (item, mode = 'saksi') => {
    setWitnessTargetReport(item)
    setWitnessMode(mode)
    setWitnessModalOpen(true)
  }

  const getDonationStepIndex = (tahap, status = '') => {
    const s = String(status).toLowerCase()
    if (tahap === 'tersalurkan' || s.includes('terverifikasi') || s.includes('disahkan') || s.includes('tersalurkan') || s.includes('diterima')) {
      return 4
    }
    if (tahap === 'tiba_di_posko' || s.includes('tiba')) {
      return 3
    }
    if (tahap === 'dalam_perjalanan' || s.includes('pengiriman') || s.includes('ekspedisi')) {
      return 2
    }
    return 1
  }

  const buildTimeline = (don) => {
    if (don.timeline && Array.isArray(don.timeline) && don.timeline.length > 0) {
      return don.timeline
    }
    const stepIdx = getDonationStepIndex(don.statusTahap, don.status)
    const list = [
      {
        tahap: 'diajukan',
        judul: 'Pengajuan Tercatat di Manifes Posko',
        waktu: don.waktu || new Date().toISOString(),
        catatan: `Bantuan sebanyak ${don.jumlah} ${don.satuan} (${don.itemNama}) berhasil dicatat di sistem untuk disalurkan ke ${don.penerimaNama || don.lokasiTujuan}.`,
      },
    ]
    if (stepIdx >= 2) {
      list.push({
        tahap: 'dalam_perjalanan',
        judul: 'Dalam Pengiriman Menuju Posko',
        waktu: don.waktu || new Date().toISOString(),
        catatan: `Barang bantuan diberangkatkan via ${don.ekspedisi || 'Armada Logistik Posko'}${don.noResi ? ` (No. Resi: ${don.noResi})` : ''}.`,
      })
    }
    if (stepIdx >= 3) {
      list.push({
        tahap: 'tiba_di_posko',
        judul: 'Tiba di Posko Penerima',
        waktu: don.diverifikasiPada || don.waktu || new Date().toISOString(),
        catatan: `Paket fisik telah sampai di ${don.penerimaNama || don.lokasiTujuan}. Pemeriksaan fisik & serah terima sedang disiapkan.`,
      })
    }
    if (stepIdx >= 4) {
      list.push({
        tahap: 'tersalurkan',
        judul: 'Disahkan BPBD & Tersalurkan ke Pengungsi',
        waktu: don.diverifikasiPada || don.waktu || new Date().toISOString(),
        catatan: don.catatanSerahTerima || `Pemeriksaan fisik barang lengkap dan disahkan oleh ${don.petugasVerifikasi || don.koordinatorPosko || 'Satgas BPBD'}. Foto bukti serah terima resmi terlampir.`,
        fotoBukti: don.fotoBukti,
      })
    }
    return list
  }

  const [myDonations, setMyDonations] = useState(() => {
    try {
      const saved = localStorage.getItem('salingjaga_my_donations')
      if (saved) return JSON.parse(saved)
    } catch { }
    return [
      {
        id: 'DON-2026-081',
        itemNama: 'Paket Sembako & Makanan Bayi',
        kategori: 'Makanan & Nutrisi',
        jumlah: 20,
        satuan: 'Paket',
        lokasiTujuan: 'Posko Pengungsian Balai Desa Sukamaju',
        penerimaNama: 'Posko Pengungsian Balai Desa Sukamaju',
        namaDonatur: 'Warga Peduli (Perangkat Ini)',
        waktu: new Date(Date.now() - 3600000 * 4).toISOString(),
        status: '✅ Disahkan BPBD & Tersalurkan',
        statusTahap: 'tersalurkan',
        koordinatorPosko: 'Bpk. Hendra Kusuma (Satgas BPBD)',
        picNama: 'Bpk. Hendra Kusuma',
        picKontak: '0812-9988-7711',
        jarakKm: 4.2,
        ekspedisi: 'Armada Satgas Posko Mandiri',
        noResi: 'SJ-DLV-882190',
        petugasVerifikasi: 'Satgas Pusdalops BPBD Kota Tangerang',
        diverifikasiPada: new Date(Date.now() - 3600000 * 2).toISOString(),
        fotoBukti: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=700&q=80',
        catatanSerahTerima: 'Bantuan 20 paket sembako & susu balita telah diverifikasi fisik oleh satgas BPBD posko, stok dicatat di manifes, dan langsung diserahterimakan kepada koordinator dapur umum pengungsi.',
        timeline: [
          {
            tahap: 'diajukan',
            judul: 'Pengajuan Tercatat di Manifes Posko',
            waktu: new Date(Date.now() - 3600000 * 4).toISOString(),
            catatan: 'Donasi didaftarkan melalui platform SalingJaga untuk Posko Balai Desa Sukamaju.',
          },
          {
            tahap: 'dalam_perjalanan',
            judul: 'Dalam Pengiriman Menuju Posko',
            waktu: new Date(Date.now() - 3600000 * 3.2).toISOString(),
            catatan: 'Armada pengiriman bergerak dari drop-point menuju Posko Sukamaju (Resi SJ-DLV-882190).',
          },
          {
            tahap: 'tiba_di_posko',
            judul: 'Tiba di Posko Penerima',
            waktu: new Date(Date.now() - 3600000 * 2.4).toISOString(),
            catatan: 'Barang fisik tiba di posko logistik, menunggu pemeriksaan petugas BPBD.',
          },
          {
            tahap: 'tersalurkan',
            judul: 'Disahkan BPBD & Tersalurkan ke Pengungsi',
            waktu: new Date(Date.now() - 3600000 * 2).toISOString(),
            catatan: 'Pemeriksaan fisik barang lengkap dan disahkan oleh Satgas Pusdalops BPBD. Foto serah terima terlampir resmi.',
            fotoBukti: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=700&q=80',
          },
        ],
      },
      {
        id: 'DON-2026-042',
        itemNama: 'Selimut Hangat & Terpal Tenda',
        kategori: 'Perlengkapan',
        jumlah: 15,
        satuan: 'Pcs',
        lokasiTujuan: 'Posko Siaga Bencana GOR Dimyati',
        penerimaNama: 'Posko Siaga Bencana GOR Dimyati',
        namaDonatur: 'Warga Peduli (Perangkat Ini)',
        waktu: new Date(Date.now() - 3600000 * 1.5).toISOString(),
        status: '🚚 Dalam Pengiriman / Ekspedisi',
        statusTahap: 'dalam_perjalanan',
        koordinatorPosko: 'Ibu Ratna Susanti (Relawan BPBD)',
        picNama: 'Ibu Ratna Susanti',
        picKontak: '0857-1122-3344',
        jarakKm: 6.8,
        ekspedisi: 'JNE Express Cargo Darurat',
        noResi: 'JNE-BBD-994102',
        timeline: [
          {
            tahap: 'diajukan',
            judul: 'Pengajuan Tercatat di Manifes Posko',
            waktu: new Date(Date.now() - 3600000 * 1.5).toISOString(),
            catatan: 'Donasi didaftarkan melalui platform SalingJaga.',
          },
          {
            tahap: 'dalam_perjalanan',
            judul: 'Dalam Pengiriman Menuju Posko',
            waktu: new Date(Date.now() - 3600000 * 0.8).toISOString(),
            catatan: 'Resi JNE-BBD-994102 aktif: Paket dalam transit armada logistik darurat menuju GOR Dimyati.',
          },
        ],
      },
    ]
  })

  // Sinkronisasi lokal jika ada laporan atau donasi baru dari modal/form
  useEffect(() => {
    const handleStorageUpdate = () => {
      try {
        const savedReports = localStorage.getItem('salingjaga_my_disaster_reports')
        if (savedReports) setMyDisasterReports(JSON.parse(savedReports))
        const savedDonations = localStorage.getItem('salingjaga_my_donations')
        if (savedDonations) setMyDonations(JSON.parse(savedDonations))
      } catch { }
    }
    window.addEventListener('storage', handleStorageUpdate)
    window.addEventListener('salingjaga_data_updated', handleStorageUpdate)
    return () => {
      window.removeEventListener('storage', handleStorageUpdate)
      window.removeEventListener('salingjaga_data_updated', handleStorageUpdate)
    }
  }, [])

  // Filter Wilayah / Kota / Provinsi (Lintas Pulau & Terdekat)
  const [activeRegionFilter, setActiveRegionFilter] = useState('semua')
  const [shelterCategoryFilter, setShelterCategoryFilter] = useState('all') // 'all' | 'posko' | 'faskes'
  const [shelterSearchQuery, setShelterSearchQuery] = useState('')

  // Mode Pantauan: 'sekitar' (radius terdekat GPS) | 'nasional' (seluruh 38 provinsi)
  const [viewScope, setViewScope] = useState('sekitar')
  const [userCoords, setUserCoords] = useState(() => {
    try {
      const saved = localStorage.getItem('salingjaga_user_coords')
      if (saved) return JSON.parse(saved)
    } catch { }
    return { lat: -6.2088, lng: 106.6385, name: 'Kota Tangerang & Banten' }
  })
  const [gpsStatus, setGpsStatus] = useState('prompting') // 'prompting' | 'granted' | 'denied'

  // Otomatis deteksi koordinat GPS pengguna untuk menghitung jarak presisi
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5))
          const lng = Number(pos.coords.longitude.toFixed(5))
          const coords = { lat, lng, name: 'Posisi GPS Anda' }
          setUserCoords(coords)
          setGpsStatus('granted')
          try {
            localStorage.setItem('salingjaga_user_coords', JSON.stringify(coords))
          } catch { }
        },
        (err) => {
          console.log('GPS info or denied:', err.message)
          setGpsStatus('denied')
        },
        { enableHighAccuracy: false, timeout: 6000 }
      )
    }
  }, [])

  const urgentReports = laporan.filter((item) => ['kritis', 'tinggi'].includes(item.analisisAI?.prioritas))

  // Perhitungan dinamis pemenuhan pasokan logistik posko
  const totalTargetLogistik = (logistikList || []).reduce((acc, i) => acc + (Number(i.target) || 0), 0)
  const totalTerkumpulLogistik = (logistikList || []).reduce((acc, i) => acc + (Number(i.terkumpul) || 0), 0)
  const logistikPercent = totalTargetLogistik > 0 ? Math.min(100, Math.round((totalTerkumpulLogistik / totalTargetLogistik) * 100)) : 0
  const kritisLogistikCount = (logistikList || []).filter((i) => i.urgensi === 'kritis').length
  const poskoDistributionCount = new Set((logistikList || []).map((i) => i.lokasiTujuan || i.wilayah)).size || (poskoList || []).length

  // Scroll Adaptif Menu Navigasi untuk Layar/Window Kecil
  const navTabsRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const checkNavScroll = useCallback(() => {
    const el = navTabsRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const isScrollable = scrollWidth > clientWidth + 3
    setCanScrollLeft(isScrollable && scrollLeft > 8)
    setCanScrollRight(isScrollable && scrollLeft + clientWidth < scrollWidth - 8)
  }, [])

  useEffect(() => {
    checkNavScroll()
    const handleResize = () => checkNavScroll()
    window.addEventListener('resize', handleResize)

    let observer
    if (window.ResizeObserver && navTabsRef.current) {
      observer = new ResizeObserver(() => checkNavScroll())
      observer.observe(navTabsRef.current)
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      if (observer) observer.disconnect()
    }
  }, [checkNavScroll])

  useEffect(() => {
    const el = navTabsRef.current
    if (!el) return
    const activeEl = el.querySelector('.citizen-nav-tab.active')
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    }
    checkNavScroll()
  }, [activeTab, checkNavScroll])

  const handleNavScroll = (direction) => {
    const el = navTabsRef.current
    if (!el) return
    const scrollDistance = 200
    el.scrollBy({
      left: direction === 'left' ? -scrollDistance : scrollDistance,
      behavior: 'smooth'
    })
    setTimeout(checkNavScroll, 280)
  }

  const handleViewOnMap = (id) => {
    if (setSelectedId) setSelectedId(id)
    setActiveTab('peta')
    if (showNotif) showNotif('Membuka titik bencana pada Peta GIS...', 'info')
  }

  const handleDonate = (report) => {
    // Cari SEMUA item logistik yang relevan dengan lokasi atau kebutuhan bencana
    const matched = logistikList.filter(item =>
      (item.lokasiTujuan && report.lokasi && report.lokasi.toLowerCase().includes(item.lokasiTujuan.toLowerCase().split(' ')[0])) ||
      (item.wilayah && report.lokasi && report.lokasi.toLowerCase().includes(item.wilayah.toLowerCase()))
    )
    const availableItems = matched.length > 0 ? matched : logistikList
    const targetItem = availableItems[0]

    setDonationTargetItem({
      ...targetItem,
      _reportContext: report,
      _relatedItems: availableItems
    })
    setDonationModalOpen(true)
  }

  // Perkaya data laporan dengan perhitungan jarak (km) dari posisi pengguna
  const enrichedLaporan = useMemo(() => {
    const uLat = userCoords?.lat || -6.2088
    const uLng = userCoords?.lng || 106.6385
    return (laporan || []).map((item) => {
      const dist = (item.lat && item.lng)
        ? Math.round(Math.hypot((uLat - item.lat) * 111, (uLng - item.lng) * 111))
        : null
      return {
        ...item,
        distanceKm: dist,
      }
    })
  }, [laporan, userCoords])

  // Kriteria laporan yang sah untuk dipublikasikan ke radar publik warga:
  // Hanya jika diterbitkan resmi oleh BPBD/BNPB, atau telah diverifikasi/diproses/disahkan
  const isVerifiedForPublic = (item) => {
    if (!item) return false
    if (item.isOfficial === true || item.isVerified === true) return true
    const st = (item.status || '').toLowerCase()
    return ['diproses', 'sedang ditangani', 'selesai', 'disahkan', 'terverifikasi'].includes(st)
  }

  // Sinkronkan riwayat laporan perangkat warga dengan status live dari posko BPBD
  const syncedMyDisasterReports = useMemo(() => {
    return (myDisasterReports || []).map((myRep) => {
      const live = (laporan || []).find((l) => l.id === myRep.id)
      if (live) {
        return {
          ...myRep,
          status: live.status,
          statusVerifikasi: live.statusVerifikasi || myRep.statusVerifikasi,
          isVerified: live.isVerified || myRep.isVerified,
          analisisAI: live.analisisAI || myRep.analisisAI,
        }
      }
      return myRep
    })
  }, [myDisasterReports, laporan])

  // Laporan pengguna yang masih dalam antrean verifikasi BPBD (belum tayang ke radar publik)
  const pendingUserReports = useMemo(() => {
    return (syncedMyDisasterReports || []).filter((item) => !isVerifiedForPublic(item))
  }, [syncedMyDisasterReports])

  // Laporan yang berada di radius sekitar (<= 80 km atau wilayah terdekat) yang sudah TERVERIFIKASI
  const sekitarLaporan = useMemo(() => {
    return enrichedLaporan.filter((l) => {
      if (!isVerifiedForPublic(l)) return false
      if (l.distanceKm !== null && l.distanceKm <= 80) return true
      return matchRegion(l.wilayah, l.lokasi, 'banten')
    }).sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0))
  }, [enrichedLaporan])

  const sekitarReportsCount = sekitarLaporan.length

  // Total laporan terverifikasi se-Indonesia
  const verifiedNationalCount = useMemo(() => {
    return enrichedLaporan.filter(isVerifiedForPublic).length
  }, [enrichedLaporan])

  // Filter laporan terpadu: Cakupan (Sekitar vs Nasional), Kategori Musibah, dan Wilayah (Hanya Terverifikasi)
  const filteredLaporan = useMemo(() => {
    let list = enrichedLaporan.filter(isVerifiedForPublic)

    if (viewScope === 'sekitar') {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((item) => matchRegion(item.wilayah, item.lokasi, activeRegionFilter))
      } else {
        list = list.filter((item) => {
          if (item.distanceKm !== null && item.distanceKm <= 80) return true
          return matchRegion(item.wilayah, item.lokasi, 'banten')
        })
      }
      list = [...list].sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0))
    } else {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((item) => matchRegion(item.wilayah, item.lokasi, activeRegionFilter))
      }
    }

    if (selectedCategory === 'banjir') list = list.filter(item => /banjir/i.test(item.jenis || item.kategori || ''))
    else if (selectedCategory === 'gempa') list = list.filter(item => /gempa/i.test(item.jenis || item.kategori || ''))
    else if (selectedCategory === 'kebakaran') list = list.filter(item => /kebakaran/i.test(item.jenis || item.kategori || ''))
    else if (selectedCategory === 'prioritas') list = list.filter(item => ['kritis', 'tinggi'].includes(item.analisisAI?.prioritas))

    return list
  }, [enrichedLaporan, viewScope, activeRegionFilter, selectedCategory])

  const filteredPoskoList = useMemo(() => {
    let list = poskoList || []
    if (viewScope === 'sekitar') {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((p) => matchRegion(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, activeRegionFilter))
      } else {
        const uLat = userCoords?.lat || -6.2088
        const uLng = userCoords?.lng || 106.6385
        list = list.filter((p) => {
          const dist = (p.lat && p.lng)
            ? Math.round(Math.hypot((uLat - p.lat) * 111, (uLng - p.lng) * 111))
            : null
          if (dist !== null && dist <= 80) return true
          return matchRegion(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, 'banten')
        })
      }
    } else {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((p) => matchRegion(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, activeRegionFilter))
      }
    }
    return list
  }, [poskoList, viewScope, activeRegionFilter, userCoords])

  const filteredZonaRawan = useMemo(() => {
    let list = zonaRawanList || []
    if (viewScope === 'sekitar') {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((z) => matchRegion(z.wilayah, `${z.nama || ''} ${z.subWilayah || ''}`, activeRegionFilter))
      } else {
        const uLat = userCoords?.lat || -6.2088
        const uLng = userCoords?.lng || 106.6385
        list = list.filter((z) => {
          const dist = (z.lat && z.lng)
            ? Math.round(Math.hypot((uLat - z.lat) * 111, (uLng - z.lng) * 111))
            : null
          if (dist !== null && dist <= 80) return true
          return matchRegion(z.wilayah, `${z.nama || ''} ${z.subWilayah || ''}`, 'banten')
        })
      }
    } else {
      if (activeRegionFilter !== 'semua') {
        list = list.filter((z) => matchRegion(z.wilayah, `${z.nama || ''} ${z.subWilayah || ''}`, activeRegionFilter))
      }
    }
    return list
  }, [zonaRawanList, viewScope, activeRegionFilter, userCoords])

  const totalRanjangTersedia = useMemo(() => {
    return filteredPoskoList.reduce(
      (acc, p) => acc + Math.max(0, (p.kapasitas || 0) - (p.terisi || 0)),
      0
    )
  }, [filteredPoskoList])

  const poskoOnlyCount = useMemo(() => {
    return filteredPoskoList.filter((p) => p.kategori === 'posko').length
  }, [filteredPoskoList])

  const faskesOnlyCount = useMemo(() => {
    return filteredPoskoList.filter((p) => p.kategori === 'faskes').length
  }, [filteredPoskoList])

  const displayedPoskoList = useMemo(() => {
    let list = filteredPoskoList
    if (shelterCategoryFilter !== 'all') {
      list = list.filter((p) => p.kategori === shelterCategoryFilter)
    }
    if (shelterSearchQuery.trim()) {
      const q = shelterSearchQuery.toLowerCase()
      list = list.filter((p) => {
        const facs = Array.isArray(p.fasilitas) ? p.fasilitas.join(' ') : String(p.fasilitas || '')
        return (
          (p.nama || '').toLowerCase().includes(q) ||
          (p.alamat || '').toLowerCase().includes(q) ||
          facs.toLowerCase().includes(q) ||
          (p.kebutuhanTerdesak || '').toLowerCase().includes(q)
        )
      })
    }
    return list
  }, [filteredPoskoList, shelterCategoryFilter, shelterSearchQuery])

  // Data Logistik Diperkaya dengan Radius Jarak & Status Keluar Daerah
  const enrichedLogistikList = useMemo(() => {
    const uLat = userCoords?.lat || -6.2088
    const uLng = userCoords?.lng || 106.6385
    return (logistikList || []).map((item) => {
      let iLat = item.lat
      let iLng = item.lng

      // Fallback koordinat cerdas jika lat/lng belum tersimpan di state/localStorage
      if (!iLat || !iLng) {
        const text = `${item.id || ''} ${item.lokasiTujuan || ''} ${item.wilayah || ''} ${item.nama || ''}`.toLowerCase()
        if (text.includes('ciledug')) { iLat = -6.2310; iLng = 106.7020 }
        else if (text.includes('dimyati') || text.includes('gor')) { iLat = -6.1770; iLng = 106.6320 }
        else if (text.includes('sukasari') || text.includes('pasar lama')) { iLat = -6.1790; iLng = 106.6300 }
        else if (text.includes('periuk')) { iLat = -6.1660; iLng = 106.5940 }
        else if (text.includes('bogor') || text.includes('sukajaya')) { iLat = -6.5971; iLng = 106.8060 }
        else if (text.includes('lebak') || text.includes('rangkasbitung') || text.includes('ciujung')) { iLat = -6.6400; iLng = 106.2500 }
        else if (text.includes('cianjur') || text.includes('cugenang')) { iLat = -6.8200; iLng = 107.1400 }
        else if (text.includes('sukabumi') || text.includes('pelabuhan ratu')) { iLat = -6.9200; iLng = 106.9200 }
        else if (text.includes('agam') || text.includes('bukittinggi') || text.includes('marapi')) { iLat = -0.2620; iLng = 100.2750 }
        else if (text.includes('flores') || text.includes('lewotobi') || text.includes('ntt')) { iLat = -8.5380; iLng = 122.7820 }
        else if (text.includes('lumajang') || text.includes('semeru')) { iLat = -8.1400; iLng = 113.0900 }
        else if (text.includes('palu') || text.includes('sulteng')) { iLat = -0.9003; iLng = 119.8779 }
        else if (/tangerang/i.test(item.wilayah || '')) { iLat = -6.2088; iLng = 106.6385 }
        else { iLat = -0.7893; iLng = 113.9213 }
      }

      let dist = (iLat && iLng)
        ? Math.max(1, Math.round(Math.hypot((uLat - iLat) * 111, (uLng - iLng) * 111)))
        : 5

      const isKeluarDaerah = dist > 150 || (item.wilayah && !/tangerang|banten|bogor|jabar/i.test(item.wilayah))
      return {
        ...item,
        lat: iLat,
        lng: iLng,
        jarakKm: dist,
        isKeluarDaerah,
      }
    })
  }, [logistikList, userCoords])

  const displayedLogistics = useMemo(() => {
    let list = enrichedLogistikList
    if (logisticsRadiusFilter === 'dekat') {
      list = list.filter((i) => i.jarakKm !== null && i.jarakKm <= 25)
    } else if (logisticsRadiusFilter === 'regional') {
      list = list.filter((i) => i.jarakKm !== null && i.jarakKm > 25 && i.jarakKm <= 150)
    } else if (logisticsRadiusFilter === 'jauh') {
      list = list.filter((i) => i.isKeluarDaerah || (i.jarakKm !== null && i.jarakKm > 150))
    }
    return list
  }, [enrichedLogistikList, logisticsRadiusFilter])

  const formatFacilityChip = (fac) => {
    const text = String(fac).trim()
    const lower = text.toLowerCase()
    let icon = '✅'
    if (lower.includes('dapur') || lower.includes('pangan') || lower.includes('makan')) icon = '🍲'
    else if (lower.includes('medis') || lower.includes('obat') || lower.includes('pmi')) icon = '🩺'
    else if (lower.includes('igd') || lower.includes('rawat') || lower.includes('darurat') || lower.includes('rsud')) icon = '🏥'
    else if (lower.includes('toilet') || lower.includes('sanitasi') || lower.includes('mck')) icon = '🚻'
    else if (lower.includes('genset') || lower.includes('listrik') || lower.includes('kva')) icon = '⚡'
    else if (lower.includes('laktasi') || lower.includes('bayi') || lower.includes('anak')) icon = '🍼'
    else if (lower.includes('ambulans') || lower.includes('kendaraan') || lower.includes('evakuasi')) icon = '🚑'
    else if (lower.includes('tenda') || lower.includes('matras') || lower.includes('tidur') || lower.includes('selimut')) icon = '⛺'
    else if (lower.includes('air') || lower.includes('minum') || lower.includes('tandon')) icon = '💧'
    return { icon, label: text }
  }

  const hotlines = [
    {
      name: 'Panggilan Darurat BNPB 117',
      number: '117',
      desc: 'Pusat Panggilan Darurat Bencana Bebas Pulsa Nasional (Semua Operator)',
      icon: '🚨',
      tag: 'BEBAS PULSA BNPB',
      gradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
      btnBg: '#dc2626',
    },
    {
      name: 'Basarnas (SAR & Evakuasi)',
      number: '115',
      desc: 'Evakuasi perahu banjir, longsor lereng, reruntuhan gedung',
      icon: '🚤',
      tag: 'EVAKUASI SAR',
      gradient: 'linear-gradient(135deg, #f97316 0%, #c2410c 100%)',
      btnBg: '#ea580c',
    },
    {
      name: 'Ambulans & Gawat Darurat',
      number: '119',
      desc: 'Tenaga medis darurat, ambulans siaga, rujukan RSUD',
      icon: '🏥',
      tag: 'MEDIS 24 JAM',
      gradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
      btnBg: '#059669',
    },
    {
      name: 'Pemadam Kebakaran',
      number: '113',
      desc: 'Kebakaran pemukiman, pasar, serta penyelamatan hewan',
      icon: '🔥',
      tag: 'DAMKAR SIAGA',
      gradient: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
      btnBg: '#0284c7',
    },
  ]

  return (
    <div className="citizen-portal-vibrant">

      <nav className="citizen-nav-bar" aria-label="Menu Layanan Warga">
        <div className="citizen-nav-scroll-wrapper">
          {canScrollLeft && (
            <button
              type="button"
              className="nav-scroll-btn nav-scroll-left"
              onClick={() => handleNavScroll('left')}
              aria-label="Scroll menu ke kiri"
              title="Geser menu ke kiri"
            >
              <ChevronLeft size={16} />
            </button>
          )}

          <div
            className={`citizen-nav-tabs-group ${canScrollLeft ? 'has-left-fade' : ''} ${canScrollRight ? 'has-right-fade' : ''}`}
            ref={navTabsRef}
            onScroll={checkNavScroll}
          >
            <button
              className={`citizen-nav-tab tab-home ${activeTab === 'beranda' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('beranda')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <Home size={17} />
              <span className="nav-tab-label">Beranda</span>
            </button>
            <button
              className={`citizen-nav-tab tab-cuaca ${activeTab === 'cuaca' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('cuaca')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <Radio size={17} />
              <span className="nav-tab-label">Radar BMKG</span>
              <span className="tab-counter-badge live-pulse-badge">LIVE</span>
            </button>
            <button
              className={`citizen-nav-tab tab-map ${activeTab === 'peta' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('peta')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              <MapIcon size={17} />
              <span className="nav-tab-label">Peta & Posko</span>
              <span className="tab-counter-badge">{poskoList.length}</span>
            </button>
            <button
              className={`citizen-nav-tab tab-reports ${activeTab === 'laporan' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('laporan')
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              title="Pantau Laporan Bencana (Sekitar & Nasional)"
            >
              <ClipboardList size={17} />
              <span className="nav-tab-label">
                Laporan <span className="tab-counter-badge">{verifiedNationalCount}</span>
              </span>
            </button>
            <button
              className={`citizen-nav-tab tab-logistics ${activeTab === 'bantuan' ? 'active' : ''}`}
              onClick={() => setActiveTab('bantuan')}
            >
              <HeartHandshake size={17} />
              <span className="nav-tab-label">Donasi</span>
            </button>
            <button
              className={`citizen-nav-tab tab-family ${activeTab === 'keluarga' ? 'active' : ''}`}
              onClick={() => setActiveTab('keluarga')}
            >
              <Search size={17} />
              <span className="nav-tab-label">Temukan Keluarga</span>
            </button>
            <button
              className={`citizen-nav-tab tab-hotline ${activeTab === 'darurat' ? 'active' : ''}`}
              onClick={() => setActiveTab('darurat')}
            >
              <Phone size={17} />
              <span className="nav-tab-label">Kontak Darurat</span>
            </button>
          </div>

          {canScrollRight && (
            <button
              type="button"
              className="nav-scroll-btn nav-scroll-right"
              onClick={() => handleNavScroll('right')}
              aria-label="Scroll menu ke kanan"
              title="Geser menu ke kanan"
            >
              <ChevronRight size={16} />
            </button>
          )}
        </div>

        {/* UTILITY CEPAT DI SISI KANAN NAVBAR: PANGGILAN DARURAT BNPB 117 */}
        <div className="citizen-nav-utility-group">
          <a
            href="tel:117"
            className="nav-emergency-call-btn"
            title="Panggil Darurat Bebas Pulsa 117 (BNPB - Semua Operator)"
            aria-label="Panggil Darurat Bebas Pulsa 117"
          >
            <span className="nav-hotline-dot-pulse" />
            <Phone size={13} className="emergency-icon-phone" />
            <span className="nav-hotline-label">Darurat:</span>
            <strong>117</strong>
          </a>
        </div>
      </nav>

      {/* STRIP DARURAT TETAP: 117 & KONTAK DARURAT SELALU TERLIHAT TERPISAH DARI MENU HORIZONTAL */}
      <div className="citizen-fixed-emergency-strip" aria-label="Akses Cepat Kedaruratan">
        <a
          href="tel:117"
          className="btn-strip-call-117"
          title="Telepon Langsung Darurat BNPB 117 Bebas Pulsa"
        >
          <span className="call-live-beacon" />
          <Phone size={14} />
          <span className="strip-text-desktop">Panggil Darurat BNPB: <strong>117</strong></span>
          <span className="strip-text-mobile">Darurat <strong>117</strong></span>
          <span className="strip-badge-free">BEBAS PULSA</span>
        </a>

        <button
          type="button"
          className="btn-strip-contacts"
          onClick={() => setActiveTab('darurat')}
          title="Buka Direktori Kontak Darurat Lengkap (Ambulans, Basarnas, Damkar)"
        >
          <Phone size={13} />
          <span className="strip-text-desktop">Kontak Darurat</span>
          <span className="strip-text-mobile">Kontak</span>
        </button>
      </div>

      {activeTab === 'beranda' && (
        <div className="citizen-tab-pane">

          <section className="vibrant-hero-card">
            <div className="vibrant-hero-left">
              <div className="hero-tagline-badge">
                <span className="hero-badge-dot" />
                <span>Portal Siaga Bencana Warga Terpadu</span>
              </div>
              <h1 className="vibrant-hero-title">
                Saling Menjaga, <br />
                <span className="hero-highlight-gradient">Cepat Menolong Sesama</span>
              </h1>
              <p className="vibrant-hero-desc">
                Pantau informasi bencana, cari posko terdekat, dan temukan keluarga yang terpisah secara terpusat.
              </p>

              {/* TOMBOL UTAMA JUMBO: LAPOR KEJADIAN BENCANA */}
              <div className="hero-lapor-featured-box">
                <button
                  type="button"
                  className="hero-btn-lapor-jumbo"
                  onClick={() => setShowForm(true)}
                  title="Laporkan kejadian bencana / musibah darurat sekarang juga"
                >
                  <div className="lapor-jumbo-icon-box">
                    <AlertTriangle size={26} />
                  </div>
                  <div className="lapor-jumbo-text-group">
                    <span className="lapor-jumbo-title">🚨 LAPOR KEJADIAN BENCANA SEKARANG</span>
                    <span className="lapor-jumbo-sub">Banjir, Gempa, Kebakaran, Longsor · Respon Cepat BPBD</span>
                  </div>
                  <span className="lapor-jumbo-action-pill">
                    BUKA FORMULIR →
                  </span>
                </button>
              </div>

              <div className="hero-action-row">
                <button
                  type="button"
                  className="hero-primary-action hero-btn-emergency"
                  onClick={() => setIsEmergencyCameraOpen(true)}
                  title="Buka Kamera Darurat Taktis Seketika (Panic-Proof)"
                >
                  <Camera size={18} />
                  <span>Kamera Darurat Taktis</span>
                </button>
                <button
                  type="button"
                  className="hero-secondary-action hero-btn-family"
                  onClick={() => setActiveTab('keluarga')}
                  title="Cari anggota keluarga hilang di posko darurat"
                >
                  <Users size={16} />
                  <span className="hero-btn-text-desktop">Cari Anggota Keluarga</span>
                  <span className="hero-btn-text-mobile">Cari Keluarga</span>
                </button>
                <button
                  type="button"
                  className="hero-secondary-action hero-btn-map"
                  onClick={() => setActiveTab('peta')}
                  title="Buka peta evakuasi dan posko pengungsian terdekat"
                >
                  <MapIcon size={16} />
                  <span className="hero-btn-text-desktop">Peta Posko & Jalur Aman</span>
                  <span className="hero-btn-text-mobile">Peta Posko</span>
                </button>
              </div>
              <div className="hero-trust-row" aria-label="Keterangan data">
                <span><span className="hero-live-dot" /> Terhubung Langsung Satelit BMKG</span>
                <span>Sensor Cuaca & Gempa Otomatis GPS</span>
              </div>
            </div>

            <div className="vibrant-hero-right">
              <BMKGLiveWidget
                laporan={laporan}
                onOpenReportForm={() => setShowForm(true)}
              />
            </div>
          </section>

          {/* 1. EMPAT FITUR UTAMA & EKOSISTEM SALINGJAGA */}
          <section className="portal-features-section">
            <div className="section-header-modern">
              <div className="section-pill-tag">
                <Sparkles size={14} />
                <span>EKOSISTEM KESIAPSIAGAAN NASIONAL</span>
              </div>
              <h2>4 Fitur Utama SalingJaga</h2>
              <p>
                Menghubungkan sensor satelit BMKG, partisipasi gotong royong warga, serta respon cepat komando petugas penolong dalam satu sistem tanggap bencana.
              </p>
            </div>

            <div className="pillar-cards-grid">
              <button
                type="button"
                className="pillar-card pillar-emerald"
                onClick={() => {
                  setActiveTab('cuaca')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                title="Buka pantauan sensor satelit BMKG & radar cuaca"
              >
                <div className="pillar-icon-box icon-emerald">
                  <Radio size={22} />
                </div>
                <span className="pillar-tag">BMKG TEWS & GPS</span>
                <h3>Sensor Satelit & Cuaca Realtime</h3>
                <p>Prakiraan cuaca hingga tingkat kelurahan, deteksi radius gempa otomatis dari posisi GPS Anda, dan peringatan bahaya banjir.</p>
                <div className="pillar-badge-footer">
                  <span className="pulse-dot-green" /> <span>Pantau Cuaca & Gempa →</span>
                </div>
              </button>

              <button
                type="button"
                className="pillar-card pillar-blue"
                onClick={() => {
                  setActiveTab('laporan')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                title="Pantau laporan musibah warga dan penanganan petugas"
              >
                <div className="pillar-icon-box icon-blue">
                  <ClipboardList size={22} />
                </div>
                <span className="pillar-tag">LAPOR CEPAT & BPBD</span>
                <h3>Laporan Musibah & Respon Lapangan</h3>
                <p>Pelaporan bencana dengan koordinat GPS akurat dan foto lapangan, terhubung langsung ke dashboard petugas untuk respon cepat.</p>
                <div className="pillar-badge-footer">
                  <CheckCircle2 size={13} className="text-blue" /> <span>Pantau Laporan Warga →</span>
                </div>
              </button>

              <button
                type="button"
                className="pillar-card pillar-amber"
                onClick={() => {
                  setActiveTab('peta')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                title="Buka peta posko evakuasi dan ketersediaan ranjang"
              >
                <div className="pillar-icon-box icon-amber">
                  <MapPin size={22} />
                </div>
                <span className="pillar-tag">GIS LOGISTIK</span>
                <h3>Peta Posko & Ranjang Siaga</h3>
                <p>Informasi real-time sisa kasur pengungsian, stok obat-obatan faskes darurat, serta rute evakuasi aman menuju titik kumpul.</p>
                <div className="pillar-badge-footer">
                  <Activity size={13} className="text-amber" /> <span>Lihat Peta Posko Terdekat →</span>
                </div>
              </button>

              <button
                type="button"
                className="pillar-card pillar-purple"
                onClick={() => {
                  setActiveTab('keluarga')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                title="Cari keluarga yang terpisah di posko darurat"
              >
                <div className="pillar-icon-box icon-purple">
                  <Users size={22} />
                </div>
                <span className="pillar-tag">PENCARIAN WARGA</span>
                <h3>Temukan Keluarga Terpisah</h3>
                <p>Pencocokan AI antara warga hilang dengan registrasi pengungsi di posko untuk mempertemukan keluarga terdampak lebih cepat.</p>
                <div className="pillar-badge-footer">
                  <Sparkles size={13} className="text-purple" /> <span>Pencocokan Cerdas Lintas Posko →</span>
                </div>
              </button>
            </div>

            {/* Ekosistem Lembaga & Instansi Terpadu */}
            <div className="institution-ecosystem-bar">
              <div className="ecosystem-title-row">
                <ShieldCheck size={18} className="text-emerald" />
                <span>Terhubung & Terintegrasi dengan Ekosistem Penanggulangan Bencana:</span>
              </div>
              <div className="institution-chips-wrap">
                <div className="inst-badge">
                  <span className="inst-symbol">🛡️</span>
                  <div>
                    <strong>BNPB Pusat</strong>
                    <small>Komando & Logistik</small>
                  </div>
                </div>
                <div className="inst-badge">
                  <span className="inst-symbol">🚤</span>
                  <div>
                    <strong>Basarnas</strong>
                    <small>Evakuasi SAR Lapangan</small>
                  </div>
                </div>
                <div className="inst-badge">
                  <span className="inst-symbol">🏢</span>
                  <div>
                    <strong>BPBD Daerah</strong>
                    <small>Posko & Koordinator</small>
                  </div>
                </div>
                <div className="inst-badge">
                  <span className="inst-symbol">🏥</span>
                  <div>
                    <strong>Kemenkes RI</strong>
                    <small>Fasilitas & Medis Darurat</small>
                  </div>
                </div>
                <div className="inst-badge">
                  <span className="inst-symbol">🩸</span>
                  <div>
                    <strong>PMI</strong>
                    <small>Dapur Umum & Darah</small>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. FEED SITUASI MUSIBAH & LAPORAN WARGA TERKINI */}
          <section className="clean-white-card disaster-feed-section">
            {/* BANNER STATUS LAPORAN PENDING WARGA */}
            {pendingUserReports.length > 0 && (
              <div className="pending-verification-alert-banner">
                <div className="pending-alert-icon">
                  <Clock size={20} className="text-amber" />
                </div>
                <div className="pending-alert-content">
                  <div className="pending-alert-title">
                    ⏳ {pendingUserReports.length} Laporan Anda Sedang Ditinjau BPBD
                  </div>
                  <p className="pending-alert-desc">
                    Laporan musibah yang baru Anda kirimkan tidak langsung tayang ke publik demi mencegah hoaks. Petugas Pusdalops BPBD sedang memvalidasi data lapangan sebelum menerbitkannya ke radar publik.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-view-my-reports-shortcut"
                  onClick={() => {
                    setActiveTab('laporan')
                    setReportSubTab('riwayat')
                  }}
                >
                  Pantau di Riwayat Saya →
                </button>
              </div>
            )}

            <div className="feed-header-wrap">
              <div className="feed-title-col">
                <div className="feed-badge-pulse">
                  <span className="live-pulse-dot" />
                  <span>RADAR KEJADIAN WARGA TERVERIFIKASI</span>
                </div>
                <h2>{viewScope === 'sekitar' ? 'Pantauan Musibah di Sekitar Anda' : 'Pantauan Musibah Nasional Terkini'}</h2>
                <p>
                  {viewScope === 'sekitar'
                    ? `Menampilkan laporan musibah terdekat dalam radius ~80 km dari lokasi Anda (${userCoords?.name || 'Kota Tangerang & Banten'}).`
                    : 'Laporan situasi bencana darurat dari seluruh penjuru Indonesia yang terverifikasi oleh satgas BPBD.'}
                </p>

                {/* Scope Switcher di dalam Feed */}
                <div className="feed-scope-toggle">
                  <button
                    type="button"
                    className={`feed-scope-btn ${viewScope === 'sekitar' ? 'active' : ''}`}
                    onClick={() => setViewScope('sekitar')}
                  >
                    <Navigation size={13} />
                    <span>📍 Di Sekitar Saya ({sekitarReportsCount})</span>
                  </button>
                  <button
                    type="button"
                    className={`feed-scope-btn ${viewScope === 'nasional' ? 'active' : ''}`}
                    onClick={() => {
                      setViewScope('nasional')
                      setActiveRegionFilter('semua')
                    }}
                  >
                    <Globe size={13} />
                    <span>🌐 Seluruh Nasional ({verifiedNationalCount})</span>
                  </button>
                </div>
              </div>

              {/* FILTER KATEGORI CEPAT */}
              <div className="feed-filter-bar">
                <button
                  className={`feed-filter-btn ${selectedCategory === 'semua' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('semua')}
                >
                  Semua ({filteredLaporan.length})
                </button>
                <button
                  className={`feed-filter-btn ${selectedCategory === 'banjir' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('banjir')}
                >
                  🌊 Banjir ({filteredLaporan.filter(l => /banjir/i.test(l.jenis)).length})
                </button>
                <button
                  className={`feed-filter-btn ${selectedCategory === 'gempa' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('gempa')}
                >
                  🌋 Gempa ({filteredLaporan.filter(l => /gempa/i.test(l.jenis)).length})
                </button>
                <button
                  className={`feed-filter-btn ${selectedCategory === 'kebakaran' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('kebakaran')}
                >
                  🔥 Kebakaran ({filteredLaporan.filter(l => /kebakaran/i.test(l.jenis)).length})
                </button>
                <button
                  className={`feed-filter-btn filter-urgent ${selectedCategory === 'prioritas' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('prioritas')}
                >
                  🔴 Mendesak ({filteredLaporan.filter(l => ['kritis', 'tinggi'].includes(l.analisisAI?.prioritas)).length})
                </button>
              </div>
            </div>

            {/* KARTU KEJADIAN INTERAKTIF (SOROTAN 4 TERBARU DI BERANDA) */}
            {filteredLaporan.length === 0 ? (
              <div className="feed-empty-state">
                <ShieldCheck size={36} className="text-emerald" style={{ margin: '0 auto 10px' }} />
                <p>Tidak ada laporan musibah yang cocok dengan filter wilayah/kategori ini.</p>
                {activeRegionFilter !== 'semua' && (
                  <button
                    type="button"
                    className="btn-region-reset"
                    style={{ marginTop: '10px' }}
                    onClick={() => setActiveRegionFilter('semua')}
                  >
                    Tampilkan Semua Wilayah Nasional
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="incidents-vibrant-row">
                  {filteredLaporan.slice(0, 4).map((item) => {
                    const prio = item.analisisAI?.prioritas || 'sedang'
                    const isUrgent = ['kritis', 'tinggi'].includes(prio)

                    return (
                      <div key={item.id} className={`incident-vibrant-card prio-${prio}`}>
                        {/* Banner Foto Musibah Visual (Tactical Photo Header) */}
                        <div className="incident-card-photo-hero">
                          <img
                            src={item.foto || (
                              /kebakaran/i.test(item.jenis)
                                ? 'https://images.unsplash.com/photo-1542385151-efd9000785a0?auto=format&fit=crop&w=800&q=80'
                                : /gempa/i.test(item.jenis)
                                  ? 'https://images.unsplash.com/photo-1588681664899-f142ff2dc9b1?auto=format&fit=crop&w=800&q=80'
                                  : /longsor/i.test(item.jenis)
                                    ? 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80'
                                    : 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'
                            )}
                            alt={item.jenis}
                            className="incident-hero-photo"
                            loading="lazy"
                          />
                          <div className="incident-photo-gradient-overlay" />

                          {/* Top Badges on Photo */}
                          <div className="incident-photo-top-bar">
                            <span className="incident-id-tag">
                              #{item.id}
                            </span>
                            <div className="incident-photo-badges-right">
                              {isUrgent && (
                                <span className="photo-badge-urgent">
                                  <span className="urgent-pulse-dot" /> Prioritas Mendesak
                                </span>
                              )}
                              <span className={`photo-status-pill status-${(item.status || 'Baru').toLowerCase().replace(/\s+/g, '-')}`}>
                                {item.status || 'Baru'}
                              </span>
                            </div>
                          </div>

                          {/* Bottom Tag on Photo */}
                          <div className="incident-photo-bottom-meta">
                            <span className="incident-photo-category">
                              {/banjir/i.test(item.jenis || '') ? '🌊 Banjir' : /gempa/i.test(item.jenis || '') ? '🌋 Gempa Bumi' : /kebakaran/i.test(item.jenis || '') ? '🔥 Kebakaran' : '⚠️ Musibah'}
                            </span>
                            <span className="incident-photo-time">
                              <Clock size={11} /> {item.waktuLapor ? new Date(item.waktuLapor).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : 'Hari ini'}
                            </span>
                          </div>
                        </div>

                        <div className="incident-card-content">
                          {/* Baris Atas: Icon Tipe & Judul */}
                          <div className="incident-card-top-row">
                            <div className="incident-type-cluster">
                              <span className={`incident-icon-disc type-${(item.jenis || item.kategori || 'bencana').toLowerCase().replace(/\s+/g, '-')}`}>
                                {/banjir/i.test(item.jenis || '') ? '🌊' : /gempa/i.test(item.jenis || '') ? '🌋' : /kebakaran/i.test(item.jenis || '') ? '🔥' : '⚠️'}
                              </span>
                              <div>
                                <h4 className="incident-title-text">{item.jenis || item.kategori || 'Kedaruratan Bencana'}</h4>
                                <div className="incident-sub-wilayah-row">
                                  <span className="incident-sub-wilayah">{item.wilayah || 'Kota Tangerang'} · {item.status || 'Tanggap Aktif'}</span>
                                  {item.distanceKm !== null && (
                                    <span className="incident-dist-badge">
                                      <Navigation size={10} /> ~{item.distanceKm} km dari Anda
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Lokasi & Jumlah Warga */}
                          <div className="incident-loc-card-row">
                            <MapPin size={15} className="text-emerald" />
                            <span className="incident-loc-name">
                              {item.lokasi && item.lokasi !== 'Koordinat Presisi Tinggi GNSS' ? item.lokasi : (item.wilayah || 'Kota Tangerang')}
                            </span>
                            <span className="incident-victim-badge">
                              <strong>{item.jumlahWarga || 0}</strong> Warga
                            </span>
                          </div>

                          {/* Kondisi Lapangan */}
                          <p className="incident-desc-text">
                            {item.kondisi}
                          </p>

                          {/* Kebutuhan Mendesak Chip */}
                          <div className="incident-urgent-box clean-solid-box">
                            <span className="urgent-box-label">
                              📦 Kebutuhan Logistik:
                            </span>
                            <div className="urgent-chips-wrap">
                              {(item.kebutuhan ? (typeof item.kebutuhan === 'string' ? item.kebutuhan.split(',') : item.kebutuhan) : ['Menunggu asesmen lapangan'])
                                .slice(0, 3)
                                .map((k, i) => (
                                  <span key={i} className="urgent-chip-tag">
                                    {typeof k === 'string' ? k.trim() : k}
                                  </span>
                                ))}
                            </div>
                          </div>

                          {/* Validasi Komunitas / Saksi Mata (Ide 8) */}
                          <div className="card-witness-verification-group" style={{ margin: '12px 0 6px', display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button
                              type="button"
                              className={`btn-witness-confirm ${localStorage.getItem(`voted_report_${item.id}`) === 'ya' ? 'confirmed' : ''}`}
                              onClick={() => handleOpenWitness(item, 'saksi')}
                              title="Konfirmasi kesaksian Anda jika berada di dekat lokasi musibah"
                            >
                              <Eye size={13} className="witness-icon" />
                              <span>Saksi ({item.konfirmasiWarga || (item.voteYa && item.voteYa.length) || 1})</span>
                            </button>
                            <button
                              type="button"
                              className={`btn-witness-flag-hoax ${localStorage.getItem(`voted_report_${item.id}`) === 'tidak' ? 'flagged' : ''}`}
                              onClick={() => handleOpenWitness(item, 'hoaks')}
                              title="Laporkan jika musibah ini terindikasi fiktif atau salah lokasi"
                            >
                              <AlertOctagon size={13} className="witness-icon" />
                              <span>Lapor Fiktif</span>
                            </button>
                          </div>

                          {/* Tombol Aksi Lapangan */}
                          <div className="incident-card-action-bar">
                            <button
                              className="btn-card-map-action"
                              onClick={() => handleViewOnMap(item.id)}
                              title="Buka titik koordinat musibah di Peta GIS"
                            >
                              <MapIcon size={14} /> Buka di Peta
                            </button>
                            <button
                              className="btn-card-donate-action"
                              onClick={() => handleDonate(item)}
                              title="Bantu donasi logistik untuk kebutuhan warga ini"
                            >
                              <HeartHandshake size={14} /> Salurkan Donasi
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {filteredLaporan.length > 4 && (
                  <div style={{ textAlign: 'center', marginTop: '24px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('laporan')
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      style={{
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '12px 28px',
                        borderRadius: '12px',
                        fontSize: '0.92rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '10px',
                        boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
                      }}
                    >
                      <ClipboardList size={18} />
                      <span>Buka Direktori Lengkap ({filteredLaporan.length} Laporan Musibah) →</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB PANE: SENSOR SATELIT CUACA, RADAR HUJAN & DETEKSI GEMPA BMKG */}
      {/* ============================================================== */}
      {activeTab === 'cuaca' && (
        <div className="citizen-tab-pane">
          <BMKGFullDashboard
            activeRegion={activeRegionFilter}
            onRegionChange={(newReg) => setActiveRegionFilter(newReg)}
            onOpenReportForm={() => setShowForm(true)}
            onNavigateToMap={(volcano) => {
              setActiveTab('peta')
              if (volcano?.id) setSelectedId(volcano.id)
            }}
          />
        </div>
      )}

      {activeTab === 'peta' && (
        <div className="citizen-tab-pane">
          {/* PENGALIH CAKUPAN PETA: BENCANA SEKITAR vs NASIONAL */}
          <div className="map-scope-switch-bar" aria-label="Pengalih Cakupan Peta">
            <div className="citizen-subview-toggle-pills tab-scope-pills map-scope-pills">
              <button
                type="button"
                className={`btn-subview-pill ${viewScope === 'sekitar' ? 'active' : ''}`}
                onClick={() => setViewScope('sekitar')}
                title="Tampilkan bencana dan posko di sekitar lokasi Anda"
              >
                <Navigation size={14} />
                <span>📍 Bencana Sekitar</span>
                <span className="pill-counter-tag">{sekitarReportsCount}</span>
              </button>
              <button
                type="button"
                className={`btn-subview-pill ${viewScope === 'nasional' ? 'active' : ''}`}
                onClick={() => {
                  setViewScope('nasional')
                  setActiveRegionFilter('semua')
                }}
                title="Tampilkan seluruh bencana nasional se-Indonesia"
              >
                <Globe size={14} />
                <span>🌐 Bencana Nasional</span>
                <span className="pill-counter-tag">{verifiedNationalCount}</span>
              </button>
            </div>

            <div className="map-scope-info-label">
              <MapPin size={13} className="text-emerald" />
              <span>
                {viewScope === 'sekitar'
                  ? `Menampilkan ${filteredLaporan.length} titik musibah dan ${poskoOnlyCount} posko di radius sekitar Anda`
                  : `Menampilkan seluruh ${filteredLaporan.length} titik musibah dan ${poskoOnlyCount} posko se-Indonesia`}
              </span>
            </div>
          </div>

          {/* PITA TELEMETRI TITIK MUSIBAH & POSKO EVAKUASI (PINDAHAN DARI BERANDA) */}
          <div className="citizen-telemetry-ribbon map-telemetry-ribbon" aria-label="Status Titik Musibah & Posko Lapangan">
            <div
              className="telemetry-item item-incidents"
              role="button"
              tabIndex={0}
              onClick={() => document.querySelector('.interactive-map-frame')?.scrollIntoView({ behavior: 'smooth' })}
              title="Klik untuk melihat sebaran titik musibah di peta"
            >
              <div className="telemetry-icon-wrap red-pulse">
                <AlertTriangle size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{filteredLaporan.length}</span>
                  <span className="telemetry-beacon-dot red" />
                </div>
                <span className="telemetry-lbl">
                  {viewScope === 'sekitar' ? 'Titik Musibah Sekitar' : (activeRegionFilter !== 'semua' ? 'Titik Musibah Wilayah' : 'Titik Musibah Aktif')}
                </span>
              </div>
            </div>

            <div className="telemetry-divider" />

            <div
              className="telemetry-item item-posko"
              role="button"
              tabIndex={0}
              onClick={() => {
                setShelterCategoryFilter('posko')
                document.getElementById('shelter-directory-section')?.scrollIntoView({ behavior: 'smooth' })
              }}
              title="Klik untuk melihat daftar Posko Pengungsian"
            >
              <div className="telemetry-icon-wrap green">
                <MapPin size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{poskoOnlyCount}</span>
                  <span className="telemetry-badge-mini green">Siaga</span>
                </div>
                <span className="telemetry-lbl">
                  {viewScope === 'sekitar' ? 'Posko Siaga Sekitar' : 'Posko Pengungsian'}
                </span>
              </div>
            </div>

            <div className="telemetry-divider" />

            <div
              className="telemetry-item item-faskes"
              role="button"
              tabIndex={0}
              onClick={() => {
                setShelterCategoryFilter('faskes')
                document.getElementById('shelter-directory-section')?.scrollIntoView({ behavior: 'smooth' })
              }}
              title="Klik untuk melihat daftar Fasilitas Medis & RS Darurat"
            >
              <div className="telemetry-icon-wrap blue">
                <Activity size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{faskesOnlyCount}</span>
                  <span className="telemetry-badge-mini blue">Faskes</span>
                </div>
                <span className="telemetry-lbl">Fasilitas Medis</span>
              </div>
            </div>

            <div className="telemetry-divider" />

            <div
              className="telemetry-item item-ranjang"
              role="button"
              tabIndex={0}
              onClick={() => document.getElementById('shelter-directory-section')?.scrollIntoView({ behavior: 'smooth' })}
              title="Klik untuk melihat ketersediaan ranjang di daftar posko"
            >
              <div className="telemetry-icon-wrap amber">
                <Bed size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{totalRanjangTersedia}</span>
                  <span className="telemetry-badge-mini amber">Kapasitas</span>
                </div>
                <span className="telemetry-lbl">
                  {viewScope === 'sekitar' ? 'Ranjang Siaga Sekitar' : 'Ranjang Siaga'}
                </span>
              </div>
            </div>

            <div className="telemetry-divider" />

            <div
              className="telemetry-item item-zones"
              role="button"
              tabIndex={0}
              onClick={() => document.querySelector('.interactive-map-frame')?.scrollIntoView({ behavior: 'smooth' })}
              title="Klik untuk melihat perimeter zona rawan di peta"
            >
              <div className="telemetry-icon-wrap red">
                <Radio size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{filteredZonaRawan.length}</span>
                  <span className="telemetry-badge-mini red">Perimeter</span>
                </div>
                <span className="telemetry-lbl">
                  {viewScope === 'sekitar' ? 'Zona Rawan Sekitar' : 'Zona Rawan (RW)'}
                </span>
              </div>
            </div>
          </div>
          {/* 1. GORGEOUS GIS HERO BANNER */}
          <div className="map-view-hero-banner">
            <div className="map-hero-left">
              <div className="map-hero-badge-row">
                <span className="map-live-tag">
                  <Radio size={12} className="pulsar-icon" /> SISTEM INFORMASI GEOGRAFIS (GIS) TERPADU
                </span>
                <span className="map-region-pill">
                  <MapPin size={11} /> {viewScope === 'sekitar' ? 'Cakupan: Radius Sekitar Anda' : (activeRegionFilter !== 'semua' ? `Zona: ${activeRegionFilter.toUpperCase()}` : 'Cakupan Seluruh Nasional')}
                </span>
              </div>
              <h2 className="map-hero-title">Peta Lokasi Bahaya & Posko Aman Pengungsian</h2>
              <p className="map-hero-sub">
                Pantauan spasial titik bencana, perimeter zona bahaya, serta kesiapan ranjang dan logistik posko pengungsian terverifikasi BPBD.
              </p>
            </div>

            <div className="map-hero-stats-row">
              <div className="map-stat-tile" title="Total Posko Pengungsian Darurat">
                <span className="map-stat-num">{poskoOnlyCount}</span>
                <span className="map-stat-lbl">{viewScope === 'sekitar' ? 'Posko Sekitar' : 'Posko Pengungsian'}</span>
              </div>
              <div className="map-stat-tile" title="Total Fasilitas Medis & Rumah Sakit Darurat">
                <span className="map-stat-num">{faskesOnlyCount}</span>
                <span className="map-stat-lbl">Faskes Medis</span>
              </div>
              <div className="map-stat-tile highlight-green">
                <span className="map-stat-num">{totalRanjangTersedia}</span>
                <span className="map-stat-lbl">{viewScope === 'sekitar' ? 'Ranjang Sekitar' : 'Ranjang Siaga'}</span>
              </div>
              <div className="map-stat-tile highlight-orange">
                <span className="map-stat-num">{filteredLaporan.length}</span>
                <span className="map-stat-lbl">{viewScope === 'sekitar' ? 'Musibah Sekitar' : 'Titik Musibah'}</span>
              </div>
              <div className="map-stat-tile highlight-danger" title="Zona Rawan Bencana Mikro Berbasis Laporan Warga & InaRISK">
                <span className="map-stat-num">{filteredZonaRawan.length}</span>
                <span className="map-stat-lbl">{viewScope === 'sekitar' ? 'Zona Sekitar' : 'Zona Rawan (RW)'}</span>
              </div>
            </div>
          </div>

          {/* 2. INTERACTIVE GIS MAP */}
          <DisasterMap 
            regionFilter={viewScope === 'sekitar' && activeRegionFilter === 'semua' ? 'banten' : activeRegionFilter} 
            onlyVerified={true} 
          />

          {/* 3. SHELTERS & HEALTHCARE DIRECTORY */}
          <div id="shelter-directory-section" className="clean-white-card shelter-directory-card">
            <div className="shelter-section-header-wrap">
              <div className="shelter-header-left">
                <span className="shelter-sec-tag">DIREKTORI FASILITAS EVAKUASI & MEDIS</span>
                <h3 className="section-subtitle-clean">
                  <ShieldCheck size={20} className="text-emerald" />
                  Daftar Posko & Faskes {activeRegionFilter !== 'semua' ? 'Wilayah Terpilih' : (viewScope === 'sekitar' ? 'Sekitar Anda' : 'Nasional')} ({filteredPoskoList.length})
                </h3>
                <p className="shelter-sec-sub">
                  Kapasitas daya tampung ranjang, fasilitas dapur umum & medis, serta kontak penanggung jawab satgas lapangan.
                </p>
              </div>

              <div className="shelter-header-right">
                {/* Search Box Posko & Faskes */}
                <div className="shelter-search-box">
                  <Search size={14} className="shelter-search-icon" />
                  <input
                    type="text"
                    placeholder="Cari posko, faskes, fasilitas..."
                    value={shelterSearchQuery}
                    onChange={(e) => setShelterSearchQuery(e.target.value)}
                  />
                  {shelterSearchQuery && (
                    <button type="button" className="btn-clear-shelter-search" onClick={() => setShelterSearchQuery('')}>
                      ×
                    </button>
                  )}
                </div>

                {/* Category Filter Pills */}
                <div className="shelter-category-filter-pills">
                  <button
                    type="button"
                    className={`btn-shelter-pill ${shelterCategoryFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setShelterCategoryFilter('all')}
                  >
                    <span>Semua</span>
                    <span className="shelter-count-pill">{filteredPoskoList.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-shelter-pill ${shelterCategoryFilter === 'posko' ? 'active' : ''}`}
                    onClick={() => setShelterCategoryFilter('posko')}
                  >
                    <span>🏕️ Posko Pengungsian</span>
                    <span className="shelter-count-pill">{poskoOnlyCount}</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-shelter-pill ${shelterCategoryFilter === 'faskes' ? 'active' : ''}`}
                    onClick={() => setShelterCategoryFilter('faskes')}
                  >
                    <span>🏥 Fasilitas Medis</span>
                    <span className="shelter-count-pill">{faskesOnlyCount}</span>
                  </button>
                </div>
              </div>
            </div>

            {displayedPoskoList.length === 0 ? (
              <div className="feed-empty-state" style={{ padding: '36px 20px', textAlign: 'center' }}>
                <ShieldCheck size={36} className="text-emerald" style={{ margin: '0 auto 10px' }} />
                <p>Tidak ada posko darurat atau faskes untuk kategori ini di wilayah terpilih.</p>
                <button
                  type="button"
                  className="btn-region-reset"
                  style={{ marginTop: '10px' }}
                  onClick={() => {
                    setShelterCategoryFilter('all')
                    setActiveRegionFilter('semua')
                  }}
                >
                  Tampilkan Semua Posko Nasional
                </button>
              </div>
            ) : (
              <div className="shelters-vibrant-grid">
                {displayedPoskoList.map((p) => {
                  const sisa = Math.max(0, p.kapasitas - p.terisi)
                  const pctTerisi = p.kapasitas > 0 ? Math.min(100, Math.round((p.terisi / p.kapasitas) * 100)) : 0
                  const isCritical = sisa <= 25 || pctTerisi >= 90
                  const isWarning = sisa <= 50 || pctTerisi >= 75
                  const bedStatusClass = isCritical ? 'bed-critical' : isWarning ? 'bed-warning' : 'bed-safe'
                  const rawFacilities = Array.isArray(p.fasilitas)
                    ? p.fasilitas
                    : (p.fasilitas ? String(p.fasilitas).split('·').map(s => s.trim()) : ['Dapur Umum', 'Tenda Medis'])

                  return (
                    <div key={p.id} className={`shelter-vibrant-card ${p.kategori === 'faskes' ? 'card-faskes' : 'card-posko'}`}>
                      <div className="shelter-card-topbar">
                        <span className={`shelter-chip-tag ${p.kategori === 'faskes' ? 'tag-faskes' : 'tag-posko'}`}>
                          {p.kategori === 'posko' ? '🏠 Posko Pengungsian' : p.kategori === 'faskes' ? '🏥 Fasilitas Medis' : '📦 Depo Logistik'}
                        </span>
                        <span className={`shelter-badge-bed ${bedStatusClass}`}>
                          {sisa > 0 ? `Sisa ${sisa} Ranjang` : 'Kapasitas Penuh'}
                        </span>
                      </div>

                      <div className="shelter-header-info">
                        <h4 className="shelter-card-title">{p.nama}</h4>
                        {p.alamat && (
                          <p className="shelter-card-address">
                            <MapPin size={12} className="address-pin-icon" /> {p.alamat}
                          </p>
                        )}
                      </div>

                      {/* Visual Capacity Meter Tracker */}
                      <div className="shelter-capacity-tracker">
                        <div className="cap-label-row">
                          <span className="cap-meta-text">Keterisian Daya Tampung:</span>
                          <strong className={`cap-highlight-num ${bedStatusClass}`}>
                            {p.terisi} / {p.kapasitas} ({pctTerisi}%)
                          </strong>
                        </div>
                        <div className="cap-track-bar">
                          <div className={`cap-fill-bar ${bedStatusClass}`} style={{ width: `${pctTerisi}%` }}></div>
                        </div>
                        <div className="cap-remaining-hint">
                          <span>{sisa > 0 ? `Tersisa ${sisa} tempat tidur tersedia` : 'Kapasitas penuh (perlu pengalihan posko)'}</span>
                        </div>
                      </div>

                      {/* Structured Facility Chips */}
                      <div className="shelter-card-facilities-wrap">
                        <span className="facilities-section-label">Fasilitas & Dukungan:</span>
                        <div className="facility-chips-cloud">
                          {rawFacilities.map((f, fIdx) => {
                            const chip = formatFacilityChip(f)
                            return (
                              <span key={fIdx} className="facility-chip-pill">
                                <span className="fac-icon">{chip.icon}</span>
                                <span className="fac-text">{chip.label}</span>
                              </span>
                            )
                          })}
                        </div>
                      </div>

                      {/* Urgent Logistics Needs Alert */}
                      {p.kebutuhanTerdesak && (
                        <div className="shelter-urgent-needs-box">
                          <AlertTriangle size={13} className="text-amber" />
                          <span><strong>Mendesak:</strong> {p.kebutuhanTerdesak}</span>
                        </div>
                      )}

                      <div className="shelter-card-footer">
                        <div className="shelter-card-pic">
                          <span className="coord-label">Penanggung Jawab:</span>
                          <strong className="coord-name">{p.koordinator || p.kontakPerson || 'Satgas Posko BPBD'}</strong>
                          <span className="coord-contact-text">📞 {p.kontak || '-'}</span>
                        </div>
                        {p.kontak && (
                          <a href={`tel:${String(p.kontak).replace(/[^0-9]/g, '')}`} className="btn-call-shelter-action">
                            <Phone size={13} />
                            <span>Hubungi Posko</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'laporan' && (
        <div className="citizen-tab-pane">
          <div className="tab-banner-header">
            <div>
              <h2>
                {viewScope === 'sekitar'
                  ? '📍 Pantauan Bencana di Sekitar Anda'
                  : '🌐 Pantauan Laporan Bencana Nasional'}
              </h2>
              <p>
                {viewScope === 'sekitar'
                  ? `Laporan musibah aktif dalam radius terdekat posisi koordinat Anda (${userCoords?.name || 'Kota Tangerang & Banten'}).`
                  : 'Transparansi laporan musibah darurat dan respon petugas di seluruh wilayah Indonesia.'}
              </p>
            </div>

            {/* PENGALIH CEPAT CAKUPAN: SEKITAR vs NASIONAL */}
            <div className="citizen-subview-toggle-pills tab-scope-pills">
              <button
                type="button"
                className={`btn-subview-pill ${viewScope === 'sekitar' ? 'active' : ''}`}
                onClick={() => setViewScope('sekitar')}
              >
                <Navigation size={14} />
                <span>📍 Bencana Sekitar</span>
                <span className="pill-counter-tag">{sekitarReportsCount}</span>
              </button>
              <button
                type="button"
                className={`btn-subview-pill ${viewScope === 'nasional' ? 'active' : ''}`}
                onClick={() => {
                  setViewScope('nasional')
                  setActiveRegionFilter('semua')
                }}
              >
                <Globe size={14} />
                <span>🌐 Bencana Nasional</span>
                <span className="pill-counter-tag">{verifiedNationalCount}</span>
              </button>
            </div>

            {/* TOGGLE SUBVIEW: PUBLIK vs RIWAYAT SAYA */}
            <div className="citizen-subview-toggle-pills">
              <button
                type="button"
                className={`btn-subview-pill ${reportSubTab === 'publik' ? 'active' : ''}`}
                onClick={() => setReportSubTab('publik')}
              >
                <ClipboardList size={15} />
                <span>Semua Laporan Publik</span>
                <span className="pill-counter-tag">{filteredLaporan.length}</span>
              </button>
              <button
                type="button"
                className={`btn-subview-pill ${reportSubTab === 'riwayat' ? 'active' : ''}`}
                onClick={() => setReportSubTab('riwayat')}
              >
                <Clock size={15} />
                <span>Riwayat Laporan Saya</span>
                <span className="pill-counter-tag count-highlight">{syncedMyDisasterReports.length}</span>
              </button>
            </div>
          </div>

          {reportSubTab === 'publik' ? (
            <div className="reports-vibrant-feed">
              {filteredLaporan.length === 0 ? (
                <div className="feed-empty-state" style={{ background: '#ffffff', padding: '36px 20px', borderRadius: '16px', textAlign: 'center' }}>
                  <ShieldCheck size={36} className="text-emerald" style={{ margin: '0 auto 10px' }} />
                  <p>Tidak ada laporan publik untuk filter wilayah ini saat ini.</p>
                </div>
              ) : (
                filteredLaporan.map((item) => {
                  const prio = item.analisisAI?.prioritas || 'sedang'

                  return (
                    <div key={item.id} className="report-full-vibrant-card">
                      <div className="report-top-meta-row">
                        <div className="report-id-group">
                          <span className="report-badge-id">{item.id}</span>
                          <h3 className="report-title-bold">{item.jenis || item.kategori || 'Kedaruratan Bencana'}</h3>
                          <span className={`prio-pill ${prio}`}>Prioritas {prio.toUpperCase()}</span>
                        </div>
                        <span className={`status-pill status-${(item.status || 'Baru').toLowerCase().replace(/\s+/g, '-')}`}>
                          {item.status || 'Baru'}
                        </span>
                      </div>

                      <div className="report-meta-items">
                        <span>📍 <strong>Lokasi:</strong> {item.lokasi}</span>
                        {item.distanceKm !== null && (
                          <span>🧭 <strong>Jarak:</strong> ~{item.distanceKm} km dari posisi Anda</span>
                        )}
                        <span>👥 <strong>Warga Terdampak:</strong> {item.jumlahWarga} Jiwa</span>
                        <span>🕒 <strong>Waktu Lapor:</strong> {new Date(item.waktuLapor).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB</span>
                      </div>

                      <p className="report-kondisi-paragraph">{item.kondisi}</p>

                      <div className="report-urgent-banner">
                        <strong>Estimasi Kaji Cepat Logistik:</strong> {item.kebutuhan}
                      </div>

                      <div className="report-bottom-strip" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <span>Pelapor: {item.pelapor ? item.pelapor.replace(/(\d{4})-\d{4}-\d{3,4}/, '$1-****-****') : 'Warga Pelapor'}</span>
                          {item.analisisAI && (
                            <span className="ai-check-tag" style={{ marginLeft: '10px' }}>
                              ✓ Dianalisis AI (Skor Urgensi: {item.analisisAI.skor}/100)
                            </span>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          {/* Validasi Komunitas / Saksi Mata (Ide 8) */}
                          <div className="card-witness-verification-group" style={{ margin: 0 }}>
                            <button
                              type="button"
                              className={`btn-witness-confirm ${localStorage.getItem(`voted_report_${item.id}`) === 'ya' ? 'confirmed' : ''}`}
                              onClick={() => handleOpenWitness(item, 'saksi')}
                              title="Konfirmasi kesaksian Anda jika berada di dekat lokasi musibah"
                            >
                              <Eye size={12} className="witness-icon" />
                              <span>Saksi ({item.konfirmasiWarga || (item.voteYa && item.voteYa.length) || 1})</span>
                            </button>
                            <button
                              type="button"
                              className={`btn-witness-flag-hoax ${localStorage.getItem(`voted_report_${item.id}`) === 'tidak' ? 'flagged' : ''}`}
                              onClick={() => handleOpenWitness(item, 'hoaks')}
                              title="Laporkan jika musibah ini terindikasi fiktif atau salah lokasi"
                            >
                              <AlertOctagon size={12} className="witness-icon" />
                              <span>Fiktif</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            className="btn-card-map-action"
                            onClick={() => handleViewOnMap(item.id)}
                            title="Buka titik koordinat musibah di Peta GIS"
                          >
                            <MapIcon size={14} /> Peta
                          </button>
                          <button
                            type="button"
                            className="btn-card-donate-action"
                            onClick={() => handleDonate(item)}
                            title="Bantu donasi logistik untuk kebutuhan warga ini"
                          >
                            <HeartHandshake size={14} /> Donasi
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          ) : (
            /* RIWAYAT LAPORAN MUSIBAH SAYA */
            <div className="my-reports-wrapper">
              <div className="history-auth-notice-card">
                <div className="notice-icon-circle">
                  <ShieldCheck size={22} />
                </div>
                <div className="notice-content">
                  <div className="notice-title-row">
                    <strong>Riwayat Laporan Musibah Anda</strong>
                    <span className="badge-device-sync">
                      <Smartphone size={13} /> Tersimpan di Perangkat Ini
                    </span>
                  </div>
                  <p>
                    Laporan kejadian musibah yang Anda kirimkan otomatis tersimpan di peramban ini tanpa perlu login akun darurat. Pantau pembaruan status respon petugas BPBD dan verifikasi lapangan secara berkala.
                  </p>
                </div>
              </div>

              <div className="my-reports-header-row">
                <div>
                  <h3>Laporan Musibah yang Anda Ajukan ({syncedMyDisasterReports.length})</h3>
                  <p>Status terkini seluruh laporan kejadian yang diajukan dari HP/komputer ini.</p>
                </div>
                <button
                  type="button"
                  className="btn-create-new-disaster-report"
                  onClick={() => setShowForm(true)}
                >
                  <Plus size={15} />
                  <span>Buat Laporan Baru</span>
                </button>
              </div>

              {syncedMyDisasterReports.length === 0 ? (
                <div className="empty-results-card">
                  <ClipboardList size={40} className="empty-icon-lg" />
                  <h4>Belum Ada Laporan Musibah di Perangkat Ini</h4>
                  <p>Jika ada bencana banjir, gempa, atau kebakaran di sekitar Anda, laporkan segera agar tim evakuasi dapat segera meluncur.</p>
                  <button className="btn-switch-to-match" onClick={() => setShowForm(true)}>
                    🚨 Buat Laporan Musibah Sekarang
                  </button>
                </div>
              ) : (
                <div className="my-disaster-cards-grid">
                  {syncedMyDisasterReports.map((item) => {
                    const isPending = !isVerifiedForPublic(item)
                    return (
                      <div key={item.id} className="my-disaster-card">
                        <div className="my-disaster-card-header">
                          <div className="my-disaster-badge-group">
                            <span className="report-badge-id">{item.id}</span>
                            <h3 className="my-disaster-title">{item.jenis}</h3>
                          </div>
                          <span className={`status-pill ${isPending ? 'status-menunggu-verifikasi-bpbd' : `status-${(item.status || 'Baru').toLowerCase().replace(/\s+/g, '-')}`}`}>
                            {isPending ? '⏳ Menunggu Verifikasi BPBD' : (item.status || 'Sedang Ditangani')}
                          </span>
                        </div>

                        <div className="my-disaster-meta">
                          <span>📍 <strong>Lokasi:</strong> {item.lokasi}</span>
                          <span>👥 <strong>Terdampak:</strong> {item.jumlahWarga} Jiwa</span>
                          <span>🕒 <strong>Waktu Lapor:</strong> {new Date(item.waktuLapor || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB</span>
                        </div>

                        <p className="my-disaster-desc">{item.kondisi}</p>

                        <div className="my-disaster-urgent">
                          <strong>Kebutuhan Mendesak:</strong> {item.kebutuhan}
                        </div>

                        {isPending ? (
                          <div className="verification-in-progress-note">
                            <Clock size={13} className="text-amber" />
                            <span>Laporan sedang diverifikasi oleh Tim Pusdalops BPBD & sistem anti-hoaks sebelum disahkan ke radar publik.</span>
                          </div>
                        ) : (
                          <div className="verification-approved-note">
                            <ShieldCheck size={13} className="text-emerald" />
                            <span>Laporan telah disahkan BPBD dan aktif di Radar Publik Warga.</span>
                          </div>
                        )}

                        <div className="my-disaster-footer">
                          <span className="my-disaster-pelapor">Pelapor: {item.pelapor}</span>
                          <button
                            type="button"
                            className="btn-view-map-mini"
                            onClick={() => handleViewOnMap(item.id)}
                          >
                            <MapPin size={13} />
                            <span>Lihat di Peta GIS</span>
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'bantuan' && (
        <div className="citizen-tab-pane">
          <div className="tab-banner-header">
            <div>
              <h2>Penyaluran Donasi & Bantuan Logistik Pengungsi</h2>
              <p>Daftar pasokan barang dan donasi mendesak yang sedang dibutuhkan penyintas di posko pengungsian.</p>
            </div>

            {/* TOGGLE SUBVIEW: KATALOG vs RIWAYAT DONASI SAYA */}
            <div className="citizen-subview-toggle-pills">
              <button
                type="button"
                className={`btn-subview-pill ${logisticsSubTab === 'katalog' ? 'active' : ''}`}
                onClick={() => setLogisticsSubTab('katalog')}
              >
                <HeartHandshake size={15} />
                <span>Katalog Donasi Posko</span>
                <span className="pill-counter-tag">{logistikList.length}</span>
              </button>
              <button
                type="button"
                className={`btn-subview-pill ${logisticsSubTab === 'riwayat' ? 'active' : ''}`}
                onClick={() => setLogisticsSubTab('riwayat')}
              >
                <HeartHandshake size={15} />
                <span>Riwayat Donasi Saya</span>
                <span className="pill-counter-tag count-highlight">{myDonations.length}</span>
              </button>
            </div>
          </div>

          {/* PITA TELEMETRI PENYALURAN DONASI & LOGISTIK KEMANUSIAAN TERPADU */}
          <div className="citizen-telemetry-ribbon donasi-tab-ribbon" aria-label="Status Kesiapan & Penyaluran Logistik Pengungsi">
            {/* 1. Kebutuhan Mendesak Kritis */}
            <div className="telemetry-item item-urgent-needs" role="region" aria-label="Kebutuhan Mendesak" title="Kebutuhan darurat dengan urgensi kritis">
              <div className="telemetry-icon-wrap red red-pulse">
                <AlertTriangle size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{kritisLogistikCount}</span>
                  <span className="telemetry-badge-mini red">Mendesak</span>
                </div>
                <span className="telemetry-lbl">Kebutuhan Kritis</span>
              </div>
            </div>

            <div className="telemetry-divider" />

            {/* 2. Total Paket Masuk Gotong Royong */}
            <div className="telemetry-item item-donations-total" role="region" aria-label="Paket Bantuan Terkumpul" title="Total paket donasi gotong royong yang telah dihimpun">
              <div className="telemetry-icon-wrap green">
                <Package size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{totalTerkumpulLogistik.toLocaleString('id-ID')}</span>
                  <span className="telemetry-badge-mini green">Gotong Royong</span>
                </div>
                <span className="telemetry-lbl">Paket Bantuan Masuk</span>
              </div>
            </div>

            <div className="telemetry-divider" />

            {/* 3. Tingkat Pemenuhan Pasokan */}
            <div className="telemetry-item item-logistics" role="region" aria-label="Persentase Keterpenuhan" title="Tingkat pemenuhan target logistik pengungsian">
              <div className="telemetry-icon-wrap blue">
                <HeartHandshake size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{logistikPercent}%</span>
                  <span className="telemetry-badge-mini blue">Tersalurkan</span>
                </div>
                <span className="telemetry-lbl">Target Terpenuhi</span>
              </div>
            </div>

            <div className="telemetry-divider" />

            {/* 4. Posko Distribusi Bantuan Terjangkau */}
            <div className="telemetry-item item-shelter-distrib" role="region" aria-label="Posko Distribusi" title="Jumlah titik posko distribusi penerima bantuan aktif">
              <div className="telemetry-icon-wrap amber">
                <Truck size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">{poskoDistributionCount}</span>
                  <span className="telemetry-badge-mini amber">Siaga</span>
                </div>
                <span className="telemetry-lbl">Posko Distribusi</span>
              </div>
            </div>

            <div className="telemetry-divider" />

            {/* 5. Verifikasi Fisik & Akuntabilitas BPBD */}
            <div className="telemetry-item item-verified-delivery" role="region" aria-label="Verifikasi Fisik BPBD" title="Semua serah terima barang diverifikasi fisik dengan foto resmi">
              <div className="telemetry-icon-wrap emerald">
                <ShieldCheck size={17} />
              </div>
              <div className="telemetry-text">
                <div className="telemetry-num-row">
                  <span className="telemetry-num">100%</span>
                  <span className="telemetry-badge-mini green">Akuntabel</span>
                </div>
                <span className="telemetry-lbl">Verifikasi Fisik BPBD</span>
              </div>
            </div>
          </div>

          {logisticsSubTab === 'katalog' ? (
            <div className="logistics-katalog-container">
              {/* BANNER PENYALURAN BEBAS KE SIAPA SAJA & LINTAS DAERAH */}
              <div className="logistics-anywhere-banner">
                <div className="anywhere-banner-info">
                  <span className="anywhere-badge">🌐 PENYALURAN TERBUKA LINTAS WILAYAH</span>
                  <h3>Salurkan Bantuan ke Posko / Warga Mana Saja Se-Indonesia</h3>
                  <p>
                    Anda dapat menyalurkan bantuan ke siapa saja berbasis radius jarak — baik posko lokal terdekat, faskes darurat, maupun korban bencana luar daerah lengkap dengan kontak PIC satgas dan petunjuk kargo ekspedisi.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-anywhere-action"
                  onClick={() => {
                    setDonationTargetItem(null)
                    setDonationModalOpen(true)
                  }}
                >
                  <Plus size={15} />
                  <span>+ Salurkan Bantuan Baru (Pilih Sasaran Bebas)</span>
                </button>
              </div>

              {/* BAR FILTER RADIUS JARAK */}
              <div className="logistics-radius-filter-bar">
                <span className="radius-filter-lbl">Radius Jarak:</span>
                <button
                  type="button"
                  className={`btn-radius-pill ${logisticsRadiusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setLogisticsRadiusFilter('all')}
                >
                  Semua Jarak ({enrichedLogistikList.length})
                </button>
                <button
                  type="button"
                  className={`btn-radius-pill pill-near ${logisticsRadiusFilter === 'dekat' ? 'active' : ''}`}
                  onClick={() => setLogisticsRadiusFilter('dekat')}
                >
                  🟢 Sekitar (&lt;25 km) ({enrichedLogistikList.filter((i) => i.jarakKm !== null && i.jarakKm <= 25).length})
                </button>
                <button
                  type="button"
                  className={`btn-radius-pill pill-mid ${logisticsRadiusFilter === 'regional' ? 'active' : ''}`}
                  onClick={() => setLogisticsRadiusFilter('regional')}
                >
                  🟡 Regional (25-150 km) ({enrichedLogistikList.filter((i) => i.jarakKm !== null && i.jarakKm > 25 && i.jarakKm <= 150).length})
                </button>
                <button
                  type="button"
                  className={`btn-radius-pill pill-far ${logisticsRadiusFilter === 'jauh' ? 'active' : ''}`}
                  onClick={() => setLogisticsRadiusFilter('jauh')}
                >
                  ✈️ Keluar Daerah (&gt;150 km) ({enrichedLogistikList.filter((i) => i.isKeluarDaerah || (i.jarakKm !== null && i.jarakKm > 150)).length})
                </button>
              </div>

              {displayedLogistics.length === 0 ? (
                <div className="empty-results-card" style={{ margin: '20px 0' }}>
                  <Package size={36} className="empty-icon-lg" />
                  <h4>Tidak Ada Kebutuhan Logistik untuk Radius Ini</h4>
                  <p>Coba pilih opsi 'Semua Jarak' atau salurkan bantuan kustom langsung ke posko tujuan.</p>
                  <button className="btn-switch-to-match" onClick={() => setLogisticsRadiusFilter('all')}>
                    Tampilkan Semua Kebutuhan
                  </button>
                </div>
              ) : (
                <div className="logistics-vibrant-grid">
                  {displayedLogistics.map((item) => {
                    const pct = Math.min(100, Math.round((item.terkumpul / item.target) * 100))
                    return (
                      <div key={item.id} className="logistics-vibrant-card">
                        <div className="logistics-card-top">
                          <span className="logistics-cat-badge">{item.kategori}</span>
                          <span className={`logistics-urgency-badge ${item.urgensi}`}>
                            Urgensi {item.urgensi.toUpperCase()}
                          </span>
                        </div>

                        {/* Indikator Lokasi & Radius Jarak */}
                        <div className="logistics-dest-meta-row">
                          <span className="logistics-loc-pin">
                            <MapPin size={12} className="text-emerald" />
                            {item.lokasiTujuan || item.wilayah || 'Posko Pengungsian'}
                          </span>
                          {item.jarakKm !== null && (
                            <span className={`logistics-dist-pill ${item.jarakKm <= 25 ? 'near' : item.jarakKm <= 150 ? 'mid' : 'far'}`}>
                              {item.jarakKm <= 25 ? '🟢 ' : item.jarakKm <= 150 ? '🟡 ' : '✈️ '}
                              ~{item.jarakKm} km {item.jarakKm <= 25 ? '(Sekitar)' : item.jarakKm <= 150 ? '(Regional)' : '(Keluar Daerah)'}
                            </span>
                          )}
                        </div>

                        {item.picNama && (
                          <div className="logistics-pic-chip">
                            <span>👤 PIC: <strong>{item.picNama}</strong> ({item.picKontak || '-'})</span>
                          </div>
                        )}

                        <h3 className="logistics-item-name">{item.nama}</h3>
                        <p className="logistics-item-desc">{item.keterangan}</p>

                        <div className="logistics-meter-box">
                          <div className="meter-label-row">
                            <span>Progres Pengumpulan:</span>
                            <strong>{pct}% Terkumpul</strong>
                          </div>
                          <div className="meter-track-bar">
                            <div
                              className={`meter-fill-bar ${pct >= 100 ? 'fill-green' : item.urgensi === 'kritis' ? 'fill-red' : 'fill-blue'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="meter-stats-row">
                            <span>Terkumpul: <strong>{item.terkumpul.toLocaleString('id-ID')}</strong> {item.satuan}</span>
                            <span>Target: {item.target.toLocaleString('id-ID')} {item.satuan}</span>
                          </div>
                          {item.menungguVerifikasi && item.menungguVerifikasi.length > 0 && (
                            <div className="logistics-pending-badge" title="Pengajuan bantuan sedang diverifikasi oleh petugas posko/BPBD">
                              <Clock size={12} />
                              <span>
                                {item.menungguVerifikasi.reduce((acc, d) => acc + (Number(d.jumlah) || 0), 0)} {item.satuan} menunggu verifikasi BPBD
                              </span>
                            </div>
                          )}
                        </div>

                        <button
                          className="btn-donate-logistics-action"
                          onClick={() => {
                            setDonationTargetItem(item)
                            setDonationModalOpen(true)
                          }}
                        >
                          {item.isKeluarDaerah ? '📦 Kirim Bantuan / Ekspedisi' : 'Salurkan Bantuan Barang Ini'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            /* RIWAYAT DONASI SAYA */
            <div className="my-donations-wrapper">
              <div className="history-auth-notice-card">
                <div className="notice-icon-circle">
                  <HeartHandshake size={22} />
                </div>
                <div className="notice-content">
                  <div className="notice-title-row">
                    <strong>Riwayat Donasi Logistik Anda</strong>
                    <span className="badge-device-sync">
                      <Smartphone size={13} /> Tersimpan di Perangkat Ini
                    </span>
                  </div>
                  <p>
                    Catatan penyaluran bantuan barang dan sembako yang Anda kirimkan otomatis tersimpan di peramban ini tanpa perlu mendaftar akun. Terima kasih atas kepedulian gotong royong Anda!
                  </p>
                </div>
              </div>

              <div className="my-donations-header-row">
                <div>
                  <h3>Donasi yang Anda Salurkan ({myDonations.length})</h3>
                  <p>Daftar pasokan barang dan logistik yang Anda berikan ke posko pengungsian.</p>
                </div>
                <button
                  type="button"
                  className="btn-create-new-donation"
                  onClick={() => {
                    setDonationTargetItem(null)
                    setDonationModalOpen(true)
                  }}
                >
                  <Plus size={15} />
                  <span>Salurkan Donasi Baru (Bebas Sasaran)</span>
                </button>
              </div>

              {myDonations.length === 0 ? (
                <div className="empty-results-card">
                  <Package size={40} className="empty-icon-lg" />
                  <h4>Belum Ada Riwayat Donasi</h4>
                  <p>Pilih posko yang membutuhkan bantuan sembako, selimut, atau obat-obatan untuk mulai menyalurkan bantuan.</p>
                  <button className="btn-switch-to-match" onClick={() => setLogisticsSubTab('katalog')}>
                    📦 Buka Katalog Kebutuhan Posko
                  </button>
                </div>
              ) : (
                <div className="my-donations-grid">
                  {myDonations.map((don) => (
                    <div key={don.id} className="my-donation-card">
                      <div className="my-donation-card-header">
                        <div className="donation-receipt-cluster">
                          <span className="donation-receipt-badge">{don.id}</span>
                          <h4 className="my-donation-item-title">{don.itemNama}</h4>
                        </div>
                        {don.status?.toLowerCase().includes('menunggu') ? (
                          <span className="donation-status-pending">
                            <Clock size={13} /> Menunggu Verifikasi BPBD
                          </span>
                        ) : don.status?.toLowerCase().includes('tolak') || don.status?.toLowerCase().includes('batal') ? (
                          <span className="donation-status-rejected">
                            <XCircle size={13} /> {don.status}
                          </span>
                        ) : (
                          <span className="donation-status-verified">
                            <CheckCircle size={13} /> {don.status || 'Terverifikasi BPBD'}
                          </span>
                        )}
                      </div>

                      {don.status?.toLowerCase().includes('menunggu') && (
                        <div className="my-donation-pending-callout">
                          ⏳ Bantuan dalam proses verifikasi fisik oleh petugas BPBD. Total bantuan resmi posko baru bertambah setelah disahkan.
                        </div>
                      )}

                      <div className="my-donation-amount-badge">
                        <span className="amount-number">{don.jumlah}</span>
                        <span className="amount-unit">{don.satuan}</span>
                        <span className="amount-kategori">({don.kategori})</span>
                      </div>

                      <div className="my-donation-meta-box">
                        <div className="meta-row">
                          <span className="meta-lbl">🏢 Sasaran Penerima:</span>
                          <strong className="meta-val">{don.penerimaNama || don.lokasiTujuan || 'Posko Pengungsian Balai Desa'}</strong>
                        </div>
                        {don.jarakKm !== undefined && don.jarakKm !== null && (
                          <div className="meta-row">
                            <span className="meta-lbl">📍 Radius Jarak:</span>
                            <span className="meta-val">
                              ~{don.jarakKm} km {don.isKeluarDaerah ? '(Keluar Daerah / Lintas Wilayah)' : '(Sekitar Anda)'}
                            </span>
                          </div>
                        )}
                        <div className="meta-row">
                          <span className="meta-lbl">👤 PIC Penerima:</span>
                          <span className="meta-val">{don.picNama || don.koordinatorPosko || 'Satgas Posko BPBD'} {don.picKontak ? `(${don.picKontak})` : ''}</span>
                        </div>
                        {don.ekspedisi && (
                          <div className="meta-row">
                            <span className="meta-lbl">🚚 Ekspedisi & Resi:</span>
                            <span className="meta-val">
                              <strong>{don.ekspedisi}</strong>
                              {don.noResi ? ` (No. Resi: ${don.noResi})` : ''}
                            </span>
                          </div>
                        )}
                        <div className="meta-row">
                          <span className="meta-lbl">🕒 Waktu Penyaluran:</span>
                          <span className="meta-val">{new Date(don.waktu || Date.now()).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                      </div>

                      {don.picKontak && (
                        <div className="my-donation-quick-contact-row">
                          <a
                            href={`tel:${String(don.picKontak).replace(/[^0-9]/g, '')}`}
                            className="btn-my-don-contact"
                            title="Hubungi PIC Posko Tujuan"
                          >
                            <Phone size={12} /> Hubungi PIC Posko ({don.picNama || 'Satgas'})
                          </a>
                        </div>
                      )}

                      {/* STEPPER LACAK STATUS PENGIRIMAN BANTUAN */}
                      {(() => {
                        const currentStep = getDonationStepIndex(don.statusTahap, don.status)
                        return (
                          <div className="donation-stepper-box">
                            <div className="stepper-box-header">
                              <span className="stepper-hdr-label">
                                <Truck size={13} color="#0284c7" /> Progres Pengiriman Logistik:
                              </span>
                              <button
                                type="button"
                                className="btn-open-tracking-mini"
                                onClick={() => setTrackingDonationTarget(don)}
                                title="Buka riwayat audit perjalanan donasi"
                              >
                                🔍 Lacak Status
                              </button>
                            </div>

                            <div className="donation-stepper-track-wrap">
                              <div
                                className="stepper-track-line-progress"
                                style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
                              />
                              <div className="stepper-track-line-base" />

                              {[
                                { step: 1, label: 'Diajukan', code: 'diajukan' },
                                { step: 2, label: 'Dikirim', code: 'dalam_perjalanan' },
                                { step: 3, label: 'Tiba Posko', code: 'tiba_di_posko' },
                                { step: 4, label: 'Tersalurkan', code: 'tersalurkan' },
                              ].map((s) => {
                                const isDone = currentStep > s.step
                                const isCurrent = currentStep === s.step
                                return (
                                  <div
                                    key={s.step}
                                    className={`stepper-node-item ${isDone ? 'is-done' : isCurrent ? 'is-active' : 'is-pending'
                                      }`}
                                  >
                                    <div className="stepper-circle-node">
                                      {isDone ? <Check size={11} strokeWidth={3} /> : s.step}
                                    </div>
                                    <span className="stepper-title-sub">{s.label}</span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })()}

                      {/* LAMPIRAN BUKTI FISIK SERAH TERIMA WAJIB */}
                      {don.fotoBukti ? (
                        <div className="donation-verified-proof-card">
                          <div
                            className="proof-thumb-container"
                            onClick={() => setSelectedProofPhoto(don)}
                            title="Klik untuk memperbesar foto bukti serah terima"
                          >
                            <img
                              src={don.fotoBukti}
                              alt="Bukti Serah Terima Fisik"
                              className="proof-img-thumb"
                            />
                            <span className="proof-zoom-badge">
                              <Eye size={11} /> Perbesar
                            </span>
                          </div>
                          <div className="proof-details-wrap">
                            <div className="proof-verified-pill">
                              <ShieldCheck size={13} /> BUKTI FISIK DISAHKAN BPBD
                            </div>
                            <p className="proof-note-text">
                              {don.catatanSerahTerima ||
                                'Barang bantuan fisik telah diperiksa dan disahkan masuk stok posko.'}
                            </p>
                            <div className="proof-meta-timestamp">
                              <span>
                                Oleh: <strong>{don.petugasVerifikasi || don.koordinatorPosko || 'Satgas Posko BPBD'}</strong>
                              </span>
                              {don.diverifikasiPada && (
                                <span>
                                  • {new Date(don.diverifikasiPada).toLocaleDateString('id-ID', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}{' '}
                                  {new Date(don.diverifikasiPada).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}{' '}
                                  WIB
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        don.statusTahap !== 'tersalurkan' && (
                          <div className="proof-mandatory-banner">
                            <Camera size={14} color="#0284c7" />
                            <span>
                              <strong>Wajib Foto Bukti:</strong> Petugas BPBD wajib melampirkan foto serah terima fisik barang saat bantuan tiba di posko sebelum dapat disahkan.
                            </span>
                          </div>
                        )
                      )}

                      {/* ACTION BUTTONS */}
                      <div className="my-donation-cta-group">
                        <button
                          type="button"
                          className="btn-track-full-timeline"
                          onClick={() => setTrackingDonationTarget(don)}
                        >
                          <Truck size={14} /> Lacak Riwayat Pengiriman & Posko
                        </button>
                        {don.fotoBukti && (
                          <button
                            type="button"
                            className="btn-quick-view-photo"
                            onClick={() => setSelectedProofPhoto(don)}
                            title="Lihat foto bukti fisik serah terima"
                          >
                            <Camera size={14} /> Bukti Foto
                          </button>
                        )}
                      </div>

                      <div className="my-donation-card-footer">
                        <span className="donor-name-tag">Atas Nama: {don.namaDonatur || 'Warga Peduli (Perangkat Ini)'}</span>
                        <span className="receipt-digital-tag">✓ Tanda Terima Digital</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'darurat' && (
        <div className="citizen-tab-pane">
          <div className="tab-banner-header">
            <div>
              <h2>📞 Panggilan Darurat & Nomor Bantuan Bebas Pulsa</h2>
              <p>Simpan atau klik nomor di bawah ini untuk menghubungi instansi penolong saat situasi darurat.</p>
            </div>
          </div>

          <div className="hotlines-vibrant-grid">
            {hotlines.map((h, idx) => (
              <div key={idx} className="hotline-vibrant-card" style={{ borderTop: `5px solid ${h.btnBg}` }}>
                <div className="hotline-top-strip">
                  <span className="hotline-tag-label">{h.tag}</span>
                </div>
                <h3 className="hotline-name-title">{h.name}</h3>
                <div className="hotline-number-display">{h.number}</div>
                <p className="hotline-desc-text">{h.desc}</p>
                <a
                  href={`tel:${h.number.replace(/[^0-9]/g, '')}`}
                  className="btn-call-hotline-vibrant"
                  style={{ background: h.btnBg }}
                >
                  📞 Panggil Sekarang ({h.number})
                </a>
              </div>
            ))}
          </div>

          <div className="clean-white-card">
            <h3 className="section-subtitle-clean">🛡️ Panduan Singkat Keselamatan Bencana</h3>
            <div className="tips-vibrant-row">
              <div className="tip-vibrant-box border-blue">
                <span className="tip-icon">🌊</span>
                <h4>Saat Terjadi Banjir</h4>
                <p>Segera matikan saklar MCB listrik rumah, amankan surat berharga ke dalam kantong plastik kedap air, dan segera menuju titik evakuasi sebelum air makin tinggi.</p>
              </div>
              <div className="tip-vibrant-box border-purple">
                <span className="tip-icon">🏚️</span>
                <h4>Saat Terjadi Gempa Bumi</h4>
                <p>Drop, Cover, Hold On! Berlindung di bawah meja kokoh, lindungi kepala dan leher. Setelah guncangan mereda, keluar rumah menuju lapangan terbuka lewat tangga darurat.</p>
              </div>
              <div className="tip-vibrant-box border-orange">
                <span className="tip-icon">⛰️</span>
                <h4>Tanda Ancaman Longsor</h4>
                <p>Waspadai suara gemuruh misterius, retakan baru di lantai/dinding tanah, atau air sumur yang mendadak keruh setelah hujan deras. Segera mengungsi.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'keluarga' && (
        <div className="citizen-tab-pane">
          <FamilySearchWarga initialRegion={activeRegionFilter} />
        </div>
      )}

      {/* MOBILE BOTTOM APP BAR (KHUSUS PENGGUNA HP / MOBILE VIEWPORT) */}
      <nav className="citizen-mobile-bottom-bar" aria-label="Navigasi Bawah Ponsel">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'beranda' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('beranda')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          aria-label="Beranda"
        >
          <Home size={19} />
          <span>Beranda</span>
          {activeTab === 'beranda' && <span className="mobile-active-dot" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'cuaca' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('cuaca')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          aria-label="Radar Cuaca BMKG"
        >
          <Radio size={19} />
          <span>Cuaca</span>
          {activeTab === 'cuaca' && <span className="mobile-active-dot" />}
        </button>

        {/* TOMBOL LAPOR TENGAH UTAMA DENGAN GLOW DARURAT (EXACT CENTER) */}
        <button
          type="button"
          className="mobile-nav-item mobile-nav-center-lapor"
          onClick={() => setShowForm(true)}
          aria-label="Laporkan Kejadian Bencana"
          title="Laporkan Kejadian Bencana Darurat Sekarang"
        >
          <div className="center-lapor-circle">
            <span className="center-lapor-pulse" />
            <AlertTriangle size={23} />
          </div>
          <span className="center-lapor-label">LAPOR</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'peta' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('peta')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          aria-label="Peta & Posko"
        >
          <MapIcon size={19} />
          <span>Peta</span>
          {activeTab === 'peta' && <span className="mobile-active-dot" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'keluarga' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('keluarga')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          aria-label="Temukan Keluarga"
        >
          <Users size={19} />
          <span>Keluarga</span>
          {activeTab === 'keluarga' && <span className="mobile-active-dot" />}
        </button>
      </nav>

      {/* MODAL LACAK DETAIL PENGIRIMAN & TIMELINE DONASI */}
      {trackingDonationTarget && (() => {
        const don = trackingDonationTarget
        const currentStep = getDonationStepIndex(don.statusTahap, don.status)
        const timelineList = buildTimeline(don)

        return (
          <div
            className="modal-backdrop"
            onClick={() => setTrackingDonationTarget(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="tracking-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="tracking-modal-header">
                <div className="tracking-hdr-title-cluster">
                  <div className="tracking-hdr-icon-box">
                    <Truck size={20} color="#0284c7" />
                  </div>
                  <div>
                    <h3 className="tracking-hdr-title">Lacak Status Pengiriman Bantuan</h3>
                    <div className="tracking-hdr-subtitle">
                      <span className="tracking-id-tag">{don.id}</span>
                      <span>• {don.itemNama} ({don.jumlah} {don.satuan})</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close-tracking-modal"
                  onClick={() => setTrackingDonationTarget(null)}
                  aria-label="Tutup"
                >
                  ×
                </button>
              </div>

              {/* Status Banner */}
              <div className="tracking-summary-banner">
                <div className="tracking-sum-item">
                  <span className="ts-label">🏢 Posko Penerima:</span>
                  <strong className="ts-val">{don.penerimaNama || don.lokasiTujuan}</strong>
                </div>
                {don.jarakKm !== undefined && don.jarakKm !== null && (
                  <div className="tracking-sum-item">
                    <span className="ts-label">📍 Jarak Radius:</span>
                    <span className="ts-val">~{don.jarakKm} km {don.isKeluarDaerah ? '(Lintas Wilayah)' : '(Sekitar Anda)'}</span>
                  </div>
                )}
                <div className="tracking-sum-item">
                  <span className="ts-label">👤 PIC Posko:</span>
                  <span className="ts-val">{don.picNama || don.koordinatorPosko || 'Satgas Posko BPBD'} {don.picKontak ? `(${don.picKontak})` : ''}</span>
                </div>
                {don.ekspedisi && (
                  <div className="tracking-sum-item">
                    <span className="ts-label">🚚 Ekspedisi / Resi:</span>
                    <span className="ts-val"><strong>{don.ekspedisi}</strong> {don.noResi ? `(Resi: ${don.noResi})` : ''}</span>
                  </div>
                )}
              </div>

              {/* Stepper Progres */}
              <div className="tracking-modal-stepper-wrap">
                <div
                  className="tracking-stepper-fill"
                  style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
                />
                <div className="tracking-stepper-base" />
                {[
                  { step: 1, label: 'Diajukan', desc: 'Manifes Posko' },
                  { step: 2, label: 'Dikirim', desc: 'Dalam Perjalanan' },
                  { step: 3, label: 'Tiba Posko', desc: 'Pemeriksaan Fisik' },
                  { step: 4, label: 'Tersalurkan', desc: 'Disahkan BPBD & Foto Bukti' },
                ].map((s) => {
                  const isDone = currentStep > s.step
                  const isCurrent = currentStep === s.step
                  return (
                    <div
                      key={s.step}
                      className={`t-stepper-item ${isDone ? 'is-done' : isCurrent ? 'is-active' : 'is-pending'}`}
                    >
                      <div className="t-stepper-circle">
                        {isDone ? <Check size={12} strokeWidth={3} /> : s.step}
                      </div>
                      <span className="t-stepper-label">{s.label}</span>
                      <span className="t-stepper-subdesc">{s.desc}</span>
                    </div>
                  )
                })}
              </div>

              {/* Kronologi Detail / Vertical Timeline */}
              <div className="tracking-timeline-section">
                <h4 className="tracking-sec-title">
                  <Clock size={15} color="#0284c7" /> Kronologi Riwayat Penyaluran Bantuan
                </h4>
                <div className="tracking-v-timeline">
                  {timelineList.map((item, idx) => (
                    <div key={idx} className="v-timeline-node">
                      <div className="v-timeline-dot-col">
                        <div className="v-dot-circle" />
                        {idx !== timelineList.length - 1 && <div className="v-dot-line" />}
                      </div>
                      <div className="v-timeline-content-col">
                        <div className="v-time-header">
                          <span className="v-stage-title">{item.judul}</span>
                          <span className="v-timestamp">
                            {item.waktu ? new Date(item.waktu).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + ' WIB' : 'Tercatat'}
                          </span>
                        </div>
                        <p className="v-stage-notes">{item.catatan}</p>

                        {/* If this node has photo proof */}
                        {item.fotoBukti && (
                          <div className="v-timeline-proof-box">
                            <div
                              className="v-proof-img-wrap"
                              onClick={() => {
                                setSelectedProofPhoto({
                                  ...don,
                                  fotoBukti: item.fotoBukti,
                                  catatanSerahTerima: item.catatan,
                                })
                              }}
                            >
                              <img src={item.fotoBukti} alt="Bukti Serah Terima" />
                              <span className="v-proof-zoom-label">
                                <Eye size={12} /> Buka Foto Bukti
                              </span>
                            </div>
                            <div className="v-proof-caption">
                              <span className="v-proof-tag">📷 BUKTI SERAH TERIMA FISIK BPBD</span>
                              <p>Foto resmi dokumentasi penerimaan barang di posko logistik.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="tracking-modal-footer">
                {don.picKontak && (
                  <a
                    href={`tel:${String(don.picKontak).replace(/[^0-9]/g, '')}`}
                    className="btn-track-call-pic"
                  >
                    <Phone size={14} /> Hubungi PIC ({don.picNama || 'Posko'})
                  </a>
                )}
                <button
                  type="button"
                  className="btn-track-close"
                  onClick={() => setTrackingDonationTarget(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* MODAL LIGHTBOX FOTO BUKTI SERAH TERIMA FISIK */}
      {selectedProofPhoto && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedProofPhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="photo-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="photo-lightbox-header">
              <div className="pl-header-title">
                <ShieldCheck size={18} color="#16a34a" />
                <div>
                  <h4>Bukti Serah Terima Fisik Bantuan Resmi</h4>
                  <span>ID Bantuan: <strong>{selectedProofPhoto.id}</strong></span>
                </div>
              </div>
              <button
                type="button"
                className="btn-close-lightbox"
                onClick={() => setSelectedProofPhoto(null)}
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <div className="photo-lightbox-image-box">
              <img
                src={selectedProofPhoto.fotoBukti}
                alt="Dokumentasi Serah Terima Bantuan"
                className="lightbox-main-img"
              />
              <div className="photo-stamp-badge">
                <CheckCircle2 size={15} /> TERVERIFIKASI FISIK OLEH BPBD
              </div>
            </div>

            <div className="photo-lightbox-meta">
              <div className="pl-meta-row">
                <span className="pl-lbl">Barang Bantuan:</span>
                <strong>{selectedProofPhoto.jumlah} {selectedProofPhoto.satuan} - {selectedProofPhoto.itemNama}</strong>
              </div>
              <div className="pl-meta-row">
                <span className="pl-lbl">Posko / Penerima:</span>
                <span>{selectedProofPhoto.penerimaNama || selectedProofPhoto.lokasiTujuan}</span>
              </div>
              <div className="pl-meta-row">
                <span className="pl-lbl">Petugas Pengesah:</span>
                <span>{selectedProofPhoto.petugasVerifikasi || selectedProofPhoto.koordinatorPosko || 'Satgas Pusdalops BPBD'}</span>
              </div>
              {selectedProofPhoto.diverifikasiPada && (
                <div className="pl-meta-row">
                  <span className="pl-lbl">Waktu Pengesahan:</span>
                  <span>{new Date(selectedProofPhoto.diverifikasiPada).toLocaleString('id-ID')} WIB</span>
                </div>
              )}
              <div className="pl-meta-notes">
                <span className="pl-lbl">Catatan Verifikasi:</span>
                <p>{selectedProofPhoto.catatanSerahTerima || 'Barang bantuan fisik telah diterima, diperiksa kelayakan fisiknya, dan resmi disalurkan kepada pengungsi di posko.'}</p>
              </div>
            </div>

            <div className="photo-lightbox-footer">
              <button
                type="button"
                className="btn-close-lightbox-action"
                onClick={() => setSelectedProofPhoto(null)}
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI SAKSI MATA LAPANGAN (IDE 8) */}
      <SaksiVerifikasiModal
        isOpen={witnessModalOpen}
        onClose={() => setWitnessModalOpen(false)}
        targetLaporan={witnessTargetReport}
        mode={witnessMode}
        onSubmitVerification={(id, tipe, meta) => {
          if (validasiKomunitas) {
            validasiKomunitas(id, tipe, meta)
          }
        }}
      />
    </div>
  )
}
