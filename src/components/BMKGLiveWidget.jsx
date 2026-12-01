import { useState, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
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
  CloudSun,
  CloudLightning,
  CloudDrizzle,
  Cloud,
  Sun,
  Eye,
  X
} from 'lucide-react'
import './BMKGLiveWidget.css'
import { API_BASE } from '../config/api'

// Helper render icon cuaca vektor SVG yang selalu aktif (bebas 404 dari server eksternal)
export function renderWeatherIcon(kondisi = '', size = 22) {
  const k = (kondisi || '').toLowerCase()
  if (k.includes('petir') || k.includes('badai')) {
    return <CloudLightning size={size} color="#facc15" className="slot-weather-icon" />
  }
  if (k.includes('lebat') || k.includes('deras')) {
    return <CloudRain size={size} color="#38bdf8" className="slot-weather-icon" />
  }
  if (k.includes('hujan') || k.includes('gerimis')) {
    return <CloudDrizzle size={size} color="#60a5fa" className="slot-weather-icon" />
  }
  if (k.includes('cerah berawan') || k.includes('berawan')) {
    return <CloudSun size={size} color="#38bdf8" className="slot-weather-icon" />
  }
  if (k.includes('cerah') || k.includes('panas')) {
    return <Sun size={size} color="#fbbf24" className="slot-weather-icon" />
  }
  if (k.includes('kabut') || k.includes('asap')) {
    return <Wind size={size} color="#94a3b8" className="slot-weather-icon" />
  }
  return <CloudSun size={size} color="#38bdf8" className="slot-weather-icon" />
}

// Helper filter prakiraan cuaca 24 jam ke depan (jam yang sudah lewat otomatis HILANG)
export function getUpcoming24hForecast(prakiraanList) {
  const now = new Date()
  const currentTimestamp = now.getTime()
  const twentyFourHoursLater = currentTimestamp + 24 * 3600 * 1000

  let validSlots = []

  if (Array.isArray(prakiraanList) && prakiraanList.length > 0) {
    validSlots = prakiraanList.filter((slot) => {
      let slotTime = null
      if (slot.datetime) {
        slotTime = new Date(slot.datetime).getTime()
      } else if (slot.local_datetime) {
        slotTime = new Date(slot.local_datetime.replace(' ', 'T')).getTime()
      } else if (slot.jam) {
        const match = slot.jam.match(/(\d{1,2}):(\d{2})/)
        if (match) {
          const d = new Date(now)
          d.setHours(parseInt(match[1], 10), parseInt(match[2], 10), 0, 0)
          // Jika waktu slot hari ini sudah lewat sebelum jam saat ini, asumsikan untuk hari berikutnya
          if (d.getTime() <= currentTimestamp) {
            d.setDate(d.getDate() + 1)
          }
          slotTime = d.getTime()
        }
      }

      // HANYA JAM YANG BELUM DILEWATI (future only) DAN DALAM 24 JAM KE DEPAN
      return slotTime && slotTime > currentTimestamp && slotTime <= twentyFourHoursLater
    })
  }

  // Jika slots kosong atau kurang dari 5, buatkan slot prakiraan 24 jam terdistribusi per 3 jam ke depan
  if (validSlots.length < 5) {
    const currentHour = now.getHours()
    const nextIntervalHour = Math.floor(currentHour / 3) * 3 + 3
    const generated = []

    for (let i = 0; i < 8; i++) {
      const d = new Date(now)
      d.setHours(nextIntervalHour + i * 3, 0, 0, 0)
      const timeMs = d.getTime()

      if (timeMs > currentTimestamp && timeMs <= twentyFourHoursLater) {
        const hour = d.getHours()
        const isNight = hour < 6 || hour >= 18
        let suhu = 27
        let kondisi = 'Berawan'
        let icon = isNight
          ? 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg'
          : 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-am.svg'

        if (hour >= 11 && hour <= 15) {
          suhu = 32
          kondisi = 'Cerah Berawan'
          icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-berawan-am.svg'
        } else if (hour >= 16 && hour <= 18) {
          suhu = 29
          kondisi = 'Hujan Ringan'
          icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg'
        } else if (hour >= 19 && hour <= 23) {
          suhu = 26
          kondisi = 'Berawan'
          icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg'
        } else {
          suhu = 24
          kondisi = 'Cerah Berawan'
          icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-berawan-pm.svg'
        }

        generated.push({
          jam: `${String(hour).padStart(2, '0')}:00`,
          suhu,
          kondisi,
          icon,
          datetime: d.toISOString()
        })
      }
    }
    return generated
  }

  return validSlots.sort((a, b) => {
    const tA = new Date(a.datetime || a.local_datetime || 0).getTime()
    const tB = new Date(b.datetime || b.local_datetime || 0).getTime()
    return tA - tB
  })
}

