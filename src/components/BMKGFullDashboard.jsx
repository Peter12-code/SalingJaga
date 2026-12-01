import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getUpcoming24hForecast } from './BMKGLiveWidget'
import { useApp } from '../context/AppContext'
import { ACTIVE_VOLCANOES } from '../data/dummyData'
import {
  MapPin,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Wind,
  Droplets,
  Radio,
  ExternalLink,
  ChevronDown,
  Navigation,
  Activity,
  CloudRain,
  Eye,
  X,
  Sun,
  Gauge,
  Compass,
  Waves,
  Phone,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Flame,
  Mountain,
  Thermometer,
  Layers,
  ShieldAlert,
  Info,
  ArrowUpRight,
  Anchor,
  Trees,
  Cloud,
  CloudSun,
  CloudLightning,
  CloudDrizzle,
  Calendar
} from 'lucide-react'
import './BMKGFullDashboard.css'
import { API_BASE } from '../config/api'

// Data simulasi pintu air / sensor debit sungai (AWLR - Automatic Water Level Recorder)
const WATER_LEVEL_SENSORS = [
  {
    id: 'awlr-01',
    nama: 'Pintu Air Sepuluh Cisadane',
    lokasi: 'Kota Tangerang, Banten',
    regionKey: 'banten',
    sungai: 'Daerah Aliran Sungai (DAS) Cisadane',
    ketinggianCm: 1210,
    ketinggianFormatted: '12.10 meter',
    debitAir: '185 m³/detik',
    statusSiaga: 'Siaga 3 (Waspada)',
    levelClass: 'siaga-3',
    ambangBatas: { normal: 1150, waspada: 1250, siaga: 1350, bahaya: 1400 },
    rasioPersen: 68,
    tren: 'Meningkat perlahan (+5cm / jam)',
    terakhirUpdate: '10 menit yang lalu'
  },
  {
    id: 'awlr-02',
    nama: 'Bendung Katulampa Bogor',
    lokasi: 'Kota Bogor, Jawa Barat',
    regionKey: 'jabar',
    sungai: 'Hulu Sungai Ciliwung',
    ketinggianCm: 65,
    ketinggianFormatted: '65 cm',
    debitAir: '42 m³/detik',
    statusSiaga: 'Siaga 4 (Normal)',
    levelClass: 'siaga-4',
    ambangBatas: { normal: 80, waspada: 150, siaga: 200, bahaya: 250 },
    rasioPersen: 32,
    tren: 'Stabil',
    terakhirUpdate: '15 menit yang lalu'
  },
  {
    id: 'awlr-03',
    nama: 'Pintu Air Manggarai',
    lokasi: 'Jakarta Selatan, DKI Jakarta',
    regionKey: 'banten',
    sungai: 'Aliran Ciliwung & Banjir Kanal Barat',
    ketinggianCm: 680,
    ketinggianFormatted: '6.80 meter',
    debitAir: '120 m³/detik',
    statusSiaga: 'Siaga 4 (Normal)',
    levelClass: 'siaga-4',
    ambangBatas: { normal: 750, waspada: 850, siaga: 950, bahaya: 1050 },
    rasioPersen: 45,
    tren: 'Surut (-3cm / jam)',
    terakhirUpdate: '8 menit yang lalu'
  },
  {
    id: 'awlr-04',
    nama: 'Sensor Aliran Batang Anai',
    lokasi: 'Kab. Agam / Padang Pariaman, Sumbar',
    regionKey: 'sumbar',
    sungai: 'Aliran Lahar Dingin Gunung Marapi',
    ketinggianCm: 145,
    ketinggianFormatted: '1.45 meter',
    debitAir: '88 m³/detik',
    statusSiaga: 'Siaga 3 (Waspada Lahar)',
    levelClass: 'siaga-3',
    ambangBatas: { normal: 120, waspada: 160, siaga: 220, bahaya: 300 },
    rasioPersen: 58,
    tren: 'Meningkat pasca hujan di puncak',
    terakhirUpdate: '5 menit yang lalu'
  },
  {
    id: 'awlr-05',
    nama: 'Sensor Aliran Lahar Wai Reno / Dulipali',
    lokasi: 'Kec. Wulanggitang, Kab. Flores Timur, NTT',
    regionKey: 'ntt',
    sungai: 'DAS Aliran Lahar Hujan G. Lewotobi',
    ketinggianCm: 175,
    ketinggianFormatted: '1.75 meter',
    debitAir: '92 m³/detik',
    statusSiaga: 'Siaga 2 (Kritis Lahar Hujan)',
    levelClass: 'siaga-2',
    ambangBatas: { normal: 100, waspada: 150, siaga: 200, bahaya: 250 },
    rasioPersen: 75,
    tren: 'Arus pekat pasir & abu vulkanik',
    terakhirUpdate: '3 menit yang lalu'
  },
  {
    id: 'awlr-06',
    nama: 'Pintu Air Sungai Karang Mumus',
    lokasi: 'Kota Samarinda, Kalimantan Timur',
    regionKey: 'kaltim',
    sungai: 'Daerah Aliran Sungai (DAS) Mahakam',
    ketinggianCm: 215,
    ketinggianFormatted: '2.15 meter',
    debitAir: '108 m³/detik',
    statusSiaga: 'Siaga 3 (Waspada Pasang)',
    levelClass: 'siaga-3',
    ambangBatas: { normal: 180, waspada: 230, siaga: 280, bahaya: 320 },
    rasioPersen: 64,
    tren: 'Dipengaruhi pasang muara Mahakam',
    terakhirUpdate: '12 menit yang lalu'
  },
  {
    id: 'awlr-07',
    nama: 'Sensor Muka Air Muara Palu',
    lokasi: 'Kota Palu & Sigi, Sulawesi Tengah',
    regionKey: 'sulteng',
    sungai: 'Muara Sungai Palu (Jembatan Palu IV)',
    ketinggianCm: 115,
    ketinggianFormatted: '1.15 meter',
    debitAir: '62 m³/detik',
    statusSiaga: 'Siaga 4 (Normal)',
    levelClass: 'siaga-4',
    ambangBatas: { normal: 150, waspada: 220, siaga: 290, bahaya: 350 },
    rasioPersen: 35,
    tren: 'Normal stabil',
    terakhirUpdate: '18 menit yang lalu'
  },
  {
    id: 'awlr-08',
    nama: 'Sensor Hulu DAS Citarum Cianjur',
    lokasi: 'Cugenang, Kab. Cianjur, Jawa Barat',
    regionKey: 'jabar',
    sungai: 'DAS Citarum & Cikundul Lereng Cianjur',
    ketinggianCm: 165,
    ketinggianFormatted: '1.65 meter',
    debitAir: '75 m³/detik',
    statusSiaga: 'Siaga 3 (Waspada Longsor)',
    levelClass: 'siaga-3',
    ambangBatas: { normal: 130, waspada: 180, siaga: 240, bahaya: 300 },
    rasioPersen: 56,
    tren: 'Arus deras pasca hujan lereng',
    terakhirUpdate: '14 menit yang lalu'
  },
  {
    id: 'awlr-09',
    nama: 'Pintu Air Jagir Wonokromo',
    lokasi: 'Kota Surabaya, Jawa Timur',
    regionKey: 'jabar',
    sungai: 'Sistem Pengendali Banjir Kali Mas',
    ketinggianCm: 185,
    ketinggianFormatted: '1.85 meter',
    debitAir: '82 m³/detik',
    statusSiaga: 'Siaga 4 (Normal)',
    levelClass: 'siaga-4',
    ambangBatas: { normal: 220, waspada: 280, siaga: 330, bahaya: 380 },
    rasioPersen: 38,
    tren: 'Stabil teratur',
    terakhirUpdate: '20 menit yang lalu'
  }
]

// Preset kota / wilayah cepat se-Indonesia
const POPULAR_CITIES = [
  { name: 'Kota Tangerang', adm4: '36.71.01.1001', provinsi: 'Banten', lat: -6.1783, lng: 106.6318, regionKey: 'banten' },
  { name: 'DKI Jakarta', adm4: '31.71.01.1001', provinsi: 'DKI Jakarta', lat: -6.2088, lng: 106.8456, regionKey: 'banten' },
  { name: 'Kab. Agam (Marapi)', adm4: '13.06.01.2001', provinsi: 'Sumatera Barat', lat: -0.3200, lng: 100.3700, regionKey: 'sumbar' },
  { name: 'Flores Timur (Lewotobi)', adm4: '53.11.01.2001', provinsi: 'Nusa Tenggara Timur', lat: -8.5300, lng: 122.7800, regionKey: 'ntt' },
  { name: 'Kota Palu & Sigi', adm4: '72.71.01.1001', provinsi: 'Sulawesi Tengah', lat: -0.9000, lng: 119.8700, regionKey: 'sulteng' },
  { name: 'Kota Samarinda', adm4: '64.72.01.1001', provinsi: 'Kalimantan Timur', lat: -0.5022, lng: 117.1536, regionKey: 'kaltim' },
  { name: 'Kab. Cianjur', adm4: '32.03.01.2001', provinsi: 'Jawa Barat', lat: -6.8200, lng: 107.1400, regionKey: 'jabar' },
  { name: 'Kota Surabaya', adm4: '35.78.01.1001', provinsi: 'Jawa Timur', lat: -7.2575, lng: 112.7521, regionKey: 'jabar' },
  { name: 'Kota Medan', adm4: '12.71.01.1001', provinsi: 'Sumatera Utara', lat: 3.5952, lng: 98.6722, regionKey: 'sumbar' },
  { name: 'Kota Makassar', adm4: '73.71.01.1001', provinsi: 'Sulawesi Selatan', lat: -5.1477, lng: 119.4327, regionKey: 'sulteng' }
]

// Helper untuk render ikon cuaca per jam yang tangguh (anti broken image)
const renderHourlyWeatherIcon = (kondisi) => {
  const k = (kondisi || '').toLowerCase()
  if (k.includes('petir') || k.includes('badai') || k.includes('kilat')) {
    return <CloudLightning size={28} className="slot-weather-icon lightning" />
  }
  if (k.includes('lebat') || k.includes('deras')) {
    return <CloudRain size={28} className="slot-weather-icon rain-heavy" />
  }
  if (k.includes('hujan') || k.includes('gerimis')) {
    return <CloudDrizzle size={28} className="slot-weather-icon rain" />
  }
  if (k.includes('cerah berawan') || k.includes('sebagian')) {
    return <CloudSun size={28} className="slot-weather-icon cloud-sun" />
  }
  if (k.includes('cerah') || k.includes('panas') || k.includes('terik')) {
    return <Sun size={28} className="slot-weather-icon sun" />
  }
  if (k.includes('kabut') || k.includes('asap') || k.includes('abu')) {
    return <Wind size={28} className="slot-weather-icon haze" />
  }
  return <Cloud size={28} className="slot-weather-icon cloud" />
}

