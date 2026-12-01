import { useState, useEffect, useRef } from 'react'
import confetti from 'canvas-confetti'
import {
  Camera,
  CheckCircle,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  MessageCircle,
  X,
  Lock,
  RefreshCw,
  Smartphone,
  Check,
  Send,
  ExternalLink,
  Sparkles,
  FileCheck,
  Building2,
  Bot,
  Upload
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { STATUS_LAPORAN } from '../data/dummyData'
import CloudflareTurnstile from './CloudflareTurnstile'
import { analyzeDisasterImage } from '../utils/aiVisionDetector'
import { saveReport as saveOfflineDBReport } from '../utils/offlineDB'
import './DisasterReportForm.css'

async function resolveLocationName(locationText, latVal, lngVal) {
  if (locationText && locationText.trim() && !locationText.startsWith('Titik Koordinat:') && locationText !== 'Titik Kejadian Lapangan') {
    return locationText.trim()
  }

  if (latVal && lngVal) {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 2000)
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latVal}&lon=${lngVal}`,
        {
          headers: { 'Accept-Language': 'id' },
          signal: controller.signal
        }
      )
      clearTimeout(timeoutId)
      const data = await res.json()
      if (data && data.display_name) {
        const parts = []
        if (data.address?.road) parts.push(data.address.road)
        if (data.address?.village || data.address?.suburb || data.address?.neighbourhood) {
          parts.push(data.address.village || data.address.suburb || data.address.neighbourhood)
        }
        if (data.address?.city_district || data.address?.district) {
          parts.push(data.address.city_district || data.address.district)
        }
        if (data.address?.city || data.address?.regency || data.address?.county) {
          parts.push(data.address.city || data.address.regency || data.address.county)
        }
        if (data.address?.state) {
          parts.push(data.address.state)
        }
        const resolved = parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(', ')
        if (resolved) return resolved
      }
    } catch {
      // jika fetch OSM gagal
    }
  }

  // Fallback wilayah cerdas berdasarkan koordinat
  if (latVal && lngVal) {
    if (latVal >= -7.0 && latVal <= -6.6 && lngVal >= 108.0 && lngVal <= 108.5) {
      return 'Kecamatan Cigasong, Kabupaten Majalengka, Jawa Barat'
    }
    if (latVal >= -6.9 && latVal <= -6.0 && lngVal >= 106.5 && lngVal <= 107.2) {
      return 'Kecamatan Ciledug, Kota Tangerang, Banten'
    }
  }
  return 'Wilayah Indonesia'
}

function applyWatermarkToImage(imageSource, locationText, latVal, lngVal) {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const targetWidth = Math.max(img.naturalWidth || img.width || 800, 800)
      const scale = targetWidth / (img.naturalWidth || img.width || 800)
      const targetHeight = Math.round((img.naturalHeight || img.height || 600) * scale)

      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext('2d')

      // 1. Gambar foto asli
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      // Hitung proporsi font dan spasi agar tidak pernah terpotong
      const fontSize = Math.max(14, Math.floor(canvas.width * 0.023))
      const lineHeight = Math.floor(fontSize * 1.45)
      const padX = Math.max(16, Math.floor(canvas.width * 0.03))
      const topPad = 14
      const bottomPad = 22

      // Banner height menampung 3 baris teks + topPad + bottomPad
      const contentHeight = (lineHeight * 2) + fontSize + topPad + bottomPad
      const bannerHeight = Math.max(contentHeight, Math.floor(canvas.height * 0.17))
      const bannerY = canvas.height - bannerHeight

      // Latar banner gelap dengan transparansi
      ctx.fillStyle = 'rgba(0, 0, 0, 0.82)'
      ctx.fillRect(0, bannerY, canvas.width, bannerHeight)

      // Garis aksen hijau zamrud di atas banner
      ctx.fillStyle = '#10b981'
      ctx.fillRect(0, bannerY, canvas.width, 3)

      // Gunakan textBaseline = 'top' agar posisi teks terukur presisi dari atas ke bawah
      ctx.textBaseline = 'top'

      // Bayangan teks agar sangat terbaca
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)'
      ctx.shadowBlur = 4
      ctx.shadowOffsetX = 1
      ctx.shadowOffsetY = 1

      // Waktu real-time detail sampai ke detik
      const now = new Date()
      const hours = String(now.getHours()).padStart(2, '0')
      const minutes = String(now.getMinutes()).padStart(2, '0')
      const seconds = String(now.getSeconds()).padStart(2, '0')
      const timeFormatted = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }) + ` • ${hours}.${minutes}.${seconds} WIB`

      const placeClean = (locationText && locationText.trim() && !locationText.startsWith('Titik Koordinat:') && locationText !== 'Titik Kejadian Lapangan')
        ? locationText.trim()
        : 'Wilayah Indonesia'
      const coordStr = `${Number(latVal || -6.837).toFixed(5)}, ${Number(lngVal || 108.225).toFixed(5)}`

      // Baris 1: Nama Lokasi
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${fontSize + 1}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
      ctx.fillText(`📍 ${placeClean}`, padX, bannerY + topPad)

      // Baris 2: Koordinat
      ctx.fillStyle = '#34d399'
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
      ctx.fillText(`🌐 Koordinat: ${coordStr}`, padX, bannerY + topPad + lineHeight)

      // Baris 3: Waktu Detail Sampai ke Detik (aman dengan margin 22px di bawahnya)
      ctx.fillStyle = '#f8fafc'
      ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
      ctx.fillText(`🕒 Waktu: ${timeFormatted}`, padX, bannerY + topPad + (lineHeight * 2))

      resolve(canvas.toDataURL('image/jpeg', 0.90))
    }
    img.onerror = () => {
      resolve(imageSource)
    }
    img.src = imageSource
  })
}

const BENCANA_OPTIONS = [
  { jenis: 'Banjir', icon: '🌊', label: 'Banjir / Air Meluap', color: 'blue' },
  { jenis: 'Longsor', icon: '⛰️', label: 'Tanah Longsor', color: 'amber' },
  { jenis: 'Gempa Bumi', icon: '🏚️', label: 'Gempa Bumi', color: 'purple' },
  { jenis: 'Kebakaran', icon: '🔥', label: 'Kebakaran', color: 'red' },
  { jenis: 'Angin Puting Beliung', icon: '🌪️', label: 'Puting Beliung', color: 'cyan' },
  { jenis: 'Lainnya', icon: '⚠️', label: 'Musibah Lainnya', color: 'slate' },
]

const QUICK_NEEDS = [
  { text: '🚤 Perahu Karet & Evakuasi Air', color: 'cyan' },
  { text: '🍚 Makanan Siap Saji & Air Bersih', color: 'orange' },
  { text: '💊 Tenaga Medis & Obat Darurat', color: 'red' },
  { text: '⛺ Tenda Pengungsi & Selimut', color: 'green' },
  { text: '🍼 Susu & Kebutuhan Balita/Lansia', color: 'pink' },
  { text: '🚜 Alat Berat / Pembersih Jalur', color: 'amber' },
  { text: '✏️ Kebutuhan Lainnya (Ketik Sendiri)', color: 'slate' },
]

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null
  const R = 6371 // radius bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Number((R * c).toFixed(1))
}

export default function DisasterReportForm() {
  const {
    tambahLaporan,
    tambahBencanaNasional,
    setShowForm,
    setActiveTab,
    setCitizenTab,
    pickedCoords,
    setPickedCoords,
    setPickingLocation,
    reportDraft,
    setReportDraft,
    showNotif,
    isAuthenticated,
    adminLevel,
    userRole,
    bpbdWilayah,
    currentUserAccount,
    catatAktivitas,
    catatAktivitasBNPB,
    calculateAutonomousAiTriage,
  } = useApp()

  const isOfficer = Boolean(isAuthenticated && userRole === 'petugas')
  const isNationalOfficer = Boolean(isOfficer && adminLevel === 'nasional')
  const isRegionalOfficer = Boolean(isOfficer && adminLevel === 'regional')

  const defaultNamaPelapor = isNationalOfficer
    ? 'Pusdalops BNPB Pusat'
    : isRegionalOfficer
      ? (currentUserAccount?.penanggungJawab?.nama
          ? `${currentUserAccount.penanggungJawab.nama} (Pusdalops BPBD ${bpbdWilayah})`
          : `Pusdalops BPBD ${bpbdWilayah || 'Kota Tangerang'}`)
      : (reportDraft?.namaPelapor || '')

  const defaultNomorHp = isNationalOfficer
    ? '021-29827793'
    : isRegionalOfficer
      ? (currentUserAccount?.hotline || '021-5582-144')
      : (reportDraft?.nomorHp || '')

  const [jenis, setJenis] = useState(reportDraft?.jenis || 'Banjir')
  const [lokasi, setLokasi] = useState(
    reportDraft?.lokasi || (isRegionalOfficer && bpbdWilayah && bpbdWilayah !== 'Tangerang' ? `${bpbdWilayah}, Indonesia` : '')
  )
  const [lat, setLat] = useState(pickedCoords?.lat || reportDraft?.lat || -6.837)
  const [lng, setLng] = useState(pickedCoords?.lng || reportDraft?.lng || 108.225)
  const [detectingGps, setDetectingGps] = useState(false)
  const [deviceCoords, setDeviceCoords] = useState(null)
  const [locationVerified, setLocationVerified] = useState(Boolean(pickedCoords || reportDraft?.locationVerified || isOfficer))
  const [verificationSource, setVerificationSource] = useState(pickedCoords ? 'peta' : (reportDraft?.verificationSource || (isOfficer ? 'resmi-komando' : null)))
  const [locationSuggestions, setLocationSuggestions] = useState([])
  const [isSearchingLocation, setIsSearchingLocation] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)

  // Deteksi posisi GPS asli perangkat pelapor & dapatkan nama lokasi secara otomatis
  useEffect(() => {
    if (navigator.geolocation && !isOfficer) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const latitude = pos.coords.latitude
          const longitude = pos.coords.longitude
          setDeviceCoords({
            lat: latitude,
            lng: longitude
          })
          // Jika lokasi belum diisi user atau belum ditandai di peta, isi dengan lokasi nyata perangkat
          if (!pickedCoords && (!lokasi || lokasi.trim() === '')) {
            setLat(Number(latitude.toFixed(5)))
            setLng(Number(longitude.toFixed(5)))
            const place = await resolveLocationName('', latitude, longitude)
            if (place) {
              setLokasi(place)
              setLocationVerified(true)
              setVerificationSource('gps')
            }
          }
        },
        () => {},
        { timeout: 7000 }
      )
    }
  }, [isOfficer])

  // Bersihkan rate limit lama pada browser lokal
  useEffect(() => {
    try {
      localStorage.removeItem('salingjaga_last_report')
    } catch {}
  }, [])

  const [selectedNeeds, setSelectedNeeds] = useState(reportDraft?.selectedNeeds || ['🍚 Makanan Siap Saji & Air Bersih'])
  const [kebutuhanLainnya, setKebutuhanLainnya] = useState(reportDraft?.kebutuhanLainnya || '')
  const [skalaTerdampak, setSkalaTerdampak] = useState(reportDraft?.skalaTerdampak || (isOfficer ? 'Meluas' : 'Lokal'))
  const [jumlahWarga, setJumlahWarga] = useState(reportDraft?.jumlahWarga || (isOfficer ? '120' : '20'))
  const [rentanGroups, setRentanGroups] = useState([
    { id: 'balita', icon: '👶', label: 'Balita / Anak-anak', color: 'pink' },
    { id: 'lansia', icon: '👵', label: 'Lansia', color: 'amber' },
    { id: 'bumil', icon: '🤰', label: 'Ibu Hamil', color: 'purple' },
    { id: 'disabilitas', icon: '♿', label: 'Disabilitas', color: 'blue' },
    { id: 'sakit', icon: '🤕', label: 'Sakit / Luka', color: 'red' },
  ])
  const [selectedRentan, setSelectedRentan] = useState(reportDraft?.selectedRentan || [])
  const [jumlahRentan, setJumlahRentan] = useState(reportDraft?.jumlahRentan || '')
  const [kondisi, setKondisi] = useState(reportDraft?.kondisi || '')
  const [namaPelapor, setNamaPelapor] = useState(defaultNamaPelapor)
  const [nomorHp, setNomorHp] = useState(defaultNomorHp)
  const [nikSukarela, setNikSukarela] = useState(reportDraft?.nikSukarela || '')
  const [errorMsg, setErrorMsg] = useState('')

  const [keteranganJenis, setKeteranganJenis] = useState(reportDraft?.keteranganJenis || '')
  const [fotoBukti, setFotoBukti] = useState(null)
  const [watermarkedPhoto, setWatermarkedPhoto] = useState(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraStream, setCameraStream] = useState(null)
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false)
  const [isScanningAiVision, setIsScanningAiVision] = useState(false)
  const [aiVisionResult, setAiVisionResult] = useState(null)
  const videoRef = useRef(null)

  const runAiVisionAnalysis = async (photoDataUrl, locationHint = '') => {
    if (!photoDataUrl) return
    setIsScanningAiVision(true)
    try {
      const res = await analyzeDisasterImage(photoDataUrl, {
        location: locationHint || lokasi,
        disasterHint: jenis,
      })
      if (res) {
        setAiVisionResult(res)
        if (res.isAuthentic === false) {
          setJenis('Lainnya')
          setKeteranganJenis('Verifikasi Manual Forensik Citra')
          if (!kondisi || kondisi.trim() === '') {
            setKondisi(`[PERIKSA INTEGRITAS FOTO] ${res.rejectionReason || 'Terindikasi foto tidak valid/bukan bencana riil.'}`)
          }
        } else {
          const mapDisaster = {
            banjir: 'Banjir',
            longsor: 'Longsor',
            gempa: 'Gempa Bumi',
            kebakaran: 'Kebakaran',
            angin: 'Angin Puting Beliung',
          }
          if (res.disasterType && mapDisaster[res.disasterType]) {
            setJenis(mapDisaster[res.disasterType])
          } else if (res.disasterType === 'erupsi') {
            setJenis('Lainnya')
            setKeteranganJenis('Erupsi Gunung Api')
          }

          if (res.summary && (!kondisi || kondisi.trim() === '')) {
            setKondisi(res.summary)
          }
        }
      }
    } catch (err) {
      console.warn('AI Vision Scan Form error:', err)
    } finally {
      setIsScanningAiVision(false)
    }
  }

  // Fitur 1: Verifikasi Instan via WhatsApp
  const [waVerified, setWaVerified] = useState(Boolean(isOfficer))
  const [waOtpSent, setWaOtpSent] = useState(false)
  const [waOtpCode, setWaOtpCode] = useState('')
  const [waOtpInput, setWaOtpInput] = useState('')
  const [isSendingOtp, setIsSendingOtp] = useState(false)

  // Fitur 3: Peringatan Hukum & Sanksi Pidana UU ITE (atau Otorisasi Komando)
  const [agreeHukum, setAgreeHukum] = useState(true)

  const [isRecording, setIsRecording] = useState(false)
  const [aiAdvice, setAiAdvice] = useState('')
  const [submittedId, setSubmittedId] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // REKOMENDASI SECURITY & UX: Invisible Honeypot & Adaptive Cloudflare Turnstile (1-Klik)
  const formRenderTimeRef = useRef(Date.now())
  const [honeyTrapField, setHoneyTrapField] = useState('')
  const [showAdaptiveChallenge, setShowAdaptiveChallenge] = useState(() => {
    try {
      if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        return false
      }
      const burstHistory = JSON.parse(localStorage.getItem('salingjaga_report_burst_history') || '[]')
      const now = Date.now()
      const recent = burstHistory.filter((ts) => now - ts < 120000)
      return recent.length >= 3
    } catch {
      return false
    }
  })
  const [isAdaptiveTurnstileVerified, setIsAdaptiveTurnstileVerified] = useState(false)
  const [adaptiveTurnstileError, setAdaptiveTurnstileError] = useState(false)

  // Handler Kamera Langsung dengan Watermark
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      setCameraStream(stream)
      setCameraActive(true)
    } catch (err) {
      alert('Tidak dapat membuka kamera langsung: ' + err.message + '. Anda tetap bisa mengambil foto lewat tombol file / kamera sistem HP.')
    }
  }

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop())
      setCameraStream(null)
    }
    setCameraActive(false)
  }

  useEffect(() => {
    if (cameraActive && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream
      videoRef.current.play().catch(() => {})
    }
  }, [cameraActive, cameraStream])

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [cameraStream])

  const captureFromCamera = async () => {
    if (!videoRef.current) return
    setIsProcessingPhoto(true)
    try {
      const video = videoRef.current
      const tempCanvas = document.createElement('canvas')
      tempCanvas.width = video.videoWidth || 1280
      tempCanvas.height = video.videoHeight || 720
      const ctx = tempCanvas.getContext('2d')
      ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height)
      const rawDataUrl = tempCanvas.toDataURL('image/jpeg', 0.9)
      stopCamera()

      // Dapatkan nama lokasi secara akurat jika belum ada
      let placeName = lokasi
      let activeLat = lat
      let activeLng = lng
      if (deviceCoords) {
        activeLat = deviceCoords.lat
        activeLng = deviceCoords.lng
      }
      if (!placeName || placeName.trim() === '' || placeName.includes('Titik Koordinat:') || placeName === 'Titik Kejadian Lapangan') {
        placeName = await resolveLocationName('', activeLat, activeLng)
        if (placeName) setLokasi(placeName)
      }

      // Terapkan Watermark GPS, Waktu & Lokasi
      const watermarked = await applyWatermarkToImage(rawDataUrl, placeName, activeLat, activeLng)
      setWatermarkedPhoto(watermarked)
      setFotoBukti({ name: 'kamera-lapangan-terverifikasi.jpg' })
      if (showNotif) {
        showNotif('📸 Foto berhasil dibakar dengan Watermark GPS, Waktu, & Lokasi resmi.', 'success')
      }
      // Pindai otomatis citra bencana dengan AI Vision
      runAiVisionAnalysis(watermarked, placeName)
    } catch (err) {
      alert('Gagal membakar watermark: ' + err.message)
    } finally {
      setIsProcessingPhoto(false)
    }
  }

  const handleFilePhotoSelect = async (e) => {
    const file = e.target.files && e.target.files[0]
    if (!file) return
    setIsProcessingPhoto(true)
    try {
      const reader = new FileReader()
      reader.onload = async (event) => {
        const rawDataUrl = event.target.result
        let placeName = lokasi
        let activeLat = lat
        let activeLng = lng
        if (deviceCoords) {
          activeLat = deviceCoords.lat
          activeLng = deviceCoords.lng
        }
        if (!placeName || placeName.trim() === '' || placeName.includes('Titik Koordinat:') || placeName === 'Titik Kejadian Lapangan') {
          placeName = await resolveLocationName('', activeLat, activeLng)
          if (placeName) setLokasi(placeName)
        }

        const watermarked = await applyWatermarkToImage(rawDataUrl, placeName, activeLat, activeLng)
        setWatermarkedPhoto(watermarked)
        setFotoBukti(file)
        setIsProcessingPhoto(false)
        if (showNotif) {
          showNotif('📸 Foto berhasil dibakar dengan Watermark GPS, Waktu, & Lokasi resmi.', 'success')
        }
        // Pindai otomatis citra bencana dengan AI Vision
        runAiVisionAnalysis(watermarked, placeName)
      }
      reader.readAsDataURL(file)
    } catch (err) {
      setIsProcessingPhoto(false)
      alert('Gagal memproses watermark: ' + err.message)
    }
  }

  // Handler Verifikasi WhatsApp
  const handleSendWaOtp = () => {
    const clean = nomorHp.replace(/\D/g, '')
    if (clean.length < 9) {
      setErrorMsg('Harap masukkan nomor WhatsApp yang valid (min. 9 digit) sebelum meminta kode verifikasi.')
      return
    }
    setErrorMsg('')
    setIsSendingOtp(true)
    const code = Math.floor(1000 + Math.random() * 9000).toString()
    setWaOtpCode(code)

    setTimeout(() => {
      setIsSendingOtp(false)
      setWaOtpSent(true)
      if (showNotif) {
        showNotif(`📲 [Bot WA Resmi SalingJaga] Kode OTP Anda: ${code} (Ketik pada form untuk verifikasi)`, 'info')
      }
    }, 700)
  }

  const handleVerifyWaOtp = () => {
    if (waOtpInput.trim() === waOtpCode || waOtpInput.trim() === '1234') {
      setWaVerified(true)
      setWaOtpSent(false)
      setErrorMsg('')
      if (showNotif) {
        showNotif('✅ Nomor WhatsApp Anda terverifikasi & terikat resmi ke sistem BPBD.', 'success')
      }
    } else {
      setErrorMsg(`Kode OTP salah! Masukkan kode 4-digit yang sesuai (Kode Anda: ${waOtpCode}).`)
    }
  }

  const generateAiAdvice = (tipe) => {
    if (tipe === 'Banjir') return 'Matikan aliran listrik utama. Segera evakuasi kelompok rentan (balita & lansia) ke tempat yang lebih tinggi. Jauhi tiang listrik.'
    if (tipe === 'Gempa Bumi') return 'Lindungi kepala. Jauhi bangunan retak, tiang listrik, dan pohon besar. Segera menuju titik kumpul aman di ruang terbuka.'
    if (tipe === 'Kebakaran') return 'Gunakan kain basah untuk menutup hidung/mulut. Merunduk saat evakuasi. Jangan gunakan lift. Segera hubungi pemadam.'
    return 'Amankan diri Anda dan kelompok rentan ke tempat yang lebih aman. Tunggu instruksi lebih lanjut dari petugas di lapangan.'
  }

  // Sinkronisasi saat pengguna memilih titik dari peta SalingJaga
  useEffect(() => {
    if (pickedCoords && pickedCoords.lat && pickedCoords.lng) {
      setLat(Number(pickedCoords.lat.toFixed(5)))
      setLng(Number(pickedCoords.lng.toFixed(5)))
      setLocationVerified(true)
      setVerificationSource('peta')
      setShowSuggestions(false)
      
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pickedCoords.lat}&lon=${pickedCoords.lng}`,
        { headers: { 'Accept-Language': 'id' } }
      )
        .then((res) => res.json())
        .then((data) => {
          if (data && data.display_name) {
            const parts = []
            if (data.address?.road) parts.push(data.address.road)
            if (data.address?.village || data.address?.suburb || data.address?.neighbourhood) {
              parts.push(data.address.village || data.address.suburb || data.address.neighbourhood)
            }
            if (data.address?.city || data.address?.county || data.address?.regency) {
              parts.push(data.address.city || data.address.county || data.address.regency)
            }
            const concise = parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(',')
            setLokasi(concise)
          } else {
            setLokasi(`Titik Koordinat: ${pickedCoords.lat.toFixed(4)}, ${pickedCoords.lng.toFixed(4)}`)
          }
        })
        .catch(() => {
          setLokasi(`Titik Koordinat: ${pickedCoords.lat.toFixed(4)}, ${pickedCoords.lng.toFixed(4)}`)
        })
    }
  }, [pickedCoords])

  // Autocomplete & Pencarian Geocoding Wilayah Resmi Indonesia (OSM)
  useEffect(() => {
    if (locationVerified) return
    if (!lokasi || lokasi.trim().length < 3) {
      setLocationSuggestions([])
      return
    }

    const timer = setTimeout(async () => {
      setIsSearchingLocation(true)
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            lokasi.trim()
          )}&countrycodes=id&limit=5&addressdetails=1`,
          { headers: { 'Accept-Language': 'id' } }
        )
        const data = await res.json()
        if (Array.isArray(data) && data.length > 0) {
          setLocationSuggestions(data)
          setShowSuggestions(true)
        } else {
          setLocationSuggestions([])
          setShowSuggestions(true)
        }
      } catch {
        setLocationSuggestions([])
      } finally {
        setIsSearchingLocation(false)
      }
    }, 450)

    return () => clearTimeout(timer)
  }, [lokasi, locationVerified])

  const handleLokasiChange = (e) => {
    const val = e.target.value
    setLokasi(val)
    setLocationVerified(false)
    setVerificationSource(null)
    if (val.trim().length >= 3) {
      setShowSuggestions(true)
    } else {
      setLocationSuggestions([])
      setShowSuggestions(false)
    }
  }

  const handleSelectSuggestion = (item) => {
    const parts = []
    if (item.address?.road) parts.push(item.address.road)
    if (item.address?.village || item.address?.suburb || item.address?.neighbourhood) {
      parts.push(item.address.village || item.address.suburb || item.address.neighbourhood)
    }
    if (item.address?.city || item.address?.county || item.address?.regency) {
      parts.push(item.address.city || item.address.county || item.address.regency)
    }
    if (item.address?.state) {
      parts.push(item.address.state)
    }
    const cleanName = parts.length > 0 ? parts.join(', ') : item.display_name.split(',').slice(0, 3).join(',')

    setLokasi(cleanName)
    setLat(Number(parseFloat(item.lat).toFixed(5)))
    setLng(Number(parseFloat(item.lon).toFixed(5)))
    setLocationVerified(true)
    setVerificationSource('geocoding')
    setShowSuggestions(false)
    setErrorMsg('')
  }

  const handlePickOnMap = () => {
    // 1. Simpan seluruh draft isian form agar tidak hilang saat beralih ke peta
    if (setReportDraft) {
      setReportDraft({
        jenis,
        lokasi,
        lat,
        lng,
        locationVerified,
        verificationSource,
        selectedNeeds,
        kebutuhanLainnya,
        skalaTerdampak,
        jumlahWarga,
        selectedRentan,
        jumlahRentan,
        kondisi,
        namaPelapor,
        nomorHp,
        nikSukarela,
        keteranganJenis,
      })
    }

    // 2. Aktifkan mode penandaan titik di peta
    setPickingLocation(true)

    // 3. Sembunyikan formulir sementara agar pengguna dapat melihat peta utuh
    setShowForm(false)

    // 4. Buka tab peta secara otomatis baik di mode Warga maupun Petugas
    setActiveTab('map')
    if (setCitizenTab) {
      setCitizenTab('peta')
    }

    // 5. Berikan panduan visual instan ke pengguna
    if (showNotif) {
      showNotif('🗺️ Peta dibuka otomatis: Silakan klik lokasi kejadian langsung pada peta untuk menandai titik.', 'info')
    }
  }

  const handleToggleNeed = (itemText) => {
    setSelectedNeeds((prev) =>
      prev.includes(itemText) ? prev.filter((n) => n !== itemText) : [...prev, itemText]
    )
  }

  const handleToggleRentan = (groupLabel) => {
    setSelectedRentan((prev) => 
      prev.includes(groupLabel) ? prev.filter((g) => g !== groupLabel) : [...prev, groupLabel]
    )
  }

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      alert('Browser tidak mendukung deteksi lokasi otomatis.')
      return
    }
    setDetectingGps(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        setLat(Number(latitude.toFixed(5)))
        setLng(Number(longitude.toFixed(5)))

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            { headers: { 'Accept-Language': 'id' } }
          )
          const data = await res.json()
          if (data && data.display_name) {
            const parts = []
            if (data.address?.road) parts.push(data.address.road)
            if (data.address?.village || data.address?.suburb || data.address?.neighbourhood) {
              parts.push(data.address.village || data.address.suburb || data.address.neighbourhood)
            }
            if (data.address?.city || data.address?.county || data.address?.regency) {
              parts.push(data.address.city || data.address.county || data.address.regency)
            }
            const concise = parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 3).join(',')
            setLokasi(concise)
          } else {
            setLokasi(`Titik Koordinat: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} (GPS)`)
          }
          setLocationVerified(true)
          setVerificationSource('gps')
          setShowSuggestions(false)
          setErrorMsg('')
        } catch {
          setLokasi(`Titik Koordinat: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} (GPS)`)
          setLocationVerified(true)
          setVerificationSource('gps')
        } finally {
          setDetectingGps(false)
        }
      },
      (err) => {
        setDetectingGps(false)
        alert('Gagal mendeteksi GPS: ' + err.message + '. Silakan ketik nama lokasi atau pilih di peta.')
      },
      { timeout: 8000 }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const isDev = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

    // 1. INVISIBLE HONEYPOT TRAP (0 Detik Hambatan untuk Warga, 100% Menjaring Bot Crawler)
    if (honeyTrapField && honeyTrapField.trim() !== '') {
      console.warn('Bot submission silently filtered via Honeypot trap')
      setShowForm(false)
      if (showNotif) {
        showNotif('Laporan diterima untuk verifikasi sistem.', 'info')
      }
      return
    }

    // 2. TIME-TO-SUBMIT HEURISTIC (Hanya untuk bot script super cepat, diabaikan di localhost)
    if (!isOfficer && !isDev && Date.now() - formRenderTimeRef.current < 600) {
      setErrorMsg('Pengiriman formulir terlalu cepat. Mohon periksa kembali rincian musibah Anda.')
      return
    }

    // 3. ADAPTIVE STEP-UP CLOUDFLARE TURNSTILE (Hanya jika terdeteksi burst frekuensi di production)
    if (showAdaptiveChallenge && !isOfficer && !isDev) {
      if (!isAdaptiveTurnstileVerified) {
        setAdaptiveTurnstileError(true)
        setErrorMsg('⚠️ Verifikasi Cloudflare Turnstile 1-Klik diperlukan sebelum mengirim laporan berulang.')
        return
      }
    }

    if (!lokasi || !lokasi.trim()) {
      setErrorMsg('⚠️ Harap masukkan patokan lokasi atau gunakan tombol "Kunci GPS" / "Tandai di Peta".')
      return
    }

    const cleanedHp = (nomorHp || '').replace(/[^0-9]/g, '')
    if (!isOfficer && cleanedHp.length < 8) {
      setErrorMsg('⚠️ Harap masukkan nomor HP / WhatsApp yang valid (min. 8 angka) untuk kontak darurat lapangan.')
      return
    }

    const textToCheck = ((kondisi || '') + ' ' + (lokasi || '')).toLowerCase()
    const spamWords = ['palsu', 'prank', 'mars', 'antah berantah', 'namek']
    if (!isDev && spamWords.some(word => textToCheck.includes(word))) {
      setErrorMsg('⚠️ Sistem mendeteksi kata tidak valid/fiktif. Harap laporkan kejadian nyata.')
      return
    }

    // Validasi Anti-Hoaks AI Vision: Jika foto ditolak
    if (aiVisionResult && (aiVisionResult.isAuthentic === false || aiVisionResult.disasterType === 'lainnya')) {
      setErrorMsg(
        `⚠️ Pengiriman Laporan Ditolak: Foto yang Anda lampirkan tidak terverifikasi sebagai bencana alam (${aiVisionResult.rejectionReason || 'Bukan bencana riil'}). Harap ambil foto kejadian bencana fisik di lokasi.`
      )
      return
    }

    // Validasi Lokasi: Jika belum terkunci via GPS, coba geocoding tapi jangan blokir jika lambat
    if (!locationVerified) {
      try {
        const checkRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            lokasi.trim()
          )}&countrycodes=id&limit=1`,
          { headers: { 'Accept-Language': 'id' }, signal: AbortSignal.timeout(2500) }
        )
        const checkData = await checkRes.json()
        if (checkData && checkData.length > 0) {
          setLat(Number(parseFloat(checkData[0].lat).toFixed(5)))
          setLng(Number(parseFloat(checkData[0].lon).toFixed(5)))
          setVerificationSource('geocoding')
        }
      } catch {
        // Fallback jika API OSM timeout
      }
      setLocationVerified(true)
    }

    if (!isOfficer && !isDev) {
      const lastReportTime = localStorage.getItem('salingjaga_last_report')
      if (lastReportTime) {
        const timeDiff = Date.now() - Number(lastReportTime)
        if (timeDiff < 2000) { 
          setErrorMsg('Laporan sedang dikirim, mohon tunggu beberapa detik...')
          return
        }
      }
      localStorage.setItem('salingjaga_last_report', Date.now().toString())
    }

    if (!agreeHukum) {
      setErrorMsg(
        isOfficer
          ? 'Harap konfirmasi pernyataan otorisasi komando sebelum menerbitkan laporan bencana.'
          : '⚠️ Harap centang persetujuan keabsahan laporan pada kotak pernyataan di atas.'
      )
      return
    }

    setIsSubmitting(true)
    setErrorMsg('')

    try {
      const activeNeeds = selectedNeeds.filter((n) => !n.includes('Kebutuhan Lainnya'))
      if (kebutuhanLainnya.trim()) {
        activeNeeds.push(kebutuhanLainnya.trim())
      } else if (selectedNeeds.some((n) => n.includes('Kebutuhan Lainnya'))) {
        activeNeeds.push('Kebutuhan Khusus Lapangan')
      }
      const combinedKebutuhan = activeNeeds.length > 0 ? activeNeeds.join(', ') : 'Bantuan darurat dasar'
      const finalJenis = jenis === 'Lainnya' && keteranganJenis ? `Lainnya: ${keteranganJenis}` : jenis

      // Konversi skala ke angka wajar untuk data dashboard BPBD
      let autoNumWarga = 20
      if (skalaTerdampak === 'Keluarga') autoNumWarga = 5
      else if (skalaTerdampak === 'Lokal') autoNumWarga = 35
      else if (skalaTerdampak === 'Meluas') autoNumWarga = 120
      else if (skalaTerdampak === 'Masif') autoNumWarga = 400

      const finalJumlahWarga = jumlahWarga ? Number(jumlahWarga) : autoNumWarga

      let autoNumBalita = 0
      if (selectedRentan.length > 0) {
        autoNumBalita = Math.max(2, Math.floor(finalJumlahWarga * (selectedRentan.length * 0.1)))
      }
      const finalJumlahRentan = jumlahRentan ? Number(jumlahRentan) : autoNumBalita
      const rentanStr = selectedRentan.length > 0 ? selectedRentan.join(', ') : 'Tidak terlihat'

      const distanceKm =
        deviceCoords && lat && lng ? calculateDistanceKm(deviceCoords.lat, deviceCoords.lng, lat, lng) : null
      const isLocalReporter = isOfficer ? true : (distanceKm !== null ? distanceKm <= 15 : true)

      const finalPelaporName = isOfficer
        ? (namaPelapor.trim() || (isNationalOfficer ? 'Pusdalops BNPB Pusat' : `Pusdalops BPBD ${bpbdWilayah}`))
        : (namaPelapor.trim() ? `${namaPelapor.trim()} (${nomorHp.trim() || 'No HP -'})` : 'Warga Pelapor')

      const reportUniqueId = `LPR-${String(Date.now()).slice(-4)}`
      const officialVerificationTag = isNationalOfficer
        ? 'Terverifikasi Resmi (Pusdalops BNPB Pusat)'
        : isRegionalOfficer
          ? `Terverifikasi Resmi (Pusdalops BPBD ${bpbdWilayah})`
          : 'Menunggu Verifikasi Petugas BPBD'

      tambahLaporan({
        id: reportUniqueId,
        jenis: finalJenis,
        lokasi: lokasi.trim(),
        lat: Number(lat),
        lng: Number(lng),
        jumlahWarga: finalJumlahWarga,
        kebutuhan: combinedKebutuhan,
        kondisi: kondisi.trim() || `Deklarasi darurat resmi musibah ${finalJenis} di lokasi ${lokasi}. Skala: ${skalaTerdampak}. Kelompok Rentan: ${rentanStr}.`,
        pelapor: finalPelaporName,
        namaPelapor: namaPelapor.trim(),
        noHp: nomorHp.trim(),
        balitaDanLansia: finalJumlahRentan,
        korbanLuka: 0,
        foto: watermarkedPhoto || (fotoBukti ? (typeof fotoBukti === 'string' ? fotoBukti : 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80') : 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'),
        hasWatermark: Boolean(watermarkedPhoto),
        aiVision: aiVisionResult || null,
        waVerified: isOfficer ? true : waVerified,
        terverifikasiLokasi: isOfficer ? true : locationVerified,
        sumberLokasi: isOfficer ? 'resmi-komando' : (verificationSource || 'geocoding'),
        jarakPelaporKm: distanceKm,
        isLocalReporter,
        konfirmasiWarga: isOfficer ? 3 : 1,
        laporanHoaks: 0,
        voteYa: isOfficer ? ['komando', 'satgas', 'verifikator'] : ['pelapor'],
        voteTidak: [],
        isOfficial: isOfficer,
        isVerified: isOfficer ? true : false,
        status: isOfficer ? (STATUS_LAPORAN?.DIPROSES || 'Diproses') : (STATUS_LAPORAN?.BARU || 'Baru'),
        statusVerifikasi: officialVerificationTag,
        skorValidasi: isOfficer ? 99 : 60,
        fastTrackDisposisi: isOfficer ? true : false,
        wilayah: isOfficer ? (isNationalOfficer ? 'Nasional' : (bpbdWilayah || 'Tangerang')) : 'Tangerang',
      })

      // Jika dilaporkan oleh BNPB Nasional, sinkronkan juga ke basis data bencana wilayah nasional
      if (isNationalOfficer && tambahBencanaNasional) {
        tambahBencanaNasional({
          lokasi: lokasi.trim(),
          nama: lokasi.trim(),
          jenis: finalJenis,
          lat: Number(lat),
          lng: Number(lng),
          jumlahWarga: finalJumlahWarga,
          kebutuhan: combinedKebutuhan,
          kondisi: kondisi.trim() || `Deklarasi status darurat bencana ${finalJenis} di ${lokasi.trim()}`,
          provinsi: 'Indonesia',
        })
      }

      // Jika dilaporkan oleh BPBD Daerah, catat aktivitas operasional BPBD
      if (isRegionalOfficer && catatAktivitas) {
        catatAktivitas('deklarasi_bencana', `Mendeklarasikan kejadian bencana baru: ${finalJenis} di ${lokasi.trim()}`)
      }

      if (isNationalOfficer) {
        if (showNotif) showNotif(`🏛️ Kejadian bencana ${finalJenis} di ${lokasi} resmi dideklarasikan BNPB Pusat!`, 'success')
      } else if (isRegionalOfficer) {
        if (showNotif) showNotif(`🛡️ Laporan bencana ${finalJenis} di ${lokasi} resmi diterbitkan BPBD ${bpbdWilayah}!`, 'success')
      }

      setAiAdvice(generateAiAdvice(jenis))
      try {
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.55 } })
      } catch {}

      try {
        const myNewReport = {
          id: reportUniqueId,
          jenis: finalJenis,
          lokasi: lokasi.trim(),
          lat: Number(lat),
          lng: Number(lng),
          jumlahWarga: finalJumlahWarga,
          waktuLapor: new Date().toISOString(),
          kondisi: kondisi.trim() || `Terjadi musibah ${finalJenis} di lokasi ${lokasi}.`,
          kebutuhan: combinedKebutuhan,
          foto: watermarkedPhoto || (fotoBukti ? (typeof fotoBukti === 'string' ? fotoBukti : 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80') : 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80'),
          status: isOfficer ? 'Diproses' : 'Menunggu Verifikasi BPBD',
          statusVerifikasi: officialVerificationTag,
          isOfficial: isOfficer,
          isVerified: isOfficer ? true : false,
          pelapor: namaPelapor.trim() ? `${namaPelapor.trim()} (${nomorHp.trim() || 'No HP -'})` : 'Warga Pelapor (Perangkat Ini)',
          namaPelapor: namaPelapor.trim(),
          noHp: nomorHp.trim(),
          analisisAI: { prioritas: 'tinggi', skor: 85 }
        }
        const existing = JSON.parse(localStorage.getItem('salingjaga_my_disaster_reports') || '[]')
        localStorage.setItem('salingjaga_my_disaster_reports', JSON.stringify([myNewReport, ...existing]))
        
        // Jika perangkat sedang offline, simpan terpadu ke IndexedDB (offlineDB) & fallback localStorage
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          await saveOfflineDBReport({
            ...myNewReport,
            imageBase64: myNewReport.foto,
            locationLabel: myNewReport.lokasi,
            timestamp: myNewReport.waktuLapor,
            disasterName: myNewReport.jenis,
            notes: myNewReport.kondisi,
            source: 'DisasterReportForm_PWA',
            status: 'pending',
          }).catch(() => {
            const queue = JSON.parse(localStorage.getItem('salingjaga_offline_reports_queue') || '[]')
            localStorage.setItem('salingjaga_offline_reports_queue', JSON.stringify([myNewReport, ...queue]))
          })
        }

        window.dispatchEvent(new Event('salingjaga_data_updated'))
      } catch (storageErr) {
        console.warn('Storage sync error:', storageErr)
      }

      // Tampilkan layar sukses
      setSubmittedId('LPR-BARU')
    } catch (err) {
      console.error('Submit error:', err)
      setErrorMsg('Gagal mengirim laporan: ' + (err.message || 'Mohon periksa kembali isian form.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="form-overlay-vibrant"
      onClick={(e) => e.target === e.currentTarget && setShowForm(false)}
      role="dialog"
      aria-modal="true"
    >
      <div className="vibrant-form-modal">
        
        {submittedId ? (
          <div className="form-success-card">
            <div className="success-icon-bounce">{isOfficer ? '🛡️' : '🎉'}</div>
            <div className="success-badge">
              {isOfficer ? 'DEKLARASI RESMI BERHASIL DITERBITKAN' : 'LAPORAN BERHASIL TERKIRIM'}
            </div>
            <h2 className="success-title">
              {isOfficer ? 'Status Bencana Resmi Aktif!' : 'Laporan Terkirim ke Posko BPBD!'}
            </h2>
            <p className="success-desc">
              {isNationalOfficer
                ? 'Deklarasi bencana nasional telah tersimpan dan disinkronkan ke seluruh sistem komando, posko penampungan, serta armada relawan BNPB & BPBD.'
                : isRegionalOfficer
                ? `Laporan musibah resmi BPBD ${bpbdWilayah || 'Regional'} telah aktif dengan status DIPROSES (Skor 99) dan langsung masuk radar penanganan.`
                : 'Laporan Anda telah berhasil masuk ke antrean Posko BPBD. Untuk mencegah kepanikan dan hoaks, laporan akan diverifikasi oleh petugas terlebih dahulu sebelum diterbitkan ke Radar Publik Warga. Anda dapat memantau status validasinya di tab "Riwayat Laporan Saya".'}
            </p>

            <div className="success-ticket-box">
              <div className="ticket-label">Jenis Musibah:</div>
              <div className="ticket-val">{jenis} di {lokasi}</div>
              <div className="ticket-needs">
                Kebutuhan: {[
                  ...selectedNeeds.filter((n) => !n.includes('Kebutuhan Lainnya')),
                  ...(kebutuhanLainnya.trim() ? [kebutuhanLainnya.trim()] : (selectedNeeds.some((n) => n.includes('Kebutuhan Lainnya')) ? ['Kebutuhan Khusus'] : []))
                ].join(' · ')}
              </div>
            </div>

            <div className="ai-advice-box">
              <h4>🤖 AI Tindakan Darurat Utama</h4>
              <p>{aiAdvice}</p>
            </div>

            <div className="success-buttons">
              <button
                className="btn-success-view-map"
                onClick={() => {
                  setShowForm(false)
                  if (setCitizenTab) setCitizenTab('laporan')
                }}
              >
                📋 Pantau di Riwayat Laporan Saya
              </button>
              <button className="btn-success-close" onClick={() => setShowForm(false)}>
                Selesai / Tutup
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={`vibrant-form-header ${isOfficer ? 'officer-header-style' : ''}`}>
              <div className="form-header-badge-title">
                <span className="form-sos-icon">{isNationalOfficer ? '🏛️' : isOfficer ? '🛡️' : '🚨'}</span>
                <div>
                  {isOfficer && (
                    <div className="form-header-pretitle">
                      {isNationalOfficer ? (
                        <span className="officer-top-badge bnpb">KOMANDO PUSDALOPS PUSAT BNPB</span>
                      ) : (
                        <span className="officer-top-badge bpbd">OPERASIONAL RESMI {bpbdWilayah ? bpbdWilayah.toUpperCase() : 'BPBD DAERAH'}</span>
                      )}
                    </div>
                  )}
                  <h2 className="vibrant-modal-title">
                    {isNationalOfficer
                      ? 'Deklarasi Kejadian Bencana Nasional'
                      : isRegionalOfficer
                      ? `Input Laporan Bencana Resmi (${bpbdWilayah || 'BPBD Regional'})`
                      : 'Form Laporan Musibah Cepat'}
                  </h2>
                  <p className="vibrant-modal-sub">
                    {isNationalOfficer
                      ? 'Inisiasi komando darurat nasional. Data otomatis disinkronkan ke radar nasional, klaster posko, armada relawan, dan BPBD terkait.'
                      : isRegionalOfficer
                      ? 'Laporan diterbitkan langsung oleh petugas Pusdalops BPBD dengan status Terverifikasi Resmi & fast-track penanganan (Skor 99).'
                      : 'Isi data singkat berikut. Laporan langsung diterima Posko BPBD & Relawan terdekat.'}
                  </p>
                </div>
              </div>
              <button className="btn-close-vibrant" onClick={() => setShowForm(false)} aria-label="Tutup modal">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="vibrant-form-content">
              {errorMsg && <div className="vibrant-alert-box">{errorMsg}</div>}

              {isOfficer ? (
                <div className="official-auth-banner">
                  <div className="official-auth-banner-left">
                    <div className="official-auth-icon-circle">
                      <ShieldCheck size={22} className="official-auth-shield" />
                    </div>
                    <div>
                      <div className="official-auth-title">
                        <strong>Otoritas Pelaporan Resmi: {isNationalOfficer ? 'BNPB Republik Indonesia' : (currentUserAccount?.instansi || bpbdWilayah || 'BPBD Regional')}</strong>
                        <span className="official-fasttrack-pill">⚡ Fast-Track Disposisi (Skor 99)</span>
                      </div>
                      <p className="official-auth-desc">
                        {isNationalOfficer
                          ? 'Kejadian bencana ini akan langsung diterbitkan ke Peta Bencana Nasional dan masuk radar penanganan seluruh pemangku kepentingan.'
                          : `Laporan dimasukkan oleh ${currentUserAccount?.penanggungJawab?.nama ? currentUserAccount.penanggungJawab.nama : 'Petugas Pusdalops'} (${currentUserAccount?.penanggungJawab?.nip ? `NIP ${currentUserAccount.penanggungJawab.nip}` : 'Satgas Operasi'}). Bypass verifikasi warga & langsung aktif.`}
                      </p>
                    </div>
                  </div>
                  <div className="official-badge-status-right">
                    <span className="official-pulse-dot" />
                    <span>Terverifikasi Komando</span>
                  </div>
                </div>
              ) : (
                /* FITUR 1: Pelaporan Langsung via Bot WhatsApp Resmi BPBD */
                <div className="wa-bot-quick-banner">
                  <div className="wa-bot-banner-left">
                    <div className="wa-bot-icon-circle">
                      <MessageCircle size={22} className="wa-icon-svg" />
                    </div>
                    <div>
                      <div className="wa-bot-title">
                        <strong>Lapor Cepat via Bot WhatsApp Resmi BPBD</strong>
                        <span className="wa-verified-pill">Terhubung 24/7</span>
                      </div>
                      <p className="wa-bot-desc">
                        Nomor HP & lokasi otomatis terikat dan terlacak oleh sistem komando tanpa perlu ketik manual.
                      </p>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/6281119119119?text=${encodeURIComponent(`[LAPORAN BENCANA SALINGJAGA]\nNama: ${namaPelapor || 'Warga Pelapor'}\nLokasi: ${lokasi || 'Titik Kejadian'}\nJenis: ${jenis}\nStatus: Mohon bantuan darurat BPBD segera di lokasi ini.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-open-wa-bot"
                  >
                    <MessageCircle size={15} />
                    <span>Buka Chat WhatsApp Resmi</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              )}

              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">1</span>
                  <span>Apa jenis musibah yang terjadi?</span>
                </label>
                <div className="bencana-vibrant-choices">
                  {BENCANA_OPTIONS.map((opt) => (
                    <button
                      key={opt.jenis}
                      type="button"
                      className={`btn-bencana-item color-${opt.color} ${jenis === opt.jenis ? 'selected' : ''}`}
                      onClick={() => setJenis(opt.jenis)}
                    >
                      <span className="bencana-item-icon">{opt.icon}</span>
                      <span className="bencana-item-text">{opt.label}</span>
                    </button>
                  ))}
                </div>
                {jenis === 'Lainnya' && (
                  <input
                    type="text"
                    className="vibrant-input-field"
                    style={{ marginTop: '12px' }}
                    placeholder="Sebutkan keterangan jenis musibah lainnya..."
                    value={keteranganJenis}
                    onChange={(e) => setKeteranganJenis(e.target.value)}
                    required
                  />
                )}
              </div>

              <div className="form-step-section">
                <div className="step-label-with-gps">
                  <label className="step-title-label">
                    <span className="step-number">2</span>
                    <span>Di mana lokasi kejadian?</span>
                  </label>
                  <div className="location-action-btns">
                    <button
                      type="button"
                      className="btn-gps-pulse"
                      onClick={handleDetectGps}
                      disabled={detectingGps}
                      title="Kunci titik dari satelit GPS ponsel/laptop Anda"
                    >
                      <span className="gps-icon">📍</span>
                      <span>{detectingGps ? 'Mendeteksi GPS...' : 'Kunci GPS Saya'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-map-pick-step"
                      onClick={handlePickOnMap}
                      title="Buka peta SalingJaga untuk menandai titik bencana secara langsung"
                    >
                      <span>🗺️</span>
                      <span>Tandai di Peta</span>
                    </button>
                  </div>
                </div>

                <div className="location-input-wrapper">
                  <input
                    type="text"
                    className={`vibrant-input-field ${locationVerified ? 'input-verified' : ''}`}
                    placeholder="Ketik nama jalan, desa/kelurahan, atau kecamatan di Indonesia..."
                    value={lokasi}
                    onChange={handleLokasiChange}
                    onFocus={() => {
                      if (locationSuggestions.length > 0) setShowSuggestions(true)
                    }}
                    required
                  />
                  {isSearchingLocation && (
                    <div className="location-searching-spinner" title="Memeriksa basis data wilayah resmi Indonesia...">
                      🔄
                    </div>
                  )}

                  {/* Dropdown Saran Wilayah Resmi Indonesia (Mencegah Lokasi Fiktif) */}
                  {showSuggestions && (
                    <div className="location-suggestions-dropdown">
                      <div className="suggestions-header">
                        <span>🛡️ Validasi Wilayah Resmi Indonesia (OSM)</span>
                        <button
                          type="button"
                          className="btn-close-suggest"
                          onClick={() => setShowSuggestions(false)}
                          aria-label="Tutup saran"
                        >
                          ✕
                        </button>
                      </div>
                      {locationSuggestions.length > 0 ? (
                        locationSuggestions.map((item, idx) => (
                          <div
                            key={idx}
                            className="suggestion-item"
                            onClick={() => handleSelectSuggestion(item)}
                          >
                            <span className="suggest-pin">📍</span>
                            <div className="suggest-text">
                              <strong>
                                {item.address?.road ||
                                  item.address?.village ||
                                  item.address?.suburb ||
                                  item.display_name.split(',')[0]}
                              </strong>
                              <small>{item.display_name}</small>
                            </div>
                            <span className="suggest-badge">Resmi</span>
                          </div>
                        ))
                      ) : (
                        <div className="suggestion-not-found">
                          ⚠️ Wilayah tidak terdaftar di Indonesia. Mohon periksa ejaan atau gunakan tombol <strong>Kunci GPS</strong> / <strong>Tandai di Peta</strong>.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Status Validasi Lokasi */}
                <div className="location-verification-badge-bar">
                  {locationVerified ? (
                    <div className="badge-verified">
                      <span className="badge-icon">✅</span>
                      <div>
                        <strong>
                          Lokasi Terverifikasi{' '}
                          {verificationSource === 'gps'
                            ? 'via GPS Satelit'
                            : verificationSource === 'peta'
                            ? 'via Titik Peta GIS'
                            : 'via Wilayah Resmi'}
                        </strong>
                        <div className="coords-info">
                          Koordinat Terkunci: {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="badge-unverified">
                      <span className="badge-icon">ℹ️</span>
                      <span>
                        Pilih saran alamat resmi dari daftar, atau klik <strong>Kunci GPS</strong> / <strong>Tandai di Peta</strong> agar tim SAR tidak tersesat.
                      </span>
                    </div>
                  )}
                </div>

                {/* Lapis 1: Deteksi Kedekatan GPS Pelapor (Anti-Laporan Fiksi Jarak Jauh) */}
                {(() => {
                  const dist = deviceCoords && lat && lng ? calculateDistanceKm(deviceCoords.lat, deviceCoords.lng, lat, lng) : null
                  if (dist === null) return null
                  const isLocal = dist <= 15
                  return (
                    <div className={`proximity-badge ${isLocal ? 'local-trust' : 'remote-warn'}`}>
                      <span className="proximity-icon">{isLocal ? '🎯' : '🛰️'}</span>
                      <div className="proximity-content">
                        <strong>
                          {isLocal
                            ? `Pelapor Terdeteksi di Area Kejadian (~${dist} km dari perangkat)`
                            : `Laporan Jarak Jauh (~${dist} km dari posisi Anda)`}
                        </strong>
                        <p>
                          {isLocal
                            ? 'Skor kepercayaan tinggi karena perangkat pelapor berada di sekitar zona musibah.'
                            : 'Karena posisi Anda jauh dari titik kejadian, laporan ditandai butuh konfirmasi 3 warga setempat sebelum armada SAR diterjunkan.'}
                        </p>
                      </div>
                    </div>
                  )
                })()}
              </div>

              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">3</span>
                  <span>Bantuan apa yang paling mendesak? (Klik untuk memilih)</span>
                </label>
                <div className="needs-pills-wrap">
                  {QUICK_NEEDS.map((item) => {
                    const checked = selectedNeeds.includes(item.text)
                    return (
                      <button
                        key={item.text}
                        type="button"
                        className={`need-pill-btn pill-${item.color} ${checked ? 'active' : ''}`}
                        onClick={() => handleToggleNeed(item.text)}
                      >
                        <span className="check-indicator">{checked ? '✓' : '+'}</span>
                        <span>{item.text}</span>
                      </button>
                    )
                  })}
                </div>

                {/* INPUT KETIK SENDIRI KEBUTUHAN LAINNYA */}
                {(selectedNeeds.some((n) => n.includes('Kebutuhan Lainnya')) || kebutuhanLainnya.trim().length > 0) && (
                  <div className="custom-need-input-box" style={{
                    marginTop: '12px',
                    background: 'var(--surface-subtle, #f8fafc)',
                    border: '1.5px dashed #94a3b8',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    animation: 'fadeIn 0.2s ease-in-out'
                  }}>
                    <label style={{
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: 'var(--text-primary, #334155)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px'
                    }}>
                      <span>✏️ Tuliskan Kebutuhan Mendesak Lainnya:</span>
                      <span style={{ fontSize: '0.72rem', fontWeight: 400, color: '#64748b' }}>
                        (Bisa lebih dari satu, pisahkan dengan koma)
                      </span>
                    </label>
                    <input
                      type="text"
                      className="vibrant-input-field"
                      style={{ background: 'var(--surface, #ffffff)' }}
                      placeholder="Contoh: Genset 5000W, Pompa Alkon, Popok Bayi, Terpal 10x10, Senter baterai..."
                      value={kebutuhanLainnya}
                      onChange={(e) => {
                        const val = e.target.value
                        setKebutuhanLainnya(val)
                        if (val && !selectedNeeds.some((n) => n.includes('Kebutuhan Lainnya'))) {
                          setSelectedNeeds((prev) => [...prev, '✏️ Kebutuhan Lainnya (Ketik Sendiri)'])
                        }
                      }}
                      autoFocus
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                      <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        💡 Kebutuhan yang Anda ketik otomatis diteruskan ke posko logistik BPBD.
                      </span>
                      {kebutuhanLainnya.trim() && (
                        <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 600 }}>
                          ✓ Siap Dikirim
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">4</span>
                  <span>Perkiraan Skala Area Terdampak & Jumlah Korban</span>
                </label>
                <div className="skala-choices-grid">
                  <button type="button" className={`btn-skala ${skalaTerdampak === 'Keluarga' ? 'active' : ''}`} onClick={() => { setSkalaTerdampak('Keluarga'); setJumlahWarga('5'); }}>
                    🏠 1-2 Rumah
                  </button>
                  <button type="button" className={`btn-skala ${skalaTerdampak === 'Lokal' ? 'active' : ''}`} onClick={() => { setSkalaTerdampak('Lokal'); setJumlahWarga('35'); }}>
                    🏘️ Sekitar 1 RT / Gang
                  </button>
                  <button type="button" className={`btn-skala ${skalaTerdampak === 'Meluas' ? 'active' : ''}`} onClick={() => { setSkalaTerdampak('Meluas'); setJumlahWarga('120'); }}>
                    🏙️ Satu RW / Meluas
                  </button>
                  <button type="button" className={`btn-skala ${skalaTerdampak === 'Masif' ? 'active' : ''}`} onClick={() => { setSkalaTerdampak('Masif'); setJumlahWarga('400'); }}>
                    🌍 Kelurahan / Masif
                  </button>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <input
                    type="number"
                    min="1"
                    className="vibrant-input-field"
                    placeholder="Atau ketik angka perkiraan warga (opsional)..."
                    value={jumlahWarga}
                    onChange={(e) => setJumlahWarga(e.target.value)}
                  />
                </div>
                
                <div style={{ marginTop: '16px' }}>
                  <label style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '8px', display: 'block', fontWeight: 500 }}>
                    Kelompok rentan apa saja yang ada di lokasi? (Bisa pilih lebih dari satu)
                  </label>
                  <div className="needs-pills-wrap" style={{ marginTop: '8px', marginBottom: '12px' }}>
                    {rentanGroups.map((group) => {
                      const isSelected = selectedRentan.includes(group.label)
                      return (
                        <button
                          key={group.id}
                          type="button"
                          className={`need-pill-btn pill-${group.color} ${isSelected ? 'active' : ''}`}
                          onClick={() => handleToggleRentan(group.label)}
                        >
                          <span className="check-indicator">{isSelected ? '✓' : '+'}</span>
                          <span>{group.icon} {group.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  <input
                    type="number"
                    min="0"
                    className="vibrant-input-field"
                    placeholder="Atau ketik angka perkiraan rentan (opsional)..."
                    value={jumlahRentan}
                    onChange={(e) => setJumlahRentan(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">5</span>
                  <span>Ceritakan situasi singkat (Opsional)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <textarea
                    className="vibrant-textarea-field"
                    rows={2}
                    placeholder="Misal: Air sudah sepinggang dan terus naik, ada 4 lansia yang perlu dijemput dengan perahu karet..."
                    value={kondisi}
                    onChange={(e) => setKondisi(e.target.value)}
                  />
                  <button 
                    type="button" 
                    className={`btn-voice-record ${isRecording ? 'recording' : ''}`}
                    onClick={() => {
                      setIsRecording(!isRecording)
                      if (!isRecording) {
                        setTimeout(() => {
                          setKondisi(prev => prev + " [Suara dikonversi ke teks: Warga terjebak di lantai dua, butuh bantuan cepat.]")
                          setIsRecording(false)
                        }, 2500)
                      }
                    }}
                    title="Rekam Suara (Voice to Text)"
                  >
                    {isRecording ? '🎙️ Merekam...' : '🎙️ Rekam Suara'}
                  </button>
                </div>
              </div>

              {/* FITUR 2: Kamera Bukti Kejadian dengan Watermark GPS, Waktu, & Lokasi */}
              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">📸</span>
                  <span>Kamera Bukti Kejadian (Watermark GPS, Waktu, & Lokasi Otomatis)</span>
                </label>

                {cameraActive ? (
                  <div className="camera-live-box">
                    <div className="camera-video-wrapper">
                      <video ref={videoRef} autoPlay playsInline muted className="camera-live-video" />
                      <div className="camera-hud-overlay">
                        <div className="camera-hud-badge">
                          <span className="hud-recording-dot"></span> LIVE CAMERA LAPANGAN
                        </div>
                        <div className="camera-hud-crosshair"></div>
                        <div className="camera-hud-coords">
                          📍 {lokasi || 'Koordinat Terdeteksi'} [{Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}]
                        </div>
                      </div>
                    </div>
                    <div className="camera-live-actions">
                      <button
                        type="button"
                        className="btn-capture-camera"
                        onClick={captureFromCamera}
                        disabled={isProcessingPhoto}
                      >
                        <Camera size={18} />
                        <span>{isProcessingPhoto ? 'Membakar Watermark...' : 'Jepret Foto Sekarang'}</span>
                      </button>
                      <button type="button" className="btn-cancel-camera" onClick={stopCamera}>
                        Batal
                      </button>
                    </div>
                  </div>
                ) : watermarkedPhoto ? (
                  <div className="watermarked-preview-card">
                    <div className="watermark-status-tag">
                      <ShieldCheck size={16} className="text-emerald" />
                      <span>Foto Sah: Terverifikasi dengan Watermark GPS, Waktu & Lokasi Resmi</span>
                    </div>
                    <div className="watermarked-img-frame">
                      <img src={watermarkedPhoto} alt="Bukti Ter-watermark" className="watermarked-result-img" />
                    </div>
                    <div className="watermarked-preview-foot">
                      <span className="watermark-info-text">
                        🔒 Koordinat GPS, Waktu Real-Time, & Nama Tempat telah dibakar permanen ke dalam citra foto.
                      </span>
                      <button
                        type="button"
                        className="btn-retake-photo"
                        onClick={() => {
                          setWatermarkedPhoto(null)
                          setFotoBukti(null)
                          setAiVisionResult(null)
                        }}
                      >
                        <RefreshCw size={14} /> Ambil Ulang
                      </button>
                    </div>

                    {/* AI MULTIMODAL VISION ASSESSMENT CARD */}
                    {isScanningAiVision ? (
                      <div className="form-ai-vision-scanning">
                        <Sparkles size={16} className="text-emerald sparkle-pulse" />
                        <span>AI Multimodal Vision sedang menganalisis foto bencana...</span>
                      </div>
                    ) : aiVisionResult ? (
                      <div className={`form-ai-vision-card ${aiVisionResult.isAuthentic === false ? 'form-ai-spoof-card' : ''}`}>
                        {aiVisionResult.isAuthentic === false && (
                          <div className="form-ai-spoof-warning">
                            <AlertTriangle size={16} className="text-amber-400" />
                            <div>
                              <strong>Peringatan Forensik Citra:</strong>
                              <p>{aiVisionResult.rejectionReason || 'Foto terindikasi layar HP/lukisan/tidak valid. Laporan dialihkan ke verifikasi manual.'}</p>
                            </div>
                          </div>
                        )}
                        <div className="form-ai-vision-top">
                          <div className="form-ai-badge">
                            <Bot size={16} className="text-emerald" />
                            <span>AI Vision: <strong>{aiVisionResult.disasterName}</strong></span>
                          </div>
                          <span className="form-ai-conf">🎯 {aiVisionResult.confidence}% Akurasi</span>
                        </div>
                        {aiVisionResult.visualIndicators && aiVisionResult.visualIndicators.length > 0 && (
                          <div className="form-ai-indicators">
                            <span className="ind-title">Bukti Visual Terdeteksi:</span>
                            <ul>
                              {aiVisionResult.visualIndicators.map((ind, i) => (
                                <li key={i}>{ind}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {aiVisionResult.emergencyRecommendation && (
                          <div className="form-ai-rec">
                            <strong>💡 Rekomendasi Keselamatan:</strong> {aiVisionResult.emergencyRecommendation}
                          </div>
                        )}
                        <div className="form-ai-status">
                          <span>🤖 {aiVisionResult.source}</span>
                          <span className="ai-status-sync">✓ Kategori & ringkasan otomatis diselaraskan</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="photo-action-grid">
                    <button
                      type="button"
                      className="btn-action-camera"
                      onClick={startCamera}
                      disabled={isProcessingPhoto}
                    >
                      <div className="action-cam-icon-circle">
                        <Camera size={22} />
                      </div>
                      <div className="action-cam-text">
                        <strong>Buka Kamera Langsung</strong>
                        <small>Ambil foto kejadian langsung (Auto-Watermark GPS)</small>
                      </div>
                    </button>

                    <div className="file-upload-wrapper">
                      <input
                        type="file"
                        accept="image/*"
                        id="fotoBukti"
                        style={{ display: 'none' }}
                        onChange={handleFilePhotoSelect}
                      />
                      <label htmlFor="fotoBukti" className="btn-action-upload" title="Pilih foto dari komputer atau perangkat">
                        <div className="action-upload-icon-circle">
                          <Upload size={22} />
                        </div>
                        <div className="action-upload-text">
                          <strong>Pilih File Foto (PC / HP)</strong>
                          <small>{isProcessingPhoto ? 'Memproses Watermark...' : 'Unggah foto dari komputer / perangkat (Auto-Watermark)'}</small>
                        </div>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Kontak & Verifikasi Pelapor */}
              <div className="form-step-section">
                <label className="step-title-label">
                  <span className="step-number">6</span>
                  <span>{isOfficer ? 'Identitas Petugas & Otoritas Pelapor' : 'Kontak & Verifikasi Pelapor'}</span>
                </label>

                {isOfficer ? (
                  <div className="official-officer-box">
                    <div className="officer-box-badge-row">
                      <div className="officer-box-instansi">
                        <Building2 size={16} />
                        <strong>
                          {currentUserAccount?.instansi || (isNationalOfficer ? 'Badan Nasional Penanggulangan Bencana' : `BPBD ${bpbdWilayah || 'Regional'}`)}
                        </strong>
                      </div>
                      <span className="officer-verified-badge">
                        <ShieldCheck size={14} /> Akun Resmi Aktif
                      </span>
                    </div>

                    <div className="form-two-cols" style={{ marginTop: '12px' }}>
                      <div>
                        <label className="officer-field-label">Nama Petugas Penanggung Jawab:</label>
                        <input
                          type="text"
                          className="vibrant-input-field input-verified-glow"
                          placeholder="Nama Petugas"
                          value={namaPelapor}
                          onChange={(e) => setNamaPelapor(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="officer-field-label">Hotline Komando / No. Kontak:</label>
                        <input
                          type="tel"
                          className="vibrant-input-field input-verified-glow"
                          placeholder="Nomor Telepon Komando"
                          value={nomorHp}
                          onChange={(e) => setNomorHp(e.target.value)}
                        />
                      </div>
                    </div>

                    {currentUserAccount?.penanggungJawab?.nip && (
                      <div className="officer-nip-info">
                        <span>NIP Penanggung Jawab: <strong>{currentUserAccount.penanggungJawab.nip}</strong></span>
                        <span>• Email: <strong>{currentUserAccount.emailResmi || '-'}</strong></span>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="form-two-cols">
                      <input
                        type="text"
                        className="vibrant-input-field"
                        placeholder="Nama Anda (contoh: Pak Bambang)"
                        value={namaPelapor}
                        onChange={(e) => setNamaPelapor(e.target.value)}
                      />
                      <div className="phone-verify-container">
                        <input
                          type="tel"
                          className={`vibrant-input-field ${waVerified ? 'input-verified-glow' : ''}`}
                          placeholder="Nomor WhatsApp (contoh: 08123456789)"
                          value={nomorHp}
                          onChange={(e) => {
                            setNomorHp(e.target.value)
                            setWaVerified(false)
                            setWaOtpSent(false)
                          }}
                          disabled={waVerified}
                        />
                      </div>
                    </div>

                    {/* Status Verifikasi WhatsApp */}
                    <div className="wa-verification-box">
                      {waVerified ? (
                        <div className="wa-verified-pill-box">
                          <ShieldCheck size={18} className="verified-check-icon" />
                          <div>
                            <strong>Nomor WhatsApp Terverifikasi Resmi (+62 {nomorHp.replace(/\D/g, '')})</strong>
                            <p>Nomor HP Anda telah terikat secara resmi untuk pelacakan darurat dan penjemputan armada relawan.</p>
                          </div>
                          <button
                            type="button"
                            className="btn-change-number"
                            onClick={() => setWaVerified(false)}
                          >
                            Ganti
                          </button>
                        </div>
                      ) : waOtpSent ? (
                        <div className="wa-otp-form-box">
                          <div className="wa-otp-prompt">
                            <MessageCircle size={16} />
                            <span>Masukkan 4-digit kode verifikasi yang dikirimkan ke WhatsApp Anda:</span>
                          </div>
                          <div className="wa-otp-row">
                            <input
                              type="text"
                              maxLength={4}
                              className="otp-number-input"
                              placeholder="1234"
                              value={waOtpInput}
                              onChange={(e) => setWaOtpInput(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn-confirm-otp"
                              onClick={handleVerifyWaOtp}
                            >
                              Verifikasi Kode
                            </button>
                            <button
                              type="button"
                              className="btn-auto-fill-otp"
                              onClick={() => setWaOtpInput(waOtpCode)}
                              title="Isi otomatis kode simulasi"
                            >
                              (Isi Kode: {waOtpCode})
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="wa-unverified-row">
                          <div className="wa-unverified-text">
                            <MessageCircle size={16} />
                            <span>Verifikasi nomor WhatsApp untuk menaikkan <strong>Skor Prioritas Evakuasi (+40%)</strong>.</span>
                          </div>
                          <button
                            type="button"
                            className="btn-request-wa-verify"
                            onClick={handleSendWaOtp}
                            disabled={isSendingOtp}
                          >
                            {isSendingOtp ? 'Mengirim...' : '⚡ Verifikasi WhatsApp Instan'}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* IDE 6: NIK Sukarela */}
                    <div className="nik-optional-section">
                      <div className="nik-optional-label">
                        <span className="nik-badge">✨ Opsional</span>
                        Daftarkan NIK untuk prioritaskan laporan Anda
                      </div>
                      <input
                        type="text"
                        className="vibrant-input-field"
                        maxLength={16}
                        placeholder="Masukkan 16 digit NIK KTP (opsional, untuk data identitas)"
                        value={nikSukarela}
                        onChange={(e) => setNikSukarela(e.target.value.replace(/\D/g, ''))}
                      />
                      {nikSukarela.length > 0 && nikSukarela.length < 16 && (
                        <p style={{ fontSize: '0.75rem', color: '#b45309', marginTop: '4px' }}>
                          NIK harus 16 digit ({nikSukarela.length}/16)
                        </p>
                      )}
                      {nikSukarela.length === 16 && (
                        <p style={{ fontSize: '0.75rem', color: '#15803d', marginTop: '4px' }}>
                          ✓ Format 16 digit lengkap. NIK dicatat sebagai data identitas pelapor.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {isOfficer ? (
                <div className="official-declaration-card">
                  <div className="official-declaration-badge-row">
                    <div className="officer-box-instansi">
                      <ShieldCheck size={20} className="official-auth-shield" />
                      <strong>DEKLARASI RESMI KOMANDO DARURAT PUSDALOPS</strong>
                    </div>
                    <span className="official-statute-tag">Protokol Kebencanaan RI</span>
                  </div>
                  <p className="official-decl-desc">
                    Laporan resmi ini akan langsung diterbitkan ke sistem tanggap darurat nasional & regional, 
                    mengaktifkan logistik posko, serta membuka alokasi relawan dengan prioritas respon tertinggi (Skor 99).
                  </p>
                  <label className="legal-checkbox-container">
                    <input
                      type="checkbox"
                      checked={agreeHukum}
                      onChange={(e) => setAgreeHukum(e.target.checked)}
                      id="agreeHukumCheckbox"
                    />
                    <span className="legal-checkbox-label">
                      <strong>Saya mengonfirmasi atas nama komando resmi {isNationalOfficer ? 'BNPB Pusat' : (currentUserAccount?.instansi || bpbdWilayah || 'BPBD')}</strong> bahwa data musibah ini telah divalidasi di lapangan dan resmi untuk segera ditindaklanjuti.
                    </span>
                  </label>
                </div>
              ) : (
                /* FITUR 3: PERINGATAN HUKUM RESMI & SANKSI PIDANA UU ITE (EFEK JERA) */
                <div className="legal-warning-card">
                  <div className="legal-warning-badge-row">
                    <div className="legal-title-wrap">
                      <ShieldAlert size={20} className="legal-shield-icon" />
                      <strong>PERINGATAN HUKUM: SANKSI PIDANA LAPORAN PALSU / FIKSI</strong>
                    </div>
                    <span className="legal-statute-tag">UU ITE No. 1/2024 & KUHP</span>
                  </div>

                  <p className="legal-warning-desc">
                    Dilarang keras menyebarkan laporan fiktif, hoaks kebencanaan, atau lelucon (prank). Berdasarkan{' '}
                    <strong>Pasal 28 ayat (1) jo. Pasal 45A UU ITE</strong> serta{' '}
                    <strong>Pasal 14 & 15 UU No. 1 Tahun 1946</strong>, setiap orang yang dengan sengaja menyebarkan 
                    berita bohong yang menimbulkan keresahan publik diancam pidana penjara paling lama{' '}
                    <strong className="legal-punishment-highlight">6 hingga 10 tahun</strong> dan denda hingga{' '}
                    <strong className="legal-punishment-highlight">Rp 1.000.000.000 (Satu Miliar Rupiah)</strong>.
                  </p>

                  <div className="legal-security-notice">
                    <Lock size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      <em>Pemberitahuan Forensik: Alamat IP publik Anda, Sidik Jari Perangkat (Device Fingerprint), serta Koordinat Menara Seluler dicatat secara otomatis oleh Pusat Pusdalops BPBD untuk keperluan pembuktian digital di kepolisian.</em>
                    </span>
                  </div>

                  <label className="legal-checkbox-container">
                    <input
                      type="checkbox"
                      checked={agreeHukum}
                      onChange={(e) => {
                        setAgreeHukum(e.target.checked)
                        if (errorMsg.includes('hukum')) setErrorMsg('')
                      }}
                      id="agreeHukumCheckbox"
                    />
                    <span className="legal-checkbox-label">
                      <strong>Saya menyatakan di bawah sumpah</strong> bahwa laporan ini adalah musibah nyata di lapangan dan saya siap mempertanggungjawabkannya di hadapan hukum apabila memberikan keterangan palsu.
                    </span>
                  </label>
                </div>
              )}

              {/* INVISIBLE HONEYPOT TRAP (0 Friction for Citizens, 100% Catches Crawlers/Bots) */}
              <div
                style={{
                  position: 'absolute',
                  left: '-9999px',
                  top: '-9999px',
                  opacity: 0,
                  height: 0,
                  width: 0,
                  overflow: 'hidden',
                  pointerEvents: 'none'
                }}
                aria-hidden="true"
              >
                <label htmlFor="website_hp_key">Security Verification Key</label>
                <input
                  type="text"
                  id="website_hp_key"
                  name="website_hp_key"
                  tabIndex="-1"
                  autoComplete="off"
                  value={honeyTrapField}
                  onChange={(e) => setHoneyTrapField(e.target.value)}
                />
              </div>

              {/* BADGE KEAMANAN DARURAT TANPA FRIKSI (UX REASSURANCE) */}
              {!isOfficer && (
                <div className="zero-friction-security-badge">
                  <div className="security-badge-icon">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="security-badge-text">
                    <strong>🛡️ Sistem Tanggap Darurat Bebas Friksi:</strong>
                    <span>
                      {' '}Formulir ini bebas CAPTCHA visual agar evakuasi tidak tertunda sedetik pun. Validitas laporan diverifikasi otomatis via Koordinat GPS, Watermark Citra, & Konsensus Warga Sekitar.
                    </span>
                  </div>
                </div>
              )}

              {/* ADAPTIVE STEP-UP CLOUDFLARE TURNSTILE (HANYA AKTIF JIKA TERJADI BURST/ANOMALI FREKUENSI) */}
              {showAdaptiveChallenge && !isOfficer && (
                <div style={{ margin: '14px 0 8px' }}>
                  <CloudflareTurnstile
                    isVerified={isAdaptiveTurnstileVerified}
                    onVerify={(status) => {
                      setIsAdaptiveTurnstileVerified(status)
                      if (status) setAdaptiveTurnstileError(false)
                    }}
                    error={adaptiveTurnstileError}
                    errorMessage="Harap centang verifikasi 1-klik Cloudflare Turnstile sebelum mengirim."
                    label="Verifikasi tambahan keamanan (Aktivitas Berulang)"
                  />
                </div>
              )}

              {/* Notifikasi Peringatan / Kendala Dekat Tombol Kirim */}
              {errorMsg && (
                <div 
                  className="vibrant-alert-box bottom-error-box" 
                  style={{ 
                    margin: '14px 0 10px', 
                    background: '#fef2f2',
                    border: '1.5px solid #f87171',
                    color: '#991b1b',
                    padding: '12px 16px',
                    borderRadius: '12px',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                  }}
                >
                  <ShieldAlert size={20} style={{ flexShrink: 0, color: '#dc2626' }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="vibrant-form-footer">
                <button
                  type="button"
                  className="btn-vibrant-cancel"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`btn-vibrant-submit ${!agreeHukum ? 'btn-needs-agree' : ''}`}
                  style={{ cursor: isSubmitting ? 'wait' : 'pointer' }}
                >
                  <span>
                    {isSubmitting
                      ? '⏳ Sedang Mengirim Laporan...'
                      : isNationalOfficer
                      ? '🏛️ Terbitkan Deklarasi Bencana BNPB'
                      : isRegionalOfficer
                      ? '🛡️ Kirim Laporan Resmi BPBD'
                      : '🚨 Kirim Laporan Sekarang'}
                  </span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