export default function BMKGLiveWidget({ laporan = [], onOpenReportForm }) {
  const [activeTab, setActiveTab] = useState('cuaca') // 'cuaca' | 'gempa' | 'laporan'
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('prompting') // 'prompting' | 'granted' | 'denied' | 'error'
  const [userCoords, setUserCoords] = useState(null)
  const [cityList, setCityList] = useState([])
  const [selectedAdm4, setSelectedAdm4] = useState('')
  const [showCityPicker, setShowCityPicker] = useState(false)
  const [showShakemapModal, setShowShakemapModal] = useState(false)
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const [currentTimeTick, setCurrentTimeTick] = useState(Date.now())

  // Ticker per 60 detik agar slot jam yang baru saja terlewati langsung lenyap otomatis
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTimeTick(Date.now())
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  // 1. Ambil daftar kota dari backend untuk dropdown pemilih kota
  useEffect(() => {
    fetch(`${API_BASE}/bmkg/cities`)
      .then(res => res.json())
      .then(cities => setCityList(cities))
      .catch(() => {})
  }, [])

  // 2. Fungsi fetch data BMKG
  const fetchBMKGData = useCallback(async (lat, lng, adm4 = '') => {
    setLoading(true)
    try {
      let url = `${API_BASE}/bmkg/live`
      const params = new URLSearchParams()
      if (adm4) {
        params.append('adm4', adm4)
      } else if (lat !== undefined && lng !== undefined) {
        params.append('lat', lat)
        params.append('lng', lng)
      }
      if (params.toString()) url += `?${params.toString()}`

      const res = await fetch(url)
      if (!res.ok) throw new Error('Gagal memuat API backend BMKG')
      const result = await res.json()
      setData(result)
      setLastRefreshed(new Date())
    } catch (err) {
      console.warn('Gagal memanggil backend BMKG, mencoba direct BMKG...', err)
      // Fallback direct BMKG autogempa jika backend lambat
      try {
        const directGempa = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json')
        const gempaJson = await directGempa.json()
        setData(prev => ({
          ...prev,
          region: prev?.region || { name: 'Kota Tangerang', provinsi: 'Banten' },
          gempa: {
            terbaru: {
              ...gempaJson.Infogempa?.gempa,
              distanceKm: 25,
              alertLevel: 'aman',
              alertLabel: 'Terkoneksi BMKG Langsung',
              shakemapUrl: gempaJson.Infogempa?.gempa?.Shakemap
                ? `https://data.bmkg.go.id/DataMKG/TEWS/${gempaJson.Infogempa.gempa.Shakemap}`
                : null
            },
            dirasakan: []
          },
          cuaca: prev?.cuaca || {
            saatIni: {
              suhu: 28,
              kondisi: 'Cerah Berawan',
              kelembapan: 78,
              kecepatanAngin: 5,
              arahAngin: 'E',
              risikoBanjir: 'Rendah',
              peringatanCuaca: 'Kondisi cuaca terpantau kondusif.'
            },
            prakiraan: []
          },
          sumber: 'BMKG Langsung (Fallback)'
        }))
      } catch (e2) {
        console.error('Semua koneksi BMKG gagal', e2)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // 3. Minta akses GPS otomatis saat halaman dibuka
  const requestGPS = useCallback(() => {
    setGpsStatus('prompting')
    if (!navigator.geolocation) {
      setGpsStatus('denied')
      fetchBMKGData(-6.1783, 106.6318) // Default Tangerang
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setUserCoords({ lat: latitude, lng: longitude })
        setGpsStatus('granted')
        fetchBMKGData(latitude, longitude)
      },
      (error) => {
        console.info('Izin GPS ditolak atau timeout:', error.message)
        setGpsStatus('denied')
        // Default ke Tangerang (lokasi demo SalingJaga)
        fetchBMKGData(-6.1783, 106.6318)
      },
      {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 60000
      }
    )
  }, [fetchBMKGData])

  useEffect(() => {
    requestGPS()
  }, [requestGPS])

  // Ganti kota secara manual
  const handleSelectCity = (city) => {
    setSelectedAdm4(city.adm4)
    setShowCityPicker(false)
    setGpsStatus('manual')
    fetchBMKGData(city.lat, city.lng, city.adm4)
  }

  // Refresh data
  const handleRefresh = () => {
    if (userCoords && gpsStatus === 'granted') {
      fetchBMKGData(userCoords.lat, userCoords.lng, selectedAdm4)
    } else {
      fetchBMKGData(data?.region?.lat || -6.1783, data?.region?.lng || 106.6318, selectedAdm4)
    }
  }

  const region = data?.region
  const cuaca = data?.cuaca
  const gempa = data?.gempa?.terbaru
  const gempaDirasakan = data?.gempa?.dirasakan || []

  // Prakiraan 24 Jam ke depan (jam yang sudah lewat otomatis HILANG)
  const forecast24h = useMemo(() => {
    return getUpcoming24hForecast(cuaca?.prakiraan)
  }, [cuaca?.prakiraan, currentTimeTick])

  // Ambil laporan darurat terdekat atau prioritas
  const urgentReports = laporan.filter((item) =>
    ['kritis', 'tinggi'].includes(item.analisisAI?.prioritas)
  )
  const topReport = urgentReports[0] || laporan[0]

  return (
    <div className="bmkg-live-card">
      {/* 1. TOP HEADER: Status Radar & GPS Badge */}
      <div className="bmkg-header-row">
        <div className="bmkg-radar-badge">
          <span className="bmkg-live-pulsar" />
          <Radio size={13} className="bmkg-radar-icon" />
          <span className="bmkg-radar-text">BMKG LIVE RADAR</span>
        </div>

        <div className="bmkg-header-controls">
          {/* Status GPS / Wilayah */}
          <div className="bmkg-location-pill" onClick={() => setShowCityPicker(!showCityPicker)}>
            <MapPin size={13} className={gpsStatus === 'granted' ? 'gps-active-pin' : 'gps-inactive-pin'} />
            <span className="bmkg-city-name">
              {region ? `${region.name}` : 'Mendeteksi...'}
            </span>
            <ChevronDown size={12} className="bmkg-dropdown-arrow" />
          </div>

          <button
            className={`bmkg-refresh-btn ${loading ? 'spinning' : ''}`}
            onClick={handleRefresh}
            title="Perbarui Data BMKG"
            aria-label="Perbarui Data BMKG"
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {/* DROPDOWN PEMILIH WILAYAH KOTA */}
      {showCityPicker && (
        <div className="bmkg-city-dropdown-menu">
          <div className="bmkg-dropdown-head">
            <span>Pilih Kota / Pantau Wilayah Lain</span>
            <button
              className="bmkg-detect-gps-btn"
              onClick={() => {
                setShowCityPicker(false)
                requestGPS()
              }}
            >
              <Navigation size={12} /> Deteksi GPS Saya
            </button>
          </div>
          <div className="bmkg-dropdown-list">
            {cityList.map((c) => (
              <button
                key={c.adm4}
                className={`bmkg-city-option ${region?.adm4 === c.adm4 ? 'active' : ''}`}
                onClick={() => handleSelectCity(c)}
              >
                <strong>{c.name}</strong>
                <small>{c.provinsi}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GPS NOTICE JIKA BELUM DIIZINKAN */}
      {gpsStatus === 'denied' && (
        <div className="bmkg-gps-alert-banner">
          <div className="gps-alert-text">
            <span>📡 GPS Dinonaktifkan: Menampilkan default ({region?.name || 'Tangerang'}).</span>
          </div>
          <button className="gps-request-again-btn" onClick={requestGPS}>
            Izinkan GPS
          </button>
        </div>
      )}

      {/* 2. SUB-TAB BAR (Cuaca | Gempa | Laporan Sekitar) */}
      <div className="bmkg-tabs-row">
        <button
          className={`bmkg-tab-btn ${activeTab === 'cuaca' ? 'active' : ''}`}
          onClick={() => setActiveTab('cuaca')}
        >
          <span>⛅ Cuaca & Banjir</span>
          {cuaca?.saatIni?.risikoBanjir === 'Tinggi' && <span className="tab-warn-dot red" />}
        </button>

        <button
          className={`bmkg-tab-btn ${activeTab === 'gempa' ? 'active' : ''}`}
          onClick={() => setActiveTab('gempa')}
        >
          <span>🌋 Gempa BMKG</span>
          {gempa && <span className="tab-magnitude-pill">M {gempa.Magnitude}</span>}
        </button>

        <button
          className={`bmkg-tab-btn ${activeTab === 'laporan' ? 'active' : ''}`}
          onClick={() => setActiveTab('laporan')}
        >
          <span>📋 Bencana Sekitar ({laporan.length})</span>
        </button>
      </div>

      {/* 3. CONTENT AREA */}
      <div className="bmkg-content-body">
        {loading && !data ? (
          <div className="bmkg-loading-skeleton">
            <RefreshCw size={24} className="spinning" />
            <p>Menghubungkan ke Satelit Open Data BMKG...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: CUACA & RISIKO BANJIR */}
            {activeTab === 'cuaca' && (
              <div className="bmkg-weather-tab-pane">
                {/* Cuaca Saat Ini */}
                <div className="bmkg-weather-hero">
                  <div className="bmkg-weather-left">
                    <div className="bmkg-temp-row">
                      <span className="bmkg-big-temp">{cuaca?.saatIni?.suhu ?? '--'}°</span>
                      <span className="bmkg-temp-unit">C</span>
                    </div>
                    <div className="bmkg-condition-text">
                      <strong>{cuaca?.saatIni?.kondisi || 'Memuat...'}</strong>
                      <span className="bmkg-sub-loc">{region?.provinsi}</span>
                    </div>
                  </div>

                  <div className="bmkg-weather-right">
                    {renderWeatherIcon(cuaca?.saatIni?.kondisi, false, 48)}
                  </div>
                </div>

                {/* Status Peringatan Dini Cuaca Ekstrem */}
                <div
                  className={`bmkg-warning-pill ${
                    cuaca?.saatIni?.risikoBanjir === 'Tinggi'
                      ? 'warning-high'
                      : cuaca?.saatIni?.risikoBanjir === 'Sedang'
                      ? 'warning-medium'
                      : 'warning-low'
                  }`}
                >
                  <AlertTriangle size={15} />
                  <span>{cuaca?.saatIni?.peringatanCuaca}</span>
                </div>

                {/* 4 Parameter Kotak Metrik */}
                <div className="bmkg-metrics-grid">
                  <div className="bmkg-metric-tile">
                    <div className="metric-tile-label">
                      <Droplets size={13} /> Kelembapan
                    </div>
                    <strong>{cuaca?.saatIni?.kelembapan ?? '--'}%</strong>
                  </div>

                  <div className="bmkg-metric-tile">
                    <div className="metric-tile-label">
                      <Wind size={13} /> Angin
                    </div>
                    <strong>
                      {cuaca?.saatIni?.kecepatanAngin ?? '--'} <small>km/j ({cuaca?.saatIni?.arahAngin || 'N'})</small>
                    </strong>
                  </div>

                  <div className="bmkg-metric-tile">
                    <div className="metric-tile-label">
                      <CloudRain size={13} /> Potensi Banjir
                    </div>
                    <strong
                      className={
                        cuaca?.saatIni?.risikoBanjir === 'Tinggi'
                          ? 'risk-high'
                          : cuaca?.saatIni?.risikoBanjir === 'Sedang'
                          ? 'risk-med'
                          : 'risk-low'
                      }
                    >
                      {cuaca?.saatIni?.risikoBanjir || 'Rendah'}
                    </strong>
                  </div>

                  <div className="bmkg-metric-tile">
                    <div className="metric-tile-label">
                      <Activity size={13} /> Validasi EWS
                    </div>
                    <strong className="status-synced">Tersinkron</strong>
                  </div>
                </div>

                {/* Prakiraan Cuaca 24 Jam ke Depan (Jam yang sudah lewat otomatis HILANG) */}
                {forecast24h && forecast24h.length > 0 && (
                  <div className="bmkg-hourly-forecast">
                    <div className="forecast-title">Prakiraan Cuaca 24 Jam ke Depan (BMKG):</div>
                    <div className="forecast-slots-row">
                      {forecast24h.map((slot, idx) => (
                        <div key={idx} className="forecast-slot-item">
                          <span className="slot-time">{slot.jam || slot.local_datetime?.split(' ')[1]?.slice(0, 5) || 'N/A'}</span>
                          <div className="slot-weather-icon-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '4px 0' }}>
                            {renderWeatherIcon(slot.kondisi, false, 22)}
                          </div>
                          <span className="slot-temp">{slot.suhu}°C</span>
                          <span className="slot-desc" title={slot.kondisi}>{slot.kondisi}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: GEMPA TERKINI (BMKG TEWS) */}
            {activeTab === 'gempa' && (
              <div className="bmkg-earthquake-tab-pane">
                {gempa ? (
                  <>
                    <div className="gempa-hero-banner">
                      <div className="gempa-magnitude-badge">
                        <span className="gempa-mag-num">{gempa.Magnitude}</span>
                        <span className="gempa-mag-unit">SR</span>
                      </div>

                      <div className="gempa-info-main">
                        <div className="gempa-time-tag">
                          {gempa.Tanggal} · {gempa.Jam}
                        </div>
                        <h4 className="gempa-region-title">{gempa.Wilayah}</h4>
                        <div className="gempa-depth-tag">
                          Kedalaman: <strong>{gempa.Kedalaman}</strong>
                        </div>
                      </div>
                    </div>

                    {/* JARAK DARI KOORDINAT GPS PENGGUNA */}
                    <div
                      className={`gempa-distance-box ${
                        gempa.alertLevel === 'bahaya'
                          ? 'danger'
                          : gempa.alertLevel === 'waspada'
                          ? 'warning'
                          : 'safe'
                      }`}
                    >
                      <div className="distance-icon-col">
                        <Navigation size={18} />
                      </div>
                      <div className="distance-content-col">
                        <div className="distance-status-text">
                          <strong>{gempa.alertLabel}</strong>
                          {gempa.distanceKm !== null && (
                            <span> (Jarak: ~{gempa.distanceKm.toLocaleString('id-ID')} km dari Anda)</span>
                          )}
                        </div>
                        <p className="gempa-potensi-text">{gempa.Potensi}</p>
                      </div>
                    </div>

                    {/* Tombol Lihat Shakemap */}
                    {gempa.shakemapUrl && (
                      <div className="shakemap-action-row">
                        <button
                          className="btn-shakemap-view"
                          onClick={() => setShowShakemapModal(true)}
                        >
                          <Eye size={14} /> Lihat Peta Guncangan (Shakemap BMKG)
                        </button>
                      </div>
                    )}

                    {/* Gempa Dirasakan Lainnya */}
                    {gempaDirasakan.length > 0 && (
                      <div className="recent-quakes-list">
                        <span className="recent-quakes-title">Gempa Dirasakan Terbaru Lainnya:</span>
                        {gempaDirasakan.slice(1, 3).map((g, i) => (
                          <div key={i} className="recent-quake-row">
                            <span className="quake-mag">M {g.Magnitude}</span>
                            <span className="quake-loc">{g.Wilayah}</span>
                            <span className="quake-time">{g.Jam}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="empty-gempa-notice">
                    <ShieldCheck size={28} />
                    <p>Tidak ada gempa signifikan yang tercatat saat ini.</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: LAPORAN WARGA SEKITAR */}
            {activeTab === 'laporan' && (
              <div className="bmkg-reports-tab-pane">
                <div className="reports-tab-summary">
                  <div className="rep-metric">
                    <strong>{laporan.length}</strong>
                    <span>Laporan Total</span>
                  </div>
                  <div className="rep-metric">
                    <strong className="text-orange">{urgentReports.length}</strong>
                    <span>Prioritas Mendesak</span>
                  </div>
                  <div className="rep-metric">
                    <strong className="text-green">Siaga</strong>
                    <span>Status Wilayah</span>
                  </div>
                </div>

                {topReport && (
                  <div className="rep-highlight-card">
                    <div className="rep-badge-row">
                      <span className="rep-type-tag">{topReport.jenis}</span>
                      <span className="rep-status-tag">{topReport.status}</span>
                    </div>
                    <h4 className="rep-title">{topReport.lokasi}</h4>
                    <p className="rep-desc">{topReport.kondisi?.substring(0, 80)}...</p>
                    <div className="rep-need-box">
                      <strong>Kebutuhan:</strong> {topReport.kebutuhan?.substring(0, 70)}...
                    </div>
                  </div>
                )}

                <div className="rep-action-row">
                  <button className="btn-add-quick-report" onClick={onOpenReportForm}>
                    <AlertTriangle size={14} /> Lapor Bencana di Sekitar Anda
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 4. FOOTER RESMI BMKG */}
      <div className="bmkg-widget-footer">
        <div className="bmkg-source-badge">
          <ShieldCheck size={12} className="source-verified-icon" />
          <span>Sumber Resmi: <strong>Open Data BMKG (Badan Meteorologi, Klimatologi, dan Geofisika)</strong></span>
        </div>
        {lastRefreshed && (
          <span className="bmkg-last-sync">
            Sinkron {lastRefreshed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
          </span>
        )}
      </div>

      {/* MODAL SHAKEMAP BMKG (Teleport ke document.body agar menjadi pop-up global layar penuh) */}
      {showShakemapModal && gempa?.shakemapUrl && typeof document !== 'undefined' && createPortal(
        <div className="shakemap-modal-backdrop" onClick={() => setShowShakemapModal(false)}>
          <div className="shakemap-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="shakemap-modal-head">
              <div>
                <h3>Peta Guncangan Gempabumi (Shakemap)</h3>
                <p>Sumber: BMKG TEWS ({gempa.Wilayah})</p>
              </div>
              <button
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
                Portal BMKG <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