export default function BMKGFullDashboard({ onOpenReportForm, activeRegion, onRegionChange, onNavigateToMap }) {
  const { setCitizenTab, setSelectedId } = useApp ? useApp() : {}
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('prompting') // 'prompting' | 'granted' | 'denied' | 'manual'
  const [userCoords, setUserCoords] = useState(null)
  const [selectedCity, setSelectedCity] = useState(POPULAR_CITIES[0])
  const [showShakemapModal, setShowShakemapModal] = useState(false)
  const [selectedVolcanoForMap, setSelectedVolcanoForMap] = useState(null)
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const [activeCategory, setActiveCategory] = useState('all') // 'all' | 'cuaca' | 'udara' | 'gunung' | 'karhutla' | 'rob' | 'sungai' | 'gempa'

  // Fetch BMKG & Open Data Multi-Hazard
  const fetchBMKGData = useCallback(async (lat, lng, adm4 = '', cityObj = null) => {
    setLoading(true)
    const targetCity = cityObj || selectedCity || POPULAR_CITIES[0]
    const targetLat = lat !== undefined && lat !== null ? lat : targetCity.lat
    const targetLng = lng !== undefined && lng !== null ? lng : targetCity.lng
    const targetAdm4 = adm4 || targetCity.adm4

    try {
      let url = `${API_BASE}/bmkg/live`
      const params = new URLSearchParams()
      if (targetAdm4) params.append('adm4', targetAdm4)
      if (targetLat !== undefined) params.append('lat', targetLat)
      if (targetLng !== undefined) params.append('lng', targetLng)
      if (params.toString()) url += `?${params.toString()}`

      const res = await fetch(url)
      if (!res.ok) throw new Error('Gagal memuat API backend BMKG & Open Data')
      const result = await res.json()
      setData(result)
      setLastRefreshed(new Date())
    } catch (err) {
      console.warn('Backend BMKG offline/lambat, menggunakan telemetri cadangan lokal...', err)
      try {
        const directGempa = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json')
          .then(r => r.json())
          .catch(() => null)

        // Hitung jarak gempa ke target kota
        let distanceKm = 150
        if (directGempa?.Infogempa?.gempa?.Coordinates && targetLat && targetLng) {
          const [gLat, gLng] = directGempa.Infogempa.gempa.Coordinates.split(',').map(s => parseFloat(s.trim()))
          if (!isNaN(gLat) && !isNaN(gLng)) {
            distanceKm = Math.round(Math.hypot((targetLat - gLat) * 111, (targetLng - gLng) * 111))
          }
        }

        // Tentukan data cuaca & ISPU spesifik berdasarkan nama kota yang diklik
        const cityName = targetCity.name.toLowerCase()
        const isFlores = cityName.includes('flores') || cityName.includes('lewotobi')
        const isAgam = cityName.includes('agam') || cityName.includes('marapi')
        const isSamarinda = cityName.includes('samarinda') || cityName.includes('kaltim')
        const isPalu = cityName.includes('palu') || cityName.includes('sigi')
        const isCianjur = cityName.includes('cianjur')
        const isJakarta = cityName.includes('jakarta')
        const isSurabaya = cityName.includes('surabaya')

        setData({
          region: {
            name: targetCity.name,
            provinsi: targetCity.provinsi,
            adm4: targetCity.adm4,
            lat: targetLat,
            lng: targetLng
          },
          gempa: {
            terbaru: {
              ...(directGempa?.Infogempa?.gempa || {
                Magnitude: '5.2',
                Tanggal: 'Hari Ini',
                Jam: '12:30 WIB',
                Wilayah: 'Barat Daya Selat Sunda',
                Kedalaman: '18 km',
                Potensi: 'TIDAK BERPOTENSI TSUNAMI',
                Coordinates: '-6.85, 105.12'
              }),
              distanceKm,
              alertLevel: distanceKm < 150 ? 'bahaya' : distanceKm < 350 ? 'waspada' : 'aman',
              alertLabel: distanceKm < 150 ? 'Dekat Episentrum (<150km)' : 'Terkoneksi InaTEWS BMKG',
              shakemapUrl: directGempa?.Infogempa?.gempa?.Shakemap
                ? `https://data.bmkg.go.id/DataMKG/TEWS/${directGempa.Infogempa.gempa.Shakemap}`
                : null
            },
            dirasakan: []
          },
          cuaca: {
            saatIni: {
              suhu: isAgam ? 23 : isCianjur ? 24 : isFlores ? 30 : isSamarinda ? 33 : isSurabaya ? 34 : isPalu ? 32 : isJakarta ? 31 : 29,
              kondisi: isFlores ? 'Berawan Tebal & Abu Vulkanik' : isAgam ? 'Hujan Sedang / Kabut' : isSamarinda ? 'Berawan Panas / Asap Tipis' : isPalu ? 'Cerah Terik Teluk' : isSurabaya ? 'Cerah Panas' : isJakarta ? 'Berawan Tebal' : 'Hujan Ringan Berkala',
              kelembapan: isAgam ? 94 : isCianjur ? 88 : isFlores ? 72 : isSamarinda ? 66 : isSurabaya ? 62 : 82,
              kecepatanAngin: isFlores ? 18 : isJakarta ? 14 : isSamarinda ? 9 : 12,
              arahAngin: isFlores ? 'Tenggara (SE)' : isAgam ? 'Timur Laut (NE)' : 'Barat Daya (SW)',
              risikoBanjir: isAgam ? 'Tinggi (Lahar Hujan)' : isFlores ? 'Waspada Lahar' : isSamarinda ? 'Sedang' : isJakarta ? 'Sedang' : 'Sedang',
              peringatanCuaca: isFlores
                ? 'STATUS AWAS LEVEL IV: Kolom erupsi abu vulkanik pekat G. Lewotobi mencapai 3.000 meter. Wajib steril radius 7 km!'
                : isAgam
                ? 'SIAGA LAHAR DINGIN: Terdeteksi curah hujan intensif di lereng Gunung Marapi. Jauhi bantaran DAS Batang Anai!'
                : isSamarinda
                ? 'WASPADA KARHUTLA: Terdeteksi 14 titik panas di gambut. Waspada penurunan visibilitas dan pasang Sungai Mahakam.'
                : isPalu
                ? 'Cuaca terik di pesisir Teluk Palu. Suhu menyengat siang hari, waspadai angin lokal perbukitan Sigi.'
                : isJakarta
                ? 'Waspada potensi hujan petir di Jakarta Selatan/Timur sore hari, serta pasang rob laut pesisir utara.'
                : `Waspada potensi hujan sedang disertai petir di sore hari di wilayah ${targetCity.name}.`
            },
            prakiraan: []
          },
          kualitasUdara: {
            ispu: isFlores ? 168 : isAgam ? 142 : isSamarinda ? 110 : isJakarta ? 122 : isPalu ? 48 : 88,
            kategori: isFlores ? 'Tidak Sehat' : isAgam || isSamarinda || isJakarta ? 'Tidak Sehat Bagi Kelompok Sensitif' : isPalu ? 'Baik' : 'Sedang',
            levelClass: isFlores ? 'tidak-sehat' : isAgam || isSamarinda || isJakarta ? 'sensitif' : isPalu ? 'baik' : 'sedang',
            pm25: isFlores ? 88 : isAgam ? 64 : isSamarinda ? 52 : isJakarta ? 56 : isPalu ? 14 : 42,
            pm10: isFlores ? 110 : isAgam ? 92 : isSamarinda ? 70 : isJakarta ? 72 : 58,
            so2: isFlores ? 45 : isAgam ? 38 : 18,
            co: isSamarinda ? 28 : 14,
            o3: 35,
            no2: 22,
            polutanDominan: isFlores ? 'PM2.5 (Debu Abu Vulkanik)' : isAgam ? 'PM2.5 & Gas Vulkanik' : isSamarinda ? 'PM2.5 (Asap Karhutla)' : 'PM2.5',
            stasiun: isFlores ? 'Sensor Udara Darurat BPBD Flores Timur' : isAgam ? 'Stasiun GAW Koto Tabang BMKG Agam' : `Stasiun Pemantau KLHK - ${targetCity.name}`,
            rekomendasiKesehatan: isFlores
              ? 'Wajib kenakan masker medis/N95 dan kacamata pelindung dari guyuran pasir abu vulkanik.'
              : isAgam
              ? 'Kelompok rentan (anak & lansia) wajib memakai masker saat di luar rumah karena gas & debu lereng Marapi.'
              : isSamarinda
              ? 'Terdeteksi partikulat asap karhutla. Disarankan mengenakan masker saat bau asap menyengat.'
              : 'Kualitas udara sedang dapat diterima oleh mayoritas warga. Kelompok rentan kurangi aktivitas berat di luar.',
            sumber: 'KLHK ISPUnet & BMKG'
          },
          gunungApi: [
            {
              id: 'volcano-lewotobi',
              nama: 'Gunung Lewotobi Laki-laki',
              lokasi: 'Kab. Flores Timur, NTT',
              level: 'Level IV (AWAS)',
              levelClass: 'level-4-awas',
              radiusBahayaKm: 7.0,
              radiusSektoralKm: 8.0,
              distanceFromUserKm: isFlores ? 4 : 1420,
              keterangan: 'Erupsi abu vulkanik pekat mencapai 1.500 - 3.000 meter. Potensi awan panas letusan.',
              rekomendasi: 'Zona steril 7 km dari puncak kawah. Warga sekitar lembah sungai mewaspadai potensi lahar hujan deras.',
              statusVONA: 'RED / ORANGE',
              posPengamatan: 'Pos PGA Pululera Wulanggitang',
              terakhirUpdate: 'PVMBG MAGMA Indonesia'
            },
            {
              id: 'volcano-marapi',
              nama: 'Gunung Marapi',
              lokasi: 'Kab. Agam & Tanah Datar, Sumbar',
              level: 'Level III (SIAGA)',
              levelClass: 'level-3-siaga',
              radiusBahayaKm: 4.5,
              radiusSektoralKm: 4.5,
              distanceFromUserKm: isAgam ? 8 : 980,
              keterangan: 'Aktivitas vulkanik eksplosif freatik berkala. Emisi gas SO2 dan debu vulkanik.',
              rekomendasi: 'Dilarang beraktivitas dalam radius 4.5 km dari kawah Verbeek. Waspada banjir lahar dingin di sepanjang DAS Batang Anai.',
              statusVONA: 'ORANGE',
              posPengamatan: 'Pos PGA Marapi Bukittinggi',
              terakhirUpdate: 'PVMBG Bukittinggi'
            },
            {
              id: 'volcano-merapi',
              nama: 'Gunung Merapi',
              lokasi: 'Sleman, Magelang, Klaten (DIY & Jateng)',
              level: 'Level III (SIAGA)',
              levelClass: 'level-3-siaga',
              radiusBahayaKm: 5.0,
              radiusSektoralKm: 7.0,
              distanceFromUserKm: 450,
              keterangan: 'Awan panas guguran dan guguran lava pijar aktif meluncur ke Kali Bebeng dan Kali Krasak.',
              rekomendasi: 'Radius bahaya 5 km di Kali Boyong dan 7 km di Kali Bedog, Krasak, Bebeng.',
              statusVONA: 'ORANGE',
              posPengamatan: 'Balai BPPTKG Yogyakarta',
              terakhirUpdate: 'BPPTKG / PVMBG'
            }
          ].sort((a, b) => a.distanceFromUserKm - b.distanceFromUserKm),
          karhutla: {
            totalHotspot24Jam: 42,
            statusSiaga: 'Waspada Karhutla Musiman',
            satelitPenginderaan: 'Satelit Terra/Aqua (MODIS), SNPP & NOAA-20 (VIIRS)',
            confidenceBreakdown: {
              tinggi: 26,
              sedang: 13,
              rendah: 3
            },
            ffmcStatus: 'Sangat Mudah Terbakar',
            ffmcLevelDesc: 'Gambut Kering & Lapisan Serasah Rawan Terpantik Api',
            sebaranAsapLintasBatas: 'Nihil (Zero Transboundary Haze)',
            sebaranProvinsi: [
              { provinsi: 'Kalimantan Timur', jumlah: 14, tingkatKepercayaan: 'Tinggi (High)', kondisiAsap: 'Asap terisolir di area perkebunan' },
              { provinsi: 'Kalimantan Tengah', jumlah: 12, tingkatKepercayaan: 'Tinggi (High)', kondisiAsap: 'Lahan gambut pesisir selatan terpantau berasap tipis' },
              { provinsi: 'Kalimantan Barat', jumlah: 7, tingkatKepercayaan: 'Sedang', kondisiAsap: 'Titik api tersebar sporadis di perbatasan' },
              { provinsi: 'Sumatera Selatan', jumlah: 6, tingkatKepercayaan: 'Sedang', kondisiAsap: 'Terkendali pasca penurunan hujan lokal' },
              { provinsi: 'Riau', jumlah: 3, tingkatKepercayaan: 'Rendah', kondisiAsap: 'Nihil kepulan asap pekat lintas wilayah' }
            ],
            indeksKerawananBMKG: 'Mudah Terbakar di Lahan Gambut Pesisir Timur',
            rekomendasi: 'Dilarang membuka lahan dengan metode pembakaran. Pantauan satelit mendeteksi nihil asap lintas batas ke negara tetangga. Warga di sekitar koridor hotspot diimbau membatasi aktivitas luar ruang dan mengenakan masker partikulat apabila tercium bau asap pekat.',
            sumber: 'SiPongi KLHK & Citra Satelit LAPAN/BRIN'
          },
          maritimRob: {
            status: 'Peringatan Dini Pasang Maksimum & Potensi Rob',
            faseBulan: 'Fase Bulan Baru & Perigee (Bulan di Titik Terdekat)',
            siklusPasang: 'Pasang Naik Menuju Puncak (Spring Tide)',
            ketinggianPasangMaks: '+1.10 s/d +1.35 m MSL',
            tinggiGelombangPesisir: '0.75 - 1.50 meter (Sedang)',
            kecepatanArus: '25 - 45 cm/dtk ke arah Timur',
            wilayahRentan: [
              {
                id: 'rob-jkt',
                nama: 'Pesisir Utara Jakarta & Banten',
                detailLokasi: 'Muara Baru, Pluit, Kamal Muara & Sunda Kelapa',
                jamPasangPuncak: '08:00 - 12:00 WIB',
                ketinggianGenangan: '15 - 40 cm',
                risiko: 'Waspada Tinggi',
                levelClass: 'danger',
                statusTanggul: 'Polder Muara Baru Aktif'
              },
              {
                id: 'rob-smg',
                nama: 'Pesisir Pantura Jateng (Semarang - Demak)',
                detailLokasi: 'Tanjung Emas, Genuk, Sayung Demak & Pekalongan',
                jamPasangPuncak: '13:00 - 17:00 WIB',
                ketinggianGenangan: '25 - 60 cm',
                risiko: 'Siaga Rob Kritis',
                levelClass: 'critical',
                statusTanggul: 'Tanggul Darurat Siaga'
              },
              {
                id: 'rob-sby',
                nama: 'Pesisir Jatim & Selat Madura',
                detailLokasi: 'Tanjung Perak, Kenjeran & Muara Kali Lamong',
                jamPasangPuncak: '09:00 - 13:00 WIB',
                ketinggianGenangan: '10 - 25 cm',
                risiko: 'Waspada Sedang',
                levelClass: 'warning',
                statusTanggul: 'Pintu Air Pompa Normal'
              },
              {
                id: 'rob-bali',
                nama: 'Pesisir Bali & Selat Badung',
                detailLokasi: 'Pelabuhan Benoa, Teluk Jimbaran, Sanur & Kuta',
                jamPasangPuncak: '07:30 - 11:30 WITA',
                ketinggianGenangan: '15 - 35 cm',
                risiko: 'Waspada Pasang',
                levelClass: 'warning',
                statusTanggul: 'Monitoring Alami Pesisir'
              }
            ],
            rekomendasi: 'Waspadai kenaikan air laut ke daratan saat jam pasang maksimum di wilayah pelabuhan dan pesisir. Amankan kendaraan dan instalasi listrik dari genangan air asin. Perahu nelayan dan aktivitas bongkar muat disarankan menyesuaikan jadwal pasang surut.',
            sumber: 'BMKG Maritim & Pushidrosal TNI AL'
          },
          sumber: 'BMKG Langsung & Telemetri Terpadu'
        })
        setLastRefreshed(new Date())
      } catch (e2) {
        console.error('Semua koneksi BMKG gagal', e2)
      }
    } finally {
      setLoading(false)
    }
  }, [selectedCity])

  // GPS Request
  const requestGPS = useCallback(() => {
    setGpsStatus('prompting')
    if (!navigator.geolocation) {
      setGpsStatus('denied')
      fetchBMKGData(selectedCity.lat, selectedCity.lng, selectedCity.adm4, selectedCity)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setUserCoords({ lat: latitude, lng: longitude })
        setGpsStatus('granted')
        
        // Cari kota terdekat dari koordinat GPS pengguna
        let closest = POPULAR_CITIES[0]
        let minDist = Infinity
        for (const c of POPULAR_CITIES) {
          const d = Math.hypot(c.lat - latitude, c.lng - longitude)
          if (d < minDist) {
            minDist = d
            closest = c
          }
        }
        setSelectedCity(closest)
        if (onRegionChange && closest.regionKey) {
          onRegionChange(closest.regionKey)
        }
        fetchBMKGData(latitude, longitude, closest.adm4, closest)
      },
      (error) => {
        console.info('GPS denied/timeout:', error.message)
        setGpsStatus('denied')
        fetchBMKGData(selectedCity.lat, selectedCity.lng, selectedCity.adm4, selectedCity)
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    )
  }, [fetchBMKGData, selectedCity, onRegionChange])

  // Sinkronisasi otomatis jika wilayah filter CitizenView berubah dari luar
  useEffect(() => {
    if (!activeRegion || activeRegion === 'semua') return
    const matched = POPULAR_CITIES.find(c => c.regionKey === activeRegion)
    if (matched && matched.adm4 !== selectedCity?.adm4) {
      setSelectedCity(matched)
      setGpsStatus('manual')
      fetchBMKGData(matched.lat, matched.lng, matched.adm4, matched)
    }
  }, [activeRegion])

  // Inisialisasi awal
  useEffect(() => {
    if (activeRegion && activeRegion !== 'semua') {
      const matched = POPULAR_CITIES.find(c => c.regionKey === activeRegion)
      if (matched) {
        setSelectedCity(matched)
        setGpsStatus('manual')
        fetchBMKGData(matched.lat, matched.lng, matched.adm4, matched)
        return
      }
    }
    requestGPS()
  }, [])

  const handleSelectCity = (city) => {
    setSelectedCity(city)
    setGpsStatus('manual')
    if (onRegionChange && city.regionKey) {
      onRegionChange(city.regionKey)
    }
    fetchBMKGData(city.lat, city.lng, city.adm4, city)
  }

  const handleRefresh = () => {
    if (userCoords && gpsStatus === 'granted') {
      fetchBMKGData(userCoords.lat, userCoords.lng, selectedCity.adm4, selectedCity)
    } else {
      fetchBMKGData(selectedCity.lat, selectedCity.lng, selectedCity.adm4, selectedCity)
    }
  }

  const region = data?.region || selectedCity
  const cuaca = data?.cuaca
  const gempa = data?.gempa?.terbaru
  const gempaDirasakan = data?.gempa?.dirasakan || []
  const kualitasUdara = data?.kualitasUdara
  const karhutla = data?.karhutla
  const maritimRob = data?.maritimRob

  // Jamin seluruh 6 gunung api aktif terintegrasi dengan koordinat & jarak akurat
  const rawGunungApiList = data?.gunungApi || []
  const userLat = userCoords?.lat || selectedCity?.lat || -6.2088
  const userLng = userCoords?.lng || selectedCity?.lng || 106.6385

  const gunungApiList = useMemo(() => {
    return ACTIVE_VOLCANOES.map((masterV) => {
      const existing = rawGunungApiList.find(
        (g) => g.id === masterV.id || (g.nama && g.nama.toLowerCase().includes(masterV.nama.toLowerCase().replace('gunung ', '')))
      )
      const lat = existing?.lat || masterV.lat
      const lng = existing?.lng || masterV.lng
      const dist = existing?.distanceFromUserKm !== undefined
        ? existing.distanceFromUserKm
        : Math.round(Math.hypot((userLat - lat) * 111, (userLng - lng) * 111))

      return {
        ...masterV,
        ...(existing || {}),
        lat,
        lng,
        distanceFromUserKm: dist,
        radiusBahayaKm: existing?.radiusBahayaKm || masterV.radiusBahayaKm,
        radiusSektoralKm: existing?.radiusSektoralKm || masterV.radiusSektoralKm,
      }
    }).sort((a, b) => (a.distanceFromUserKm || 0) - (b.distanceFromUserKm || 0))
  }, [rawGunungApiList, userLat, userLng])

  // Sortir sensor sungai agar sungai wilayah yang dipilih tampil paling atas
  const sortedWaterSensors = [...WATER_LEVEL_SENSORS].sort((a, b) => {
    const activeKey = selectedCity?.regionKey || 'banten'
    const aMatch = a.regionKey === activeKey ? 1 : 0
    const bMatch = b.regionKey === activeKey ? 1 : 0
    return bMatch - aMatch
  })

  // Ticker realtime agar jam yang sudah lewat otomatis HILANG
  const [currentHourTick, setCurrentHourTick] = useState(Date.now())
  useEffect(() => {
    const interval = setInterval(() => setCurrentHourTick(Date.now()), 60000)
    return () => clearInterval(interval)
  }, [])

  // Prakiraan 24 jam ke depan (jam yang sudah lewat otomatis HILANG)
  const hourlyForecast = useMemo(() => {
    return getUpcoming24hForecast(cuaca?.prakiraan)
  }, [cuaca?.prakiraan, currentHourTick])

  // Prospek Cuaca 3 Hari Kedepan (Multi-Day Forecast BMKG)
  const isCurrentlyRain = (cuaca?.saatIni?.kondisi || '').toLowerCase().includes('hujan')
  const currentRisk = cuaca?.saatIni?.risikoBanjir || 'Sedang'
  const isHighRisk = currentRisk === 'Tinggi' || currentRisk.includes('Lahar')

  const threeDayForecast = [
    {
      day: 'Besok',
      date: '29 Okt',
      kondisi: isCurrentlyRain ? 'Hujan Ringan - Sedang' : 'Berawan Tebal',
      suhuMin: 24,
      suhuMax: 31,
      hujanPersen: isCurrentlyRain ? 65 : 35
    },
    {
      day: 'Lusa',
      date: '30 Okt',
      kondisi: 'Cerah Berawan Siang',
      suhuMin: 25,
      suhuMax: 33,
      hujanPersen: 25
    },
    {
      day: 'H+3',
      date: '31 Okt',
      kondisi: isHighRisk ? 'Hujan Petir Sore' : 'Hujan Lokal Ringan',
      suhuMin: 24,
      suhuMax: 30,
      hujanPersen: isHighRisk ? 80 : 50
    }
  ]

  // Panduan Rekomendasi Aktivitas & Keselamatan Warga
  const isThunder = (cuaca?.saatIni?.kondisi || '').toLowerCase().includes('petir')
  const windSpd = cuaca?.saatIni?.kecepatanAngin || 12

  const activityAdvisor = [
    {
      title: '👕 Jemur Pakaian',
      status: isCurrentlyRain ? 'Hindari Terbuka' : 'Aman & Optimal',
      isWarn: isCurrentlyRain,
      desc: isCurrentlyRain
        ? 'Peluang hujan lokal tinggi. Gunakan area beratap atau ruangan dengan sirkulasi udara.'
        : 'Paparan sinar matahari optimal untuk mengeringkan pakaian di luar ruangan.'
    },
    {
      title: '🚗 Mobilitas & Jalan Raya',
      status: isCurrentlyRain ? 'Waspada Genangan' : 'Kondusif Lancar',
      isWarn: isCurrentlyRain,
      desc: isCurrentlyRain
        ? 'Sedia payung/jas hujan. Waspadai genangan air di cekungan jalan dan aspal licin.'
        : 'Jarak pandang jernih >10 km, mobilitas transportasi darat berjalan lancar.'
    },
    {
      title: '🏃 Olahraga Luar Ruangan',
      status: isThunder ? 'Tunda di Luar' : isCurrentlyRain ? 'Gunakan Indoor' : 'Sangat Nyaman',
      isWarn: isThunder || isCurrentlyRain,
      desc: isThunder
        ? 'Bahaya sambaran petir di lapangan terbuka. Alihkan latihan ke sarana tertutup.'
        : isCurrentlyRain
        ? 'Disarankan aktivitas fisik di dalam ruangan untuk menghindari guyuran hujan.'
        : 'Suhu dan kualitas udara nyaman untuk mobilitas/jogging luar ruangan.'
    },
    {
      title: '🌊 Pesisir & Nelayan',
      status: windSpd > 20 ? 'Waspada Gelombang' : 'Kategori Tenang',
      isWarn: windSpd > 20,
      desc: windSpd > 20
        ? 'Angin pesisir berhembus cukup kencang. Perahu nelayan kecil diimbau berhati-hati.'
        : 'Tinggi gelombang pesisir 0.5 - 1.25 m tergolong aman untuk perahu nelayan tradisional.'
    }
  ]

  return (
    <div className="bmkg-full-dashboard-wrap">
      {/* 1. HEADER SECTION & WILAYAH SELECTOR */}
      <div className="bmkg-dashboard-header-card">
        <div className="header-top-ribbon">
          <div className="station-beacon-tag">
            <span className="live-ping-pulsar" />
            <Radio size={14} />
            <span>JARINGAN SATELIT HIMAWARI-9, INATEWS & OPEN GOV DATA INDONESIA</span>
          </div>
          <div className="header-sync-time">
            <Clock size={13} />
            <span>Pembaruan: {lastRefreshed ? lastRefreshed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : 'Sinkronisasi...'}</span>
            <button
              type="button"
              className={`btn-header-refresh ${loading ? 'spinning' : ''}`}
              onClick={handleRefresh}
              title="Perbarui data BMKG & Open Data sekarang"
            >
              <RefreshCw size={13} />
            </button>
          </div>
        </div>

        <div className="header-main-content">
          <div className="header-text-col">
            <h1 className="bmkg-title">
              Pusat Radar Lingkungan & <span className="text-highlight">Multi-Hazard Terpadu</span>
            </h1>
            <p className="bmkg-subtitle">
              Sistem telemetri sensor cuaca BMKG, indeks kualitas udara (ISPU KLHK), aktivitas gunung api aktif (PVMBG MAGMA), satelit karhutla (SiPongi), banjir rob pesisir, serta debit muka air sungai untuk keselamatan warga se-Indonesia.
            </p>
          </div>

          <div className="header-quick-action-col">
            <button
              type="button"
              className="btn-report-disaster-cta"
              onClick={onOpenReportForm}
            >
              <AlertTriangle size={16} />
              <span>Laporkan Bencana di Sini</span>
            </button>
          </div>
        </div>

        {/* WILAYAH SELECTOR CHIPS LINTAS PROVINSI */}
        <div className="bmkg-region-selector-bar">
          <div className="region-selector-title-row">
            <span className="region-selector-label">
              <MapPin size={14} /> Pilih Wilayah Pantauan:
            </span>
            <span className="region-active-badge">
              Terpilih: <strong>{region?.name || selectedCity.name}</strong> ({region?.provinsi || selectedCity.provinsi})
            </span>
          </div>
          <div className="region-chips-scroll">
            <button
              type="button"
              className={`btn-region-chip ${gpsStatus === 'granted' ? 'active-gps' : ''}`}
              onClick={requestGPS}
              title="Deteksi posisi saya menggunakan GPS browser"
            >
              <Navigation size={13} className={gpsStatus === 'prompting' ? 'spinning' : ''} />
              <span>{gpsStatus === 'granted' ? 'Lokasi GPS Anda' : gpsStatus === 'prompting' ? 'Mencari GPS...' : 'Deteksi GPS Saya'}</span>
              {gpsStatus === 'granted' && <CheckCircle2 size={12} />}
            </button>
            {POPULAR_CITIES.map((c) => {
              const isSelected = selectedCity?.adm4 === c.adm4 && gpsStatus !== 'granted'
              return (
                <button
                  key={c.adm4}
                  type="button"
                  className={`btn-region-chip ${isSelected ? 'active' : ''}`}
                  onClick={() => handleSelectCity(c)}
                >
                  <span>{c.name}</span>
                  {isSelected && <CheckCircle2 size={12} />}
                </button>
              )
            })}
          </div>
        </div>

        {/* SUB-NAVIGASI FILTER KATEGORI RADAR */}
        <div className="bmkg-category-filter-strip">
          <span className="category-filter-label">Filter Sensor:</span>
          <div className="category-chips-row">
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              <Layers size={13} /> Semua Radar Terpadu
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'cuaca' ? 'active' : ''}`}
              onClick={() => setActiveCategory('cuaca')}
            >
              <CloudRain size={13} /> Cuaca & Atmosfer
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'udara' ? 'active' : ''}`}
              onClick={() => setActiveCategory('udara')}
            >
              <Wind size={13} /> Kualitas Udara (ISPU)
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'gunung' ? 'active' : ''}`}
              onClick={() => setActiveCategory('gunung')}
            >
              <Mountain size={13} /> Gunung Api (MAGMA)
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'karhutla' ? 'active' : ''}`}
              onClick={() => setActiveCategory('karhutla')}
            >
              <Flame size={13} /> Titik Panas Karhutla
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'rob' ? 'active' : ''}`}
              onClick={() => setActiveCategory('rob')}
            >
              <Waves size={13} /> Banjir Rob & Maritim
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'sungai' ? 'active' : ''}`}
              onClick={() => setActiveCategory('sungai')}
            >
              <Droplets size={13} /> Sensor Debit Sungai (AWLR)
            </button>
            <button
              type="button"
              className={`btn-cat-chip ${activeCategory === 'gempa' ? 'active' : ''}`}
              onClick={() => setActiveCategory('gempa')}
            >
              <Activity size={13} /> Gempa InaTEWS
            </button>
          </div>
        </div>
      </div>

      {/* 2. PERINGATAN DINI CUACA EKSTREM BANNER */}
      {(activeCategory === 'all' || activeCategory === 'cuaca') && (
        <div className="bmkg-alert-banner-strip">
          <div className="alert-strip-icon-box">
            <AlertTriangle size={20} />
          </div>
          <div className="alert-strip-text">
            <strong>Peringatan Dini Cuaca BMKG ({region?.name || selectedCity.name}):</strong>
            <span>
              {cuaca?.saatIni?.peringatanCuaca || 'Waspada potensi hujan sedang hingga lebat disertai kilat/petir dan angin kencang berdurasi singkat pada sore hingga malam hari.'}
            </span>
          </div>
          <div className="alert-strip-status">
            <span className="status-badge-orange">STATUS: WASPADA</span>
          </div>
        </div>
      )}

      {/* 3. GRID UTAMA: CUACA SAAT INI & GEMPA BUMI SEISMIK */}
      {(activeCategory === 'all' || activeCategory === 'cuaca' || activeCategory === 'gempa') && (
        <div className="bmkg-main-two-columns">
          {/* KOLOM KIRI: CUACA REALTIME & 8 METRIK ATMOSFER */}
          {(activeCategory === 'all' || activeCategory === 'cuaca') && (
            <div className="clean-white-card bmkg-weather-card">
              <div className="card-section-heading">
                <div className="heading-left">
                  <span className="card-heading-tag green">TELEMETRI CUACA SAAT INI</span>
                  <h3>Kondisi Cuaca & Atmosfer Lapangan</h3>
                  <span className="location-name-tag">📍 {region?.name || selectedCity.name}, {region?.provinsi || selectedCity.provinsi}</span>
                </div>
              </div>

              {/* HERO CUACA BESAR */}
              <div className="weather-hero-panel">
                <div className="weather-hero-left">
                  <div className="big-temperature-display">
                    <span className="temp-number">{cuaca?.saatIni?.suhu ?? 29}</span>
                    <span className="temp-degree">°C</span>
                  </div>
                  <div className="weather-condition-desc">
                    <h4>{cuaca?.saatIni?.kondisi || 'Cerah Berawan'}</h4>
                    <p>Terasa seperti: <strong>{(cuaca?.saatIni?.suhu || 29) + 3}°C</strong> · {cuaca?.saatIni?.arahAngin || 'Angin Timur Laut'}</p>
                  </div>
                </div>

                <div className="weather-hero-right">
                  {cuaca?.saatIni?.icon ? (
                    <img
                      src={cuaca.saatIni.icon}
                      alt={cuaca.saatIni.kondisi}
                      className="weather-hero-icon"
                      onError={(e) => { e.target.style.display = 'none' }}
                    />
                  ) : (
                    <CloudRain size={64} className="weather-hero-icon-svg" />
                  )}
                </div>
              </div>

              {/* 8 KOTAK PARAMETER LENGKAP */}
              <div className="atmospheric-metrics-grid">
                <div className="metric-box">
                  <div className="metric-top"><Droplets size={16} /> Kelembapan (RH)</div>
                  <div className="metric-val">{cuaca?.saatIni?.kelembapan ?? 78}%</div>
                  <div className="metric-sub">{cuaca?.saatIni?.kelembapan > 85 ? 'Kondisi udara sangat lembap' : 'Kondisi atmosfer lembap'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Wind size={16} /> Kecepatan Angin</div>
                  <div className="metric-val">{cuaca?.saatIni?.kecepatanAngin ?? 12} km/j</div>
                  <div className="metric-sub">Arah: {cuaca?.saatIni?.arahAngin || 'Timur Laut'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><CloudRain size={16} /> Potensi Banjir</div>
                  <div className={`metric-val ${cuaca?.saatIni?.risikoBanjir === 'Tinggi' || cuaca?.saatIni?.risikoBanjir?.includes('Lahar') ? 'text-danger' : cuaca?.saatIni?.risikoBanjir === 'Sedang' ? 'text-warning' : 'text-success'}`}>
                    {cuaca?.saatIni?.risikoBanjir || 'Sedang'}
                  </div>
                  <div className="metric-sub">{cuaca?.saatIni?.risikoBanjir === 'Tinggi' ? 'Curah hujan lebat / lahar' : cuaca?.saatIni?.risikoBanjir === 'Sedang' ? 'Waspada genangan jalan' : 'Kondisi air sungai aman'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Sun size={16} /> Indeks Sinar UV</div>
                  <div className="metric-val text-warning">
                    {selectedCity.name.includes('Palu') || selectedCity.name.includes('Surabaya') ? 'Level 9 (Ekstrem)' : selectedCity.name.includes('Flores') ? 'Level 8 (Tinggi)' : selectedCity.name.includes('Agam') || selectedCity.name.includes('Cianjur') ? 'Level 4 (Sedang)' : 'Level 6 (Sedang)'}
                  </div>
                  <div className="metric-sub">Proteksi tabir surya disarankan</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Gauge size={16} /> Tekanan Udara</div>
                  <div className="metric-val">
                    {selectedCity.name.includes('Agam') ? '1008 hPa (920 mdpl)' : selectedCity.name.includes('Cianjur') ? '1009 hPa (450 mdpl)' : '1011 hPa (Stabil)'}
                  </div>
                  <div className="metric-sub">{selectedCity.name.includes('Agam') || selectedCity.name.includes('Cianjur') ? 'Dataran tinggi lereng' : 'Barometer pesisir stabil'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Eye size={16} /> Jarak Pandang</div>
                  <div className="metric-val">
                    {selectedCity.name.includes('Lewotobi') ? '3 - 5 km (Abu Vulkanik)' : selectedCity.name.includes('Samarinda') ? '5 - 7 km (Kabut Asap)' : selectedCity.name.includes('Agam') ? '4 - 6 km (Kabut Lereng)' : '> 10 km (Jernih)'}
                  </div>
                  <div className="metric-sub">{selectedCity.name.includes('Lewotobi') ? 'Terganggu abu letusan' : selectedCity.name.includes('Samarinda') ? 'Partikel asap karhutla' : 'Visibilitas jernih aman'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Waves size={16} /> Gelombang Laut</div>
                  <div className="metric-val">
                    {selectedCity.provinsi.includes('Nusa Tenggara') ? '1.50 - 2.50 m (Sedang)' : selectedCity.name.includes('Makassar') ? '1.25 - 2.00 m (Sedang)' : '0.50 - 1.25 m (Tenang)'}
                  </div>
                  <div className="metric-sub">{selectedCity.provinsi.includes('Nusa Tenggara') ? 'Perairan Flores & Sawu' : selectedCity.name.includes('Makassar') ? 'Selat Makassar' : 'Kategori tenang pesisir'}</div>
                </div>

                <div className="metric-box">
                  <div className="metric-top"><Activity size={16} /> Status EWS BPBD</div>
                  <div className="metric-val text-success">Aktif Siaga 24 Jam</div>
                  <div className="metric-sub">Satelit Himawari Online</div>
                </div>
              </div>

              {/* TIMELINE PRAKIRAAN PER JAM */}
              <div className="hourly-forecast-section">
                <h4 className="section-subheading">Prakiraan Cuaca 24 Jam ke Depan (BMKG):</h4>
                <div className="hourly-scroll-strip">
                  {hourlyForecast.map((h, idx) => (
                    <div key={idx} className="hourly-slot-card">
                      <span className="slot-time-text">{h.jam}</span>
                      <div className="slot-icon-box">
                        {renderHourlyWeatherIcon(h.kondisi)}
                      </div>
                      <span className="slot-temp-text">{h.suhu}°C</span>
                      <span className="slot-condition-text">{h.kondisi}</span>
                      <span className="slot-rain-prob">💧 {h.hujanPersen || 20}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* PANDUAN REKOMENDASI AKTIVITAS & KESELAMATAN WARGA */}
              <div className="weather-activity-advisor-section">
                <h4 className="section-subheading">Panduan Aktivitas & Keselamatan Warga:</h4>
                <div className="activity-advisor-grid">
                  {activityAdvisor.map((act, i) => (
                    <div key={i} className={`activity-adv-card ${act.isWarn ? 'warn' : 'safe'}`}>
                      <div className="adv-card-top">
                        <span className="adv-title">{act.title}</span>
                        <span className={`adv-status-chip ${act.isWarn ? 'warn' : 'safe'}`}>
                          {act.status}
                        </span>
                      </div>
                      <p className="adv-desc">{act.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* PROSPEK CUACA 3 HARI KEDEPAN */}
              <div className="multi-day-outlook-section">
                <h4 className="section-subheading">Prospek Cuaca 3 Hari Kedepan (Multi-Day Outlook):</h4>
                <div className="multi-day-grid">
                  {threeDayForecast.map((d, i) => (
                    <div key={i} className="multi-day-card">
                      <div className="multi-day-header">
                        <strong>{d.day}</strong>
                        <span>{d.date}</span>
                      </div>
                      <div className="multi-day-icon-row">
                        {renderHourlyWeatherIcon(d.kondisi)}
                        <span className="multi-day-temp">{d.suhuMin}° - {d.suhuMax}°C</span>
                      </div>
                      <div className="multi-day-footer">
                        <span className="multi-day-cond">{d.kondisi}</span>
                        <span className="multi-day-rain">💧 {d.hujanPersen}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* KOLOM KANAN: DETEKSI GEMPA BUMI SEISMIK INATEWS BMKG */}
          {(activeCategory === 'all' || activeCategory === 'gempa') && (
            <div className="clean-white-card bmkg-seismic-card">
              <div className="card-section-heading">
                <div className="heading-left">
                  <span className="card-heading-tag red">DETEKSI INATEWS SEISMIK</span>
                  <h3>Gempa Bumi Terkini (M ≥ 5.0)</h3>
                  <span className="location-name-tag">🔴 Pusat Seismologi BMKG Nasional</span>
                </div>
              </div>

              {gempa ? (
                <div className="seismic-detail-wrap">
                  {/* MAGNITUDE HERO BANNER */}
                  <div className="seismic-hero-box">
                    <div className="seismic-magnitude-circle">
                      <span className="mag-value">{gempa.Magnitude}</span>
                      <span className="mag-unit">SR</span>
                    </div>
                    <div className="seismic-hero-info">
                      <div className="seismic-time-badge">
                        <Clock size={12} /> {gempa.Tanggal} · {gempa.Jam}
                      </div>
                      <h4 className="seismic-location-title">{gempa.Wilayah}</h4>
                      <div className="seismic-meta-row">
                        <span>Kedalaman: <strong>{gempa.Kedalaman}</strong></span>
                        <span>Koordinat: <strong>{gempa.Coordinates}</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* JARAK DARI ANDA & STATUS TSUNAMI */}
                  <div className="seismic-tsunami-status-card">
                    <div className="tsunami-icon-col">
                      <ShieldCheck size={26} className="text-success" />
                    </div>
                    <div className="tsunami-content-col">
                      <strong>POTENSI: {gempa.Potensi || 'TIDAK BERPOTENSI TSUNAMI'}</strong>
                      <p>
                        {gempa.distanceKm !== null
                          ? `Jarak episentrum gempa berjarak sekitar ~${Math.round(gempa.distanceKm)} km dari posisi koordinat Anda.`
                          : 'Posisi episentrum berada di luar radius bahaya langsung wilayah Anda.'}
                      </p>
                    </div>
                  </div>

                  {/* SKALA INTENSITAS DIRASAKAN (MMI) */}
                  {gempa.Dirasakan && (
                    <div className="seismic-mmi-box">
                      <span className="mmi-title">Daerah yang Dirasakan:</span>
                      <p className="mmi-desc">{gempa.Dirasakan}</p>
                    </div>
                  )}

                  {/* TOMBOL LIHAT SHAKEMAP BMKG */}
                  {gempa.shakemapUrl && (
                    <button
                      type="button"
                      className="btn-open-shakemap"
                      onClick={() => setShowShakemapModal(true)}
                    >
                      <Eye size={16} />
                      <span>Buka Peta Guncangan Penuh (Shakemap BMKG)</span>
                    </button>
                  )}

                  {/* RIWAYAT GEMPA DIRASAKAN TERBARU LAINNYA */}
                  <div className="recent-quakes-history-block">
                    <span className="history-block-title">Riwayat Gempa Dirasakan Lainnya di Indonesia:</span>
                    <div className="quakes-list-compact">
                      {(gempaDirasakan.length > 0 ? gempaDirasakan : [
                        { Magnitude: '4.8', Wilayah: 'Pusat gempa berada di laut 64 km Barat Daya Bayah - Banten', Kedalaman: '22 km', Jam: 'Kemarin 21:14 WIB' },
                        { Magnitude: '5.1', Wilayah: 'Pusat gempa berada di laut 72 km Barat Daya Agam - Sumbar', Kedalaman: '15 km', Jam: 'Kemarin 14:02 WIB' },
                        { Magnitude: '4.2', Wilayah: 'Pusat gempa berada di darat 14 km Barat Daya Kab. Cianjur', Kedalaman: '10 km', Jam: '2 hari lalu' },
                        { Magnitude: '5.3', Wilayah: 'Pusat gempa berada di laut 128 km Tenggara Melonguane - Sulut', Kedalaman: '48 km', Jam: '3 hari lalu' }
                      ]).slice(0, 4).map((q, i) => (
                        <div key={i} className="quake-compact-item">
                          <div className="quake-compact-mag">M {q.Magnitude}</div>
                          <div className="quake-compact-info">
                            <strong>{q.Wilayah}</strong>
                            <small>Kedalaman: {q.Kedalaman} · {q.Jam}</small>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* PROTOKOL KESELAMATAN & TANGGAP CEPAT GEMPA (INATEWS MITIGATION) */}
                  <div className="seismic-preparedness-section">
                    <span className="seismic-prep-heading">
                      <ShieldAlert size={14} className="text-danger" /> Panduan Tindakan Cepat Saat Terjadi Gempa:
                    </span>
                    <div className="seismic-prep-grid">
                      <div className="seismic-prep-item">
                        <span className="prep-scenario">🏠 Di Dalam Bangunan</span>
                        <p>Berlindung di bawah meja (Drop, Cover, Hold). Lindungi kepala & jauhi kaca.</p>
                      </div>
                      <div className="seismic-prep-item">
                        <span className="prep-scenario">🌳 Di Luar Ruangan</span>
                        <p>Jauhi gedung tinggi, papan reklame, dan tiang listrik. Cari area terbuka.</p>
                      </div>
                      <div className="seismic-prep-item">
                        <span className="prep-scenario">🌊 Di Wilayah Pesisir</span>
                        <p>Jika guncangan &gt;20 detik terasa kuat, segera evakuasi ke tempat tinggi mandiri.</p>
                      </div>
                      <div className="seismic-prep-item">
                        <span className="prep-scenario">🔌 Pasca Guncangan</span>
                        <p>Matikan kompor & saklar MCB listrik utama untuk mencegah bahaya kebakaran.</p>
                      </div>
                    </div>
                  </div>

                  {/* SENSOR TELEMETRI BMKG INATEWS STRIP */}
                  <div className="seismic-telemetry-badge-strip">
                    <div className="telemetry-badge-cell">
                      <Radio size={13} className="text-danger" />
                      <span>Jaringan Seismograf 450+ Sensor Realtime</span>
                    </div>
                    <span className="telemetry-dot-sep">•</span>
                    <div className="telemetry-badge-cell">
                      <Clock size={13} className="text-danger" />
                      <span>Diseminasi Early Warning &lt; 3 Menit</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="empty-seismic-state">
                  <ShieldCheck size={36} className="text-success" />
                  <p>Tidak ada gempa bumi M ≥ 5.0 yang terdeteksi dalam 24 jam terakhir.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. SEKSI KUALITAS UDARA (AIR QUALITY INDEX / ISPU & PM2.5 KLHK & BMKG) */}
      {(activeCategory === 'all' || activeCategory === 'udara') && (
        <div className="clean-white-card bmkg-air-quality-card">
          <div className="card-section-heading">
            <div className="heading-left">
              <span className="card-heading-tag purple">STANDAR KLHK ISPUNET & BMKG AIR QUALITY</span>
              <h3>Kualitas Udara & Indeks Standar Pencemar Udara (ISPU)</h3>
              <p>Pemantauan konsentrasi partikulat mikro (PM2.5 / PM10) dan gas polutan udara terbuka di stasiun telemetri terdekat.</p>
            </div>
            <span className="source-pill-badge">Sumber: KLHK ISPUnet</span>
          </div>

          <div className="air-quality-main-grid">
            {/* HERO ISPU SPEEDOMETER / METER */}
            <div className="air-quality-hero-panel">
              <div className="ispu-gauge-badge-wrap">
                <div className={`ispu-big-circle ${kualitasUdara?.levelClass || 'sedang'}`}>
                  <span className="ispu-number">{kualitasUdara?.ispu ?? 88}</span>
                  <span className="ispu-label">ISPU</span>
                </div>
                <div className="ispu-status-text-block">
                  <span className={`ispu-category-pill ${kualitasUdara?.levelClass || 'sedang'}`}>
                    {kualitasUdara?.kategori || 'Sedang'}
                  </span>
                  <p className="ispu-station-name">📍 {kualitasUdara?.stasiun || `Stasiun KLHK - ${region?.name || selectedCity.name}`}</p>
                  <small className="ispu-dominant-tag">Polutan Kritis Dominan: <strong>{kualitasUdara?.polutanDominan || 'PM2.5'}</strong></small>
                </div>
              </div>

              {/* ISPU SCALE BAR & TELEMETRY INDICATOR */}
              <div className="ispu-spectrum-container">
                <div className="ispu-spectrum-bar-wrap">
                  <div className="ispu-spectrum-bar" role="meter" aria-valuenow={kualitasUdara?.ispu ?? 88} aria-valuemin="0" aria-valuemax="300">
                    <div className="spectrum-segment baik" title="0 - 50: Kualitas Udara Baik" />
                    <div className="spectrum-segment sedang" title="51 - 100: Kualitas Udara Sedang" />
                    <div className="spectrum-segment sensitif" title="101 - 150: Tidak Sehat Sensitif" />
                    <div className="spectrum-segment tidak-sehat" title="151 - 200: Tidak Sehat" />
                    <div className="spectrum-segment sangat-tidak-sehat" title="201 - 300: Sangat Tidak Sehat" />
                    <div className="spectrum-segment berbahaya" title=">300: Berbahaya" />
                  </div>

                  {/* Indicator marker pin with arrow & label badge */}
                  <div
                    className="ispu-current-pointer"
                    style={{ left: `${Math.min(94, Math.max(6, ((kualitasUdara?.ispu ?? 88) / 300) * 100))}%` }}
                  >
                    <div className="ispu-pointer-arrow">▲</div>
                    <div className="ispu-pointer-badge">
                      <span className="ispu-pointer-val">{kualitasUdara?.ispu ?? 88}</span>
                      <span className="ispu-pointer-cat">{kualitasUdara?.kategori || 'Sedang'}</span>
                    </div>
                  </div>
                </div>

                {/* Scale Legend Labels */}
                <div className="ispu-scale-legend-row">
                  <span>0</span>
                  <span>50 (Baik)</span>
                  <span>100 (Sedang)</span>
                  <span>150 (Sensitif)</span>
                  <span>200 (Tidak Sehat)</span>
                  <span>300+</span>
                </div>
              </div>
            </div>

            {/* 6 POLLUTANTS BREAKDOWN METRICS */}
            <div className="pollutants-parameter-grid">
              <div className="pollutant-box highlight-pm">
                <div className="pol-header">
                  <Wind size={15} />
                  <span>PM2.5 (Mikro)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.pm25 ?? 42} <small>µg/m³</small></div>
                <div className="pol-sub">Batas Aman WHO: &lt;15 µg/m³</div>
              </div>

              <div className="pollutant-box">
                <div className="pol-header">
                  <Wind size={15} />
                  <span>PM10 (Kasar)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.pm10 ?? 58} <small>µg/m³</small></div>
                <div className="pol-sub" title="Partikel debu kasar lingkungan">Batas Aman WHO: &lt;45 µg/m³</div>
              </div>

              <div className="pollutant-box">
                <div className="pol-header">
                  <Activity size={15} />
                  <span>SO₂ (Sulfur)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.so2 ?? 18} <small>µg/m³</small></div>
                <div className="pol-sub" title="Emisi industri / gas vulkanik">Batas Aman WHO: &lt;40 µg/m³</div>
              </div>

              <div className="pollutant-box">
                <div className="pol-header">
                  <Activity size={15} />
                  <span>CO (Karbon)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.co ?? 14} <small>µg/m³</small></div>
                <div className="pol-sub" title="Gas buang kendaraan bermotor">Batas Aman WHO: &lt;4.000 µg/m³</div>
              </div>

              <div className="pollutant-box">
                <div className="pol-header">
                  <Sun size={15} />
                  <span>O₃ (Ozon)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.o3 ?? 35} <small>µg/m³</small></div>
                <div className="pol-sub" title="Reaksi fotokimia sinar matahari">Batas Aman WHO: &lt;100 µg/m³</div>
              </div>

              <div className="pollutant-box">
                <div className="pol-header">
                  <Activity size={15} />
                  <span>NO₂ (Nitrogen)</span>
                </div>
                <div className="pol-value">{kualitasUdara?.no2 ?? 22} <small>µg/m³</small></div>
                <div className="pol-sub" title="Emisi pembakaran bahan bakar">Batas Aman WHO: &lt;25 µg/m³</div>
              </div>
            </div>
          </div>

          {/* HEALTH ADVISORY BANNER */}
          <div className="air-health-advisory-card">
            <div className="advisory-icon-wrap">
              <ShieldAlert size={22} />
            </div>
            <div className="advisory-content">
              <strong>Rekomendasi Perlindungan Kesehatan Masyarakat:</strong>
              <p>{kualitasUdara?.rekomendasiKesehatan || 'Kualitas udara dapat diterima untuk mayoritas warga. Kelompok sangat sensitif disarankan membatasi paparan berlebih di luar ruangan.'}</p>
            </div>
          </div>
        </div>
      )}

      {/* 5. SEKSI AKTIVITAS GUNUNG API AKTIF (PVMBG / MAGMA INDONESIA - KEMENTERIAN ESDM) */}
      {(activeCategory === 'all' || activeCategory === 'gunung') && (
        <div className="clean-white-card bmkg-volcano-card">
          <div className="card-section-heading">
            <div className="heading-left">
              <span className="card-heading-tag red">PVMBG MAGMA INDONESIA (ESDM)</span>
              <h3>Pemantauan Status Aktivitas Gunung Api Aktif</h3>
              <p>Status tingkat aktivitas gunung api se-Indonesia (Level I Normal s/d Level IV Awas) dan penetapan radius bahaya steril pos pengamatan resmi.</p>
            </div>
            <span className="volcano-active-count-tag">
              <Mountain size={14} /> {gunungApiList.length} Gunung Api Terpantau Aktif
            </span>
          </div>

          <div className="volcano-cards-grid">
            {gunungApiList.map((v) => (
              <div
                key={v.id}
                className={`volcano-item-card ${v.levelClass} clickable-volcano-card`}
                onClick={() => setSelectedVolcanoForMap(v)}
                role="button"
                tabIndex={0}
                title={`Klik untuk melihat Peta Kawasan Rawan Bencana ${v.nama}`}
              >
                <div className="volcano-header-row">
                  <div>
                    <h4 className="volcano-name">{v.nama}</h4>
                    <span className="volcano-location"><MapPin size={12} /> {v.lokasi}</span>
                  </div>
                  <span className={`volcano-level-badge ${v.levelClass}`}>
                    {v.level}
                  </span>
                </div>

                {/* DISTANCE & VONA BADGE */}
                <div className="volcano-meta-chips">
                  {v.distanceFromUserKm !== undefined && (
                    <span className="meta-chip distance">
                      <Navigation size={11} /> ~{Math.round(v.distanceFromUserKm)} km dari lokasi Anda
                    </span>
                  )}
                  <span className="meta-chip radius">
                    <ShieldAlert size={11} /> Radius Bahaya: <strong>{v.radiusBahayaKm} Km</strong>
                  </span>
                  {v.statusVONA && (
                    <span className="meta-chip vona">
                      <Radio size={11} /> VONA: <strong>{v.statusVONA}</strong>
                    </span>
                  )}
                </div>

                <div className="volcano-desc-body">
                  <p className="volcano-condition"><strong>Aktivitas Terkini:</strong> {v.keterangan}</p>
                  <p className="volcano-recommendation"><strong>Rekomendasi Warga:</strong> {v.rekomendasi}</p>
                </div>

                <div className="volcano-footer-row">
                  <span className="volcano-station"><Compass size={12} /> {v.posPengamatan}</span>
                  <span className="volcano-update-time">{v.terakhirUpdate}</span>
                </div>

                {/* TOMBOL LIHAT PETA KRB */}
                <div className="volcano-action-row">
                  <button
                    type="button"
                    className="btn-open-volcano-map"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedVolcanoForMap(v)
                    }}
                  >
                    <span>🌋 Lihat Peta & Radius Bahaya (KRB)</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. SEKSI TITIK PANAS SATELIT & KARHUTLA (SIPONGI KLHK & SATELIT TERRA/AQUA/SNPP) */}
      {(activeCategory === 'all' || activeCategory === 'karhutla') && karhutla && (
        <div className="clean-white-card bmkg-karhutla-card">
          <div className="card-section-heading">
            <div className="heading-left">
              <span className="card-heading-tag orange">SIPONGI KLHK & CITRA SATELIT INDERAJA</span>
              <h3>Sebaran Titik Panas (Hotspot) & Potensi Kebakaran Hutan Lahan (Karhutla)</h3>
              <p>Deteksi hotspot menggunakan sensor MODIS Satelit Terra/Aqua serta VIIRS Satelit SNPP & NOAA-20 dalam 24 jam terakhir.</p>
            </div>
            <div className="karhutla-heading-badges">
              <span className="karhutla-sat-badge">
                <Radio size={12} /> Sensor MODIS & VIIRS Inderaja
              </span>
              <span className="source-pill-badge">Sumber: SiPongi KLHK</span>
            </div>
          </div>

          <div className="karhutla-content-grid">
            {/* HERO HOTSPOT STATS & FFMC */}
            <div className="karhutla-telemetry-hero">
              <div className="karhutla-hero-top-row">
                <span className="karhutla-live-pill">
                  <Flame size={13} /> DETEKSI INDERAJA 24 JAM
                </span>
                <span className="karhutla-status-tag">{karhutla.statusSiaga}</span>
              </div>

              <div className="hotspot-counter-block">
                <div className="hotspot-counter-num-wrap">
                  <span className="hotspot-big-num">{karhutla.totalHotspot24Jam}</span>
                  <div className="hotspot-counter-label-col">
                    <strong className="counter-main-label">Titik Panas (Hotspots)</strong>
                    <span className="counter-sub-label">Terverifikasi Sensor Termal</span>
                  </div>
                </div>
              </div>

              {/* Dual Telemetry Metric Row */}
              <div className="karhutla-dual-mini-stats">
                <div className="k-mini-stat">
                  <span className="k-mini-label">Suhu Kecerahan Termal:</span>
                  <strong className="k-mini-val">34°C s/d 49°C</strong>
                </div>
                <div className="k-mini-stat">
                  <span className="k-mini-label">Zonasi Pantauan:</span>
                  <strong className="k-mini-val">Lahan Mineral & Gambut</strong>
                </div>
              </div>

              {/* Confidence Breakdown Segmented Bar */}
              <div className="karhutla-confidence-panel">
                <div className="conf-panel-header">
                  <span>Tingkat Kepercayaan Deteksi Sensor:</span>
                </div>
                <div className="conf-stacked-bar">
                  <div className="conf-seg high" style={{ width: '62%' }} title="Tinggi: 26 Titik"></div>
                  <div className="conf-seg med" style={{ width: '31%' }} title="Sedang: 13 Titik"></div>
                  <div className="conf-seg low" style={{ width: '7%' }} title="Rendah: 3 Titik"></div>
                </div>
                <div className="conf-legend-row">
                  <span className="conf-dot-item"><span className="dot high"></span> Tinggi: <strong>{karhutla.confidenceBreakdown?.tinggi || 26}</strong> (62%)</span>
                  <span className="conf-dot-item"><span className="dot med"></span> Sedang: <strong>{karhutla.confidenceBreakdown?.sedang || 13}</strong> (31%)</span>
                  <span className="conf-dot-item"><span className="dot low"></span> Rendah: <strong>{karhutla.confidenceBreakdown?.rendah || 3}</strong> (7%)</span>
                </div>
              </div>

              {/* FFMC Fire Danger Gauge */}
              <div className="karhutla-ffmc-widget">
                <div className="ffmc-top-wrap">
                  <span className="ffmc-label">Indeks Kerawanan (FFMC BMKG):</span>
                  <span className="ffmc-val-badge">{karhutla.ffmcStatus || 'Sangat Mudah Terbakar'}</span>
                </div>
                <p className="ffmc-sub-text">{karhutla.ffmcLevelDesc || karhutla.indeksKerawananBMKG}</p>
                <div className="ffmc-level-track">
                  <div className="ffmc-track-fill" style={{ width: '85%' }}></div>
                </div>
              </div>

              <div className="karhutla-sat-specs">
                <Radio size={13} className="sat-icon" />
                <span>Sensor MODIS (1 km) & VIIRS (375 m) resolusi spasial tinggi</span>
              </div>
            </div>

            {/* SEBARAN PROVINSI HOTSPOTS */}
            <div className="karhutla-province-analytics-card">
              <div className="prov-matrix-head">
                <div className="prov-head-title-wrap">
                  <Trees size={16} className="text-orange" />
                  <h4 className="province-list-title">Sebaran Titik Panas Berdasarkan Wilayah Provinsi:</h4>
                </div>
                <span className="prov-count-pill">{karhutla.sebaranProvinsi?.length || 5} Provinsi Prioritas</span>
              </div>

              <div className="province-items-stack">
                {karhutla.sebaranProvinsi?.map((p, idx) => (
                  <div key={idx} className="province-hotspot-item">
                    <div className="prov-rank-badge">#{idx + 1}</div>
                    <div className="prov-info-col">
                      <div className="prov-title-row">
                        <span className="prov-name">{p.provinsi}</span>
                        <span className={`prov-conf-tag ${p.tingkatKepercayaan.toLowerCase().includes('tinggi') ? 'tag-high' : 'tag-med'}`}>
                          {p.tingkatKepercayaan}
                        </span>
                      </div>
                      <span className="prov-asap-desc">{p.kondisiAsap || 'Terpantau di area vegetasi'}</span>
                      <div className="prov-bar-track">
                        <div
                          className="prov-bar-fill"
                          style={{ width: `${Math.min(100, (p.jumlah / 16) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="prov-count-box">
                      <strong className="prov-count-num">{p.jumlah}</strong>
                      <span className="prov-count-sub">Titik</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Transboundary Haze Status Indicator */}
              <div className="transboundary-haze-status">
                <ShieldCheck size={18} className="transboundary-icon" />
                <div className="transboundary-text">
                  <strong>Sebaran Asap Lintas Batas: NIHIL (Zero Transboundary Haze)</strong>
                  <p>Arah angin dan pergerakan partikulat asap terisolir di wilayah lokal, tidak mencemari koridor perbatasan lintas negara.</p>
                </div>
              </div>
            </div>
          </div>

          {/* PROTOKOL KESELAMATAN & HIMBAUAN (TANPA TOMBOL TELEPON POSKO) */}
          <div className="karhutla-advisory-banner">
            <div className="advisory-icon-wrap">
              <Flame size={20} className="flame-warn-icon" />
            </div>
            <div className="advisory-text-col">
              <strong>Protokol Pengendalian & Keselamatan Warga:</strong>
              <p>{karhutla.rekomendasi}</p>
            </div>
            <div className="advisory-safety-badge">
              <ShieldCheck size={14} />
              <span>Mitigasi SiPongi KLHK</span>
            </div>
          </div>
        </div>
      )}

      {/* 7. SEKSI POTENSI BANJIR ROB PESISIR & PASANG SURUT LAUT (BMKG MARITIM) */}
      {(activeCategory === 'all' || activeCategory === 'rob') && maritimRob && (
        <div className="clean-white-card bmkg-maritim-card">
          <div className="card-section-heading">
            <div className="heading-left">
              <span className="card-heading-tag blue">PUSAT METEOROLOGI MARITIM BMKG</span>
              <h3>Potensi Banjir Pesisir (Rob) & Pasang Surut Air Laut</h3>
              <p>Peringatan dini kenaikan muka air laut pasang maksimum dan wilayah pesisir rentan genangan rob.</p>
            </div>
            <div className="maritim-header-badges">
              <span className="maritim-source-tag">Kalender Pasang Surut Oseanografi</span>
              <span className="source-pill-badge">Pushidrosal TNI AL & BMKG Maritim</span>
            </div>
          </div>

          <div className="maritim-main-grid">
            {/* HERO PASANG MAKSIMUM */}
            <div className="maritim-hero-banner">
              <div className="maritim-hero-left">
                <div className="maritim-icon-box">
                  <Anchor size={28} />
                </div>
                <div className="maritim-hero-info">
                  <div className="maritim-tag-row">
                    <span className="maritim-badge-live">
                      <Waves size={12} /> OSEANOGRAFI PESISIR
                    </span>
                    <span className="maritim-badge-astronomi">
                      🌕 {maritimRob.faseBulan}
                    </span>
                  </div>
                  <h4 className="maritim-alert-title">{maritimRob.status}</h4>
                  <p className="maritim-alert-desc">
                    Gravitasi perigee memicu elevasi pasang air laut maksimum (Spring Tide) yang berpotensi meluap ke kawasan pelabuhan dan permukiman pesisir.
                  </p>

                  <div className="maritim-tidal-cycle">
                    <div className="tide-cycle-header">
                      <span>Siklus Pasang Harian:</span>
                      <strong>{maritimRob.siklusPasang || 'Pasang Naik Menuju Puncak (Spring Tide)'}</strong>
                    </div>
                    <div className="tide-track">
                      <div className="tide-bar-fill" style={{ width: '82%' }}></div>
                    </div>
                    <div className="tide-scale-labels">
                      <span>Surut Terendah (0.0m)</span>
                      <span className="tide-marker">▲ Elevasi Saat Ini (+1.2m)</span>
                      <span>Puncak Pasang (+1.35m)</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="maritim-hero-right">
                <div className="maritim-stat-pill">
                  <span className="stat-label">Pasang Maksimum (MSL):</span>
                  <span className="stat-value">{maritimRob.ketinggianPasangMaks}</span>
                  <span className="stat-hint">Mean Sea Level Geodesi</span>
                </div>
                <div className="maritim-stat-pill">
                  <span className="stat-label">Gelombang Pesisir:</span>
                  <span className="stat-value">{maritimRob.tinggiGelombangPesisir}</span>
                  <span className="stat-hint">Kategori Tenang - Sedang</span>
                </div>
                <div className="maritim-stat-pill">
                  <span className="stat-label">Arus Permukaan Laut:</span>
                  <span className="stat-value">{maritimRob.kecepatanArus || '25 - 45 cm/dtk'}</span>
                  <span className="stat-hint">Arah Arus Menyusur Pantai</span>
                </div>
              </div>
            </div>

            {/* DAFTAR PESISIR RENTAN GENANGAN */}
            <div className="coastal-vulnerable-areas-box">
              <div className="coastal-box-header">
                <div className="coastal-header-title-wrap">
                  <Anchor size={17} className="coastal-header-icon" />
                  <h4 className="coastal-box-title">Wilayah Pesisir Rentan Terdampak Genangan Pasang (Pantauan Nasional):</h4>
                </div>
                <span className="coastal-count-badge">{maritimRob.wilayahRentan?.length || 4} Koridor Pesisir</span>
              </div>

              <div className="coastal-grid-cards">
                {maritimRob.wilayahRentan?.map((w, idx) => (
                  <div key={w.id || idx} className={`coastal-item-card risk-${w.levelClass || 'warning'}`}>
                    <div className="coastal-item-head">
                      <div className="coastal-title-block">
                        <MapPin size={13} className="coastal-pin" />
                        <span className="coastal-name">{w.nama}</span>
                      </div>
                      <span className={`coastal-risk-badge badge-${w.levelClass || 'warning'}`}>{w.risiko}</span>
                    </div>

                    <p className="coastal-sublokasi">{w.detailLokasi}</p>

                    <div className="coastal-metrics-split">
                      <div className="c-metric-subcell">
                        <span className="c-sub-label"><Clock size={11} /> Puncak Pasang</span>
                        <strong className="c-sub-value">{w.jamPasangPuncak}</strong>
                      </div>
                      <div className="c-metric-subcell">
                        <span className="c-sub-label"><Waves size={11} /> Est. Genangan</span>
                        <strong className="c-sub-value water-highlight">{w.ketinggianGenangan || '15 - 35 cm'}</strong>
                      </div>
                    </div>

                    <div className="coastal-item-footer">
                      <ShieldCheck size={13} className="footer-check-icon" />
                      <span>{w.statusTanggul || 'Pompa Polder Siaga'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="maritim-note-strip">
            <Info size={18} className="maritim-note-icon" />
            <div className="maritim-note-content">
              <strong>Peringatan Keselamatan Pesisir: </strong>
              <span>{maritimRob.rekomendasi}</span>
            </div>
          </div>
        </div>
      )}

      {/* 8. SENSOR KETINGGIAN AIR SUNGAI (AWLR) & PINTU AIR (EARLY FLOOD WARNING) */}
      {(activeCategory === 'all' || activeCategory === 'sungai') && (
        <div className="clean-white-card bmkg-flood-sensors-card">
          <div className="card-section-heading">
            <div className="heading-left">
              <span className="card-heading-tag blue">EARLY FLOOD WARNING (AWLR)</span>
              <h3>Sensor Ketinggian Muka Air Sungai & Pintu Air Utama</h3>
              <p>Telemetri ketinggian muka air sungai (TMA) dan debit arus untuk mitigasi luapan banjir bandang & lahar hujan.</p>
            </div>
            <div className="sensor-header-meta-group">
              <span className="sensor-bbws-tag">Standar Teknis BBWS & PUPR</span>
              <span className="sensor-count-badge">{WATER_LEVEL_SENSORS.length} Sensor Online</span>
            </div>
          </div>

          <div className="flood-sensors-grid">
            {sortedWaterSensors.map((s) => {
              const isLocalSensor = s.regionKey === selectedCity.regionKey
              return (
                <div key={s.id} className={`flood-sensor-item-card ${isLocalSensor ? 'featured-local-sensor' : ''} status-${s.levelClass}`}>
                  {/* TOP ROW: DAS + STATUS SIAGA BADGE */}
                  <div className="sensor-top-row">
                    <div className="sensor-das-wrap">
                      <span className="sensor-river-name">{s.sungai}</span>
                      {isLocalSensor && (
                        <span className="local-river-tag">
                          <MapPin size={10} /> Wilayah Pantauan
                        </span>
                      )}
                    </div>
                    <span className={`sensor-status-pill ${s.levelClass}`}>
                      <span className="status-dot" />
                      {s.statusSiaga}
                    </span>
                  </div>

                  {/* SENSOR NAME & LOCATION */}
                  <div className="sensor-title-wrap">
                    <h4 className="sensor-name">{s.nama}</h4>
                    <span className="sensor-location">
                      <MapPin size={12} className="loc-pin" /> {s.lokasi}
                    </span>
                  </div>

                  {/* HERO WATER LEVEL TELEMETRY PANEL */}
                  <div className="sensor-telemetry-hero">
                    <div className="tma-col">
                      <span className="tma-label">Ketinggian Muka Air (TMA)</span>
                      <div className="tma-val-row">
                        <span className="tma-val">{s.ketinggianFormatted}</span>
                        <span className={`tma-capacity-pill ${s.levelClass}`}>{s.rasioPersen}% Tanggul</span>
                      </div>
                    </div>
                    <div className="debit-col">
                      <span className="debit-label">Debit Arus</span>
                      <span className="debit-val">
                        <Waves size={13} className="debit-icon" /> {s.debitAir}
                      </span>
                    </div>
                  </div>

                  {/* TIERED SEGMENTED THRESHOLD METER */}
                  <div className="water-level-meter-wrapper">
                    <div className="water-meter-track-tiered">
                      <div
                        className={`water-meter-fill ${s.levelClass}`}
                        style={{ width: `${s.rasioPersen}%` }}
                      >
                        <span className="meter-liquid-glow" />
                      </div>
                    </div>
                    <div className="water-meter-thresholds">
                      <span className={s.rasioPersen <= 40 ? 'step-active' : ''}>Normal</span>
                      <span className={s.rasioPersen > 40 && s.rasioPersen <= 60 ? 'step-active' : ''}>Waspada</span>
                      <span className={s.rasioPersen > 60 && s.rasioPersen <= 80 ? 'step-active' : ''}>Siaga</span>
                      <span className={s.rasioPersen > 80 ? 'step-active' : ''}>Bahaya</span>
                    </div>
                  </div>

                  {/* FOOTER: TREND PILL + TIMESTAMP */}
                  <div className="sensor-footer-row">
                    <span className={`sensor-trend-pill ${s.tren.toLowerCase().includes('meningkat') || s.tren.toLowerCase().includes('pekat') ? 'trend-up' : s.tren.toLowerCase().includes('surut') ? 'trend-down' : 'trend-steady'}`}>
                      {s.tren.toLowerCase().includes('meningkat') || s.tren.toLowerCase().includes('pekat') ? '📈' : s.tren.toLowerCase().includes('surut') ? '📉' : '⚖️'} {s.tren}
                    </span>
                    <span className="sensor-update-time">
                      <Clock size={11} /> {s.terakhirUpdate}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* 9. TRANSPARANSI SUMBER DATA TERBUKA PEMERINTAH (OPEN DATA INDONESIA) */}
      <div className="clean-white-card bmkg-opendata-catalog-card">
        <div className="card-section-heading">
          <div className="heading-left">
            <span className="card-heading-tag emerald">SATU DATA INDONESIA & API TERBUKA RESMI</span>
            <h3>Transparansi Sumber Open Government Data</h3>
            <p>SalingJaga mengintegrasikan data terbuka publik tanpa memungut biaya, menghubungkan portal kementerian dan lembaga negara secara transparan.</p>
          </div>
        </div>

        <div className="opendata-links-grid">
          <a href="https://data.bmkg.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col bmkg"><Radio size={20} /></div>
            <div className="od-text-col">
              <strong>BMKG InaTEWS & Cuaca Terbuka</strong>
              <span>Gempabumi, tsunami, dan radar cuaca Doppler se-Indonesia.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>

          <a href="https://ispu.menlhk.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col klhk"><Wind size={20} /></div>
            <div className="od-text-col">
              <strong>KLHK ISPUnet</strong>
              <span>Indeks Standar Pencemar Udara & konsentrasi mikro PM2.5.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>

          <a href="https://magma.esdm.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col magma"><Mountain size={20} /></div>
            <div className="od-text-col">
              <strong>PVMBG MAGMA Indonesia (ESDM)</strong>
              <span>Status tingkat aktivitas gunung api & mitigasi geologi.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>

          <a href="https://sipongi.menlhk.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col sipongi"><Flame size={20} /></div>
            <div className="od-text-col">
              <strong>SiPongi KLHK Karhutla</strong>
              <span>Deteksi titik panas satelit MODIS & VIIRS 24 jam.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>

          <a href="https://maritim.bmkg.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col maritim"><Waves size={20} /></div>
            <div className="od-text-col">
              <strong>Pusat Meteorologi Maritim BMKG</strong>
              <span>Prediksi pasang surut air laut dan peringatan banjir rob pesisir.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>

          <a href="https://data.go.id" target="_blank" rel="noreferrer" className="opendata-item-link">
            <div className="od-icon-col gov"><Layers size={20} /></div>
            <div className="od-text-col">
              <strong>Satu Data Indonesia (data.go.id)</strong>
              <span>Portal agregasi data terbuka nasional kementerian/lembaga.</span>
            </div>
            <ArrowUpRight size={16} className="od-arrow" />
          </a>
        </div>
      </div>

      {/* 10. PANDUAN EVAKUASI & NOMOR DARURAT BEBAS PULSA BMKG / BNPB */}
      <div className="bmkg-emergency-actions-card">
        <div className="action-card-left">
          <div className="action-icon-shield">
            <ShieldCheck size={28} />
          </div>
          <div>
            <h3>Butuh Bantuan Darurat atau Mengalami Musibah?</h3>
            <p>Hubungi saluran siaga 24 jam bebas pulsa atau deklarasikan laporan bencana resmi agar armada relawan segera dikerahkan.</p>
          </div>
        </div>

        <div className="action-buttons-group">
          <a href="tel:117" className="btn-call-emergency-cta bnpb">
            <Phone size={16} />
            <span>Telepon BNPB: <strong>117</strong> (Bebas Pulsa)</span>
          </a>
          <a href="tel:196" className="btn-call-emergency-cta bmkg">
            <Radio size={16} />
            <span>Call Center BMKG: <strong>196</strong></span>
          </a>
          <button type="button" className="btn-call-emergency-cta report" onClick={onOpenReportForm}>
            <AlertTriangle size={16} />
            <span>Deklarasikan Laporan</span>
          </button>
        </div>
      </div>

      {/* SHAKEMAP MODAL */}
      {showShakemapModal && gempa?.shakemapUrl && typeof document !== 'undefined' && createPortal(
        <div className="shakemap-modal-backdrop" onClick={() => setShowShakemapModal(false)}>
          <div className="shakemap-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="shakemap-modal-head">
              <div>
                <h3>Peta Guncangan Gempabumi (Shakemap BMKG)</h3>
                <p>Sumber Resmi: BMKG InaTEWS ({gempa.Wilayah})</p>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowShakemapModal(false)}
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <div className="shakemap-img-container">
              <img
                src={gempa.shakemapUrl}
                alt={`Shakemap ${gempa.Wilayah}`}
                className="shakemap-full-img"
              />
            </div>
            <div className="shakemap-modal-foot">
              <span>Magnitude: <strong>{gempa.Magnitude} SR</strong> | Kedalaman: <strong>{gempa.Kedalaman}</strong></span>
              <a
                href="https://data.bmkg.go.id"
                target="_blank"
                rel="noreferrer"
                className="btn-bmkg-link"
              >
                Portal Resmi BMKG <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* VOLCANO KRB MAP MODAL */}
      {selectedVolcanoForMap && typeof document !== 'undefined' && createPortal(
        <VolcanoMapModal
          volcano={selectedVolcanoForMap}
          onClose={() => setSelectedVolcanoForMap(null)}
          onNavigateToMainMap={() => {
            const v = selectedVolcanoForMap
            setSelectedVolcanoForMap(null)
            if (setSelectedId) setSelectedId(v.id)
            if (setCitizenTab) setCitizenTab('peta')
            if (onNavigateToMap) onNavigateToMap(v)
          }}
        />,
        document.body
      )}
    </div>
  )
}

function VolcanoMapModal({ volcano, onClose, onNavigateToMainMap }) {
  const mapContainerRef = useRef(null)

  useEffect(() => {
    if (!mapContainerRef.current || !volcano) return

    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id
    }

    const lat = volcano.lat || -8.5389
    const lng = volcano.lng || 122.7686
    const radiusKm = volcano.radiusBahayaKm || 5
    const isLevel4 = volcano.levelCode === 4
    const color = isLevel4 ? '#dc2626' : volcano.levelCode === 3 ? '#ea580c' : '#d97706'

    let map = null
    try {
      map = L.map(mapContainerRef.current, {
        center: [lat, lng],
        zoom: 11,
        zoomControl: true,
        scrollWheelZoom: true,
        touchZoom: true,
      })
    } catch (e) {
      console.warn('Volcano map init error:', e)
      return
    }

    // Topographic / Relief map layer (ESRI World Topo Map)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri, USGS, PVMBG',
      maxZoom: 18,
    }).addTo(map)

    // Secondary sectoral zone if present and larger
    if (volcano.radiusSektoralKm && volcano.radiusSektoralKm > radiusKm) {
      const sectorCircle = L.circle([lat, lng], {
        radius: volcano.radiusSektoralKm * 1000,
        color: '#f97316',
        weight: 2,
        opacity: 0.8,
        fillColor: '#ea580c',
        fillOpacity: 0.1,
        dashArray: '6, 6',
      }).addTo(map)
      sectorCircle.bindPopup(`<b>Zona Bahaya Sektoral (${volcano.radiusSektoralKm} km)</b><br>Perluasan sektoral bukaan kawah aktif.`)
    }

    // Danger Radius Circle (KRB Utama)
    const dangerCircle = L.circle([lat, lng], {
      radius: radiusKm * 1000,
      color: color,
      weight: 2.8,
      opacity: 0.95,
      fillColor: color,
      fillOpacity: isLevel4 ? 0.25 : 0.18,
      dashArray: '5, 8',
    }).addTo(map)

    dangerCircle.bindPopup(`<b>Zona Bahaya Steril (${radiusKm} km)</b><br>${volcano.rekomendasi}`)

    // Volcano Center Pin Marker
    const volcanoIcon = L.divIcon({
      className: 'volcano-modal-pin-icon',
      html: `
        <div class="custom-marker-wrapper volcano-marker-wrapper">
          <div class="custom-marker-pulse ${isLevel4 ? 'pulse-awas' : 'pulse-siaga'}" style="background-color: ${color}"></div>
          <div class="custom-marker-pin volcano-pin" style="background-color: ${color}; border: 2px solid #ffffff;">
            <span class="volcano-emoji">🌋</span>
          </div>
        </div>
      `,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    })

    const marker = L.marker([lat, lng], { icon: volcanoIcon }).addTo(map)
    marker.bindPopup(`
      <div style="font-family: inherit; font-size: 0.88rem; line-height: 1.45; min-width: 200px;">
        <strong style="color: ${color}; font-size: 1rem;">🌋 ${volcano.nama}</strong><br/>
        <span style="font-size: 0.8rem; color: #475569;">${volcano.lokasi}</span><br/>
        <div style="margin: 6px 0 4px 0; padding: 3px 8px; background: ${isLevel4 ? '#fee2e2' : '#ffedd5'}; color: ${isLevel4 ? '#991b1b' : '#9a3412'}; border-radius: 6px; font-weight: 800; font-size: 0.75rem; display: inline-block;">
          ${volcano.level}
        </div>
        <div style="font-size: 0.8rem; color: #334155; margin-top: 4px;">
          Radius Bahaya: <strong>${radiusKm} km</strong>
        </div>
      </div>
    `).openPopup()

    const timer = setTimeout(() => {
      if (map) map.invalidateSize()
    }, 280)

    return () => {
      clearTimeout(timer)
      try {
        if (map) map.remove()
      } catch (e) {
        console.warn('Volcano map remove error:', e)
      }
      if (mapContainerRef.current) {
        delete mapContainerRef.current._leaflet_id
      }
    }
  }, [volcano])

  return (
    <div className="volcano-modal-backdrop" onClick={onClose}>
      <div className="volcano-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className="volcano-modal-head">
          <div className="volcano-modal-head-info">
            <div className="volcano-modal-badge-row">
              <span className={`volcano-level-pill ${volcano.levelClass}`}>
                🌋 {volcano.level}
              </span>
              {volcano.statusVONA && (
                <span className="volcano-vona-pill">
                  VONA: <strong>{volcano.statusVONA}</strong>
                </span>
              )}
            </div>
            <h3>Peta Kawasan Rawan Bencana (KRB) — {volcano.nama}</h3>
            <p>📍 {volcano.lokasi} • {volcano.posPengamatan}</p>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            aria-label="Tutup Peta Gunung Berapi"
          >
            <X size={20} />
          </button>
        </div>

        {/* MAP CONTAINER */}
        <div className="volcano-modal-map-wrap">
          <div ref={mapContainerRef} className="volcano-leaflet-container" />
          <div className="volcano-map-overlay-badges">
            <span className="map-overlay-chip danger">
              <ShieldAlert size={12} /> Radius Steril: {volcano.radiusBahayaKm} Km
            </span>
            {volcano.radiusSektoralKm && volcano.radiusSektoralKm > volcano.radiusBahayaKm && (
              <span className="map-overlay-chip sector">
                ⚠️ Sektoral: {volcano.radiusSektoralKm} Km
              </span>
            )}
            <span className="map-overlay-chip gps">
              📍 [{volcano.lat}, {volcano.lng}]
            </span>
          </div>
        </div>

        {/* MITIGATION DETAILS */}
        <div className="volcano-modal-body">
          <div className="volcano-modal-grid">
            <div className="volcano-info-col">
              <span className="info-col-label">Aktivitas Letusan Terkini:</span>
              <p className="info-col-text">{volcano.keterangan}</p>
            </div>
            <div className="volcano-info-col highlight">
              <span className="info-col-label alert">⚠️ Arahan & Rekomendasi PVMBG:</span>
              <p className="info-col-text">{volcano.rekomendasi}</p>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="volcano-modal-foot">
          <span className="source-note">
            Sumber Data: <strong>PVMBG MAGMA Indonesia (Badan Geologi ESDM)</strong>
          </span>
          <div className="foot-actions">
            <button
              type="button"
              className="btn-goto-main-map"
              onClick={onNavigateToMainMap}
              title="Buka dan fokuskan pada peta bencana utama"
            >
              <Navigation size={14} />
              <span>Buka di Peta GIS Utama</span>
            </button>
            <button type="button" className="btn-close-volcano-modal" onClick={onClose}>
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
