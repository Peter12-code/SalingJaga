import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Package, Compass, ArrowRight, ChevronDown, ChevronUp, X, ShieldAlert } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { HAZARD_LEVEL_META } from '../utils/hazardClustering'
import { ACTIVE_VOLCANOES } from '../data/dummyData'
import './DisasterMap.css'

function getDisasterIconSvg(jenis, color) {
  let innerIcon = ''
  if (/banjir/i.test(jenis)) {
    innerIcon = `<path d="M2 13c1.5-2 3.5-2 5 0s3.5 2 5 0 3.5-2 5 0 3.5-2 5 0M2 18c1.5-2 3.5-2 5 0s3.5 2 5 0 3.5-2 5 0 3.5-2 5 0" stroke="white" stroke-width="2.2" stroke-linecap="round" fill="none"/>`
  } else if (/longsor/i.test(jenis)) {
    innerIcon = `<path d="M3 19l8-14 8 14H3zM7 19l4-7 4 7H7z" fill="white"/>`
  } else if (/kebakaran/i.test(jenis)) {
    innerIcon = `<path d="M12 2c0 4-4 6-4 10a6 6 0 0 0 12 0c0-4-4-6-4-10z" fill="white"/>`
  } else if (/gempa/i.test(jenis)) {
    innerIcon = `<path d="M3 12h4l3-7 4 14 3-7h4" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  } else {
    innerIcon = `<circle cx="12" cy="12" r="5" fill="white"/>`
  }

  return `
    <div class="custom-marker-wrapper">
      <div class="custom-marker-pulse" style="background-color: ${color}"></div>
      <div class="custom-marker-pin" style="background-color: ${color}">
        <svg viewBox="0 0 24 24" width="18" height="18">
          ${innerIcon}
        </svg>
      </div>
    </div>
  `
}

function getPoskoIconSvg(kategori) {
  let bgColor = '#15803d' 
  let iconSvg = ''

  if (kategori === 'posko') {
    bgColor = '#16a34a'
    iconSvg = `<path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zM10 13v4H8v-4H5v-2h3V7h2v4h3v2h-3z" fill="white"/>`
  } else if (kategori === 'faskes') {
    bgColor = '#dc2626'
    iconSvg = `<path d="M19 10.5h-5.5V5h-3v5.5H5v3h5.5V19h3v-5.5H19v-3z" fill="white"/>`
  } else {
    bgColor = '#0284c7'
    iconSvg = `<path d="M20 7l-8-4-8 4 8 4 8-4zm-8 6l-8-4v6l8 4 8-4v-6l-8 4z" fill="white"/>`
  }

  return `
    <div class="custom-marker-wrapper">
      <div class="custom-marker-pin shelter-pin" style="background-color: ${bgColor}">
        <svg viewBox="0 0 24 24" width="16" height="16">
          ${iconSvg}
        </svg>
      </div>
    </div>
  `
}

// 3 PILIHAN MODEL PETA: STANDAR, SATELIT, MEDAN
const FREE_MAP_LAYERS = {
  standar: {
    id: 'standar',
    label: 'Standar',
    icon: '🗺️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, OpenStreetMap contributors',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  satelit: {
    id: 'satelit',
    label: 'Satelit',
    icon: '🛰️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
  medan: {
    id: 'medan',
    label: 'Medan',
    icon: '⛰️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, USGS',
    maxZoom: 19,
  },
}

const REGION_MAP_PRESETS = {
  semua: { center: [-0.7893, 113.9213], zoom: 5 },
  banten: { center: [-6.2088, 106.6385], zoom: 12 },
  sumbar: { center: [-0.2620, 100.2750], zoom: 11 },
  ntt: { center: [-8.5380, 122.7820], zoom: 11 },
  kaltim: { center: [-0.5022, 117.1536], zoom: 12 },
  jabar: { center: [-6.8172, 107.1425], zoom: 11 },
  sulteng: { center: [-0.9003, 119.8779], zoom: 11 },
}

const matchRegionOnMap = (itemWilayah, itemLokasi, reg) => {
  if (!reg || reg === 'semua') return true
  const text = `${itemWilayah || ''} ${itemLokasi || ''}`.toLowerCase()
  if (reg === 'banten') return /tangerang|banten|ciledug|periuk|karawaci|cipondoh/i.test(text)
  if (reg === 'sumbar') return /agam|padang|sumbar|sumatera barat|marapi|bukittinggi|anai/i.test(text)
  if (reg === 'ntt') return /flores|ntt|lewotobi|konga|lewolaga|nusa tenggara|wulanggitang|eputobi/i.test(text)
  if (reg === 'kaltim') return /samarinda|kaltim|kalimantan|palaran|kunjang/i.test(text)
  if (reg === 'jabar') return /cianjur|majalengka|jawa barat|jabar|cigasong|cugenang/i.test(text)
  if (reg === 'sulteng') return /palu|sigi|donggala|sulawesi tengah|sulteng/i.test(text)
  return true
}

export default function DisasterMap({ regionFilter = 'semua', onlyVerified = false }) {
  const {
    laporan,
    poskoList,
    zonaRawanList,
    selectedId,
    setSelectedId,
    pickingLocation,
    setPickingLocation,
    pickedCoords,
    setPickedCoords,
    setShowForm,
    validasiKomunitas,
    setActiveTab,
  } = useApp()

  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersLayerRef = useRef(null)
  const circlesLayerRef = useRef(null)
  const hazardLayerRef = useRef(null)
  const volcanoLayerRef = useRef(null)
  const pickMarkerRef = useRef(null)
  const currentTileLayerRef = useRef(null)

  const [activeTileLayer, setActiveTileLayer] = useState('standar')
  const [filterType, setFilterType] = useState('semua')
  const [showShelters, setShowShelters] = useState(true)
  const [showZones, setShowZones] = useState(true)
  const [showHazardMap, setShowHazardMap] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!mapInstanceRef.current || !regionFilter) return
    const target = REGION_MAP_PRESETS[regionFilter] || REGION_MAP_PRESETS.semua
    mapInstanceRef.current.flyTo(target.center, target.zoom, { duration: 1.2 })
  }, [regionFilter])
  const [searchingAddress, setSearchingAddress] = useState(false)
  const [searchNotice, setSearchNotice] = useState(null)
  const [isNeedsCollapsed, setIsNeedsCollapsed] = useState(true)
  const [isNeedsDismissed, setIsNeedsDismissed] = useState(false)

  // Filter posko paling membutuhkan logistik / kapasitas kritis
  const poskoMembutuhkan = (poskoList || [])
    .filter((p) => {
      if (p.kategori === 'faskes') return false
      const ratio = p.kapasitas ? Number(p.terisi || 0) / Number(p.kapasitas) : 0
      return ratio >= 0.75 || (p.statusPasokan && /penuh|perlu|kurang|defisit|butuh/i.test(p.statusPasokan))
    })
    .sort((a, b) => {
      const ratioA = a.kapasitas ? Number(a.terisi || 0) / Number(a.kapasitas) : 0
      const ratioB = b.kapasitas ? Number(b.terisi || 0) / Number(b.kapasitas) : 0
      return ratioB - ratioA
    })
    .slice(0, 3)

  const handleFocusPosko = (p) => {
    if (mapInstanceRef.current && p.lat && p.lng) {
      mapInstanceRef.current.flyTo([p.lat, p.lng], 16, { duration: 1.2 })
    }
  }
  const [pickedAddressName, setPickedAddressName] = useState('')

  const activeZonaRawanCount = (regionFilter && regionFilter !== 'semua')
    ? (zonaRawanList || []).filter((z) => matchRegionOnMap(z.wilayah, `${z.nama || ''} ${z.subWilayah || ''}`, regionFilter)).length
    : (zonaRawanList || []).length

  const poskoOnlyCount = (poskoList || []).filter(
    (p) => p.kategori === 'posko' && (regionFilter === 'semua' || matchRegionOnMap(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, regionFilter))
  ).length

  const faskesOnlyCount = (poskoList || []).filter(
    (p) => p.kategori === 'faskes' && (regionFilter === 'semua' || matchRegionOnMap(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, regionFilter))
  ).length

  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapInstanceRef.current) return

    // Bersihkan _leaflet_id jika ada sisa mount sebelumnya agar Leaflet tidak crash
    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id
    }

    const isMobileDevice = typeof window !== 'undefined' && window.innerWidth <= 768

    let map
    try {
      map = L.map(mapContainerRef.current, {
        center: [-0.7893, 113.9213],
        zoom: isMobileDevice ? 4.5 : 5,
        zoomControl: false,
        scrollWheelZoom: false,
        touchZoom: true,
      })
    } catch (err) {
      console.warn('Leaflet container reset warning:', err)
      if (mapContainerRef.current) {
        delete mapContainerRef.current._leaflet_id
        map = L.map(mapContainerRef.current, {
          center: [-0.7893, 113.9213],
          zoom: isMobileDevice ? 4.5 : 5,
          zoomControl: false,
          scrollWheelZoom: false,
          touchZoom: true,
        })
      }
    }

    if (!map) return

    const initialConfig = FREE_MAP_LAYERS[activeTileLayer] || FREE_MAP_LAYERS.standar
    const tileLayer = L.tileLayer(initialConfig.url, {
      attribution: initialConfig.attribution,
      subdomains: initialConfig.subdomains || 'abc',
      maxZoom: initialConfig.maxZoom,
    }).addTo(map)
    currentTileLayerRef.current = tileLayer

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    const markersGroup = L.featureGroup().addTo(map)
    const circlesGroup = L.featureGroup().addTo(map)
    const hazardGroup = L.featureGroup().addTo(map)
    const volcanoGroup = L.featureGroup().addTo(map)

    markersLayerRef.current = markersGroup
    circlesLayerRef.current = circlesGroup
    hazardLayerRef.current = hazardGroup
    volcanoLayerRef.current = volcanoGroup
    mapInstanceRef.current = map

    map.on('click', async (e) => {
      const { lat, lng } = e.latlng
      const coords = { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) }
      setPickedCoords(coords)

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`,
          { headers: { 'Accept-Language': 'id' } }
        )
        const data = await res.json()
        if (data && data.display_name) {
          const parts = []
          if (data.address?.road) parts.push(data.address.road)
          if (data.address?.village || data.address?.suburb) parts.push(data.address.village || data.address.suburb)
          if (data.address?.city || data.address?.county) parts.push(data.address.city || data.address.county)
          const name = parts.length > 0 ? parts.join(', ') : data.display_name.split(',').slice(0, 2).join(',')
          setPickedAddressName(name)
        }
      } catch {
        setPickedAddressName('')
      }
    })

    const resizeTimer = setTimeout(() => {
      if (mapInstanceRef.current === map) map.invalidateSize()
    }, 250)

    return () => {
      clearTimeout(resizeTimer)
      try {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove()
        }
      } catch (e) {
        console.warn('Map cleanup error:', e)
      }
      mapInstanceRef.current = null
      if (mapContainerRef.current) {
        delete mapContainerRef.current._leaflet_id
      }
    }
  }, [])

  useEffect(() => {
    if (!mapInstanceRef.current) return
    if (currentTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(currentTileLayerRef.current)
    }
    const config = FREE_MAP_LAYERS[activeTileLayer] || FREE_MAP_LAYERS.standar
    const newLayer = L.tileLayer(config.url, {
      attribution: config.attribution,
      subdomains: config.subdomains || 'abc',
      maxZoom: config.maxZoom,
    }).addTo(mapInstanceRef.current)
    newLayer.bringToBack()
    currentTileLayerRef.current = newLayer
  }, [activeTileLayer])

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault()
    if (!searchQuery.trim()) return

    const q = searchQuery.toLowerCase().trim()

    const localMatch =
      laporan.find((l) => (l.lokasi || '').toLowerCase().includes(q) || (l.jenis || l.kategori || '').toLowerCase().includes(q)) ||
      poskoList.find((p) => (p.nama || '').toLowerCase().includes(q)) ||
      ACTIVE_VOLCANOES.find((v) => (v.nama || '').toLowerCase().includes(q) || (v.lokasi || '').toLowerCase().includes(q))

    if (localMatch && localMatch.lat && localMatch.lng) {
      mapInstanceRef.current?.flyTo([localMatch.lat, localMatch.lng], 15, { duration: 1.2 })
      if (localMatch.id) setSelectedId(localMatch.id)
      setSearchNotice(`Menemukan titik: ${localMatch.nama || localMatch.jenis + ' - ' + localMatch.lokasi}`)
      setTimeout(() => setSearchNotice(null), 4000)
      return
    }

    setSearchingAddress(true)
    setSearchNotice('Mencari koordinat wilayah di OpenStreetMap (Gratis)...')
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery
        )}&countrycodes=id&limit=1`,
        { headers: { 'Accept-Language': 'id' } }
      )
      const data = await res.json()
      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0]
        const targetLat = parseFloat(lat)
        const targetLng = parseFloat(lon)
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([targetLat, targetLng], 14, { duration: 1.5 })
          L.popup()
            .setLatLng([targetLat, targetLng])
            .setContent(
              `<div style="font-family: inherit; font-size: 0.85rem; padding: 4px;">
                <b style="color: #0f4a2b;">📍 Wilayah Ditemukan</b><br/>
                <span style="color: #334155;">${display_name}</span>
              </div>`
            )
            .openOn(mapInstanceRef.current)
          setSearchNotice(`Menuju: ${display_name.split(',').slice(0, 2).join(',')}`)
          setTimeout(() => setSearchNotice(null), 5000)
        }
      } else {
        setSearchNotice('Lokasi tidak ditemukan di wilayah Indonesia.')
        setTimeout(() => setSearchNotice(null), 4000)
      }
    } catch {
      setSearchNotice('Gagal menghubungkan ke server pencarian OpenStreetMap.')
      setTimeout(() => setSearchNotice(null), 4000)
    } finally {
      setSearchingAddress(false)
    }
  }

  useEffect(() => {
    if (!pickingLocation) return
    if (mapContainerRef.current) {
      mapContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.invalidateSize()
      const t = setTimeout(() => {
        mapInstanceRef.current?.invalidateSize()
      }, 300)
      return () => clearTimeout(t)
    }
  }, [pickingLocation])

  useEffect(() => {
    if (!mapInstanceRef.current) return
    const map = mapInstanceRef.current

    if (pickedCoords) {
      const popupHtml = `<b>📍 Titik Bencana Ditandai</b><br>Lat: ${pickedCoords.lat}<br>Lng: ${pickedCoords.lng}${pickedAddressName ? `<br><small style="color: #065f46; font-weight: 600;">${pickedAddressName}</small>` : ''}`

      if (pickMarkerRef.current) {
        pickMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng])
        pickMarkerRef.current.setPopupContent(popupHtml).openPopup()
      } else {
        const pinIcon = L.divIcon({
          className: 'pick-pin-icon',
          html: `<div class="picked-pin-pulse"></div><div class="picked-pin-center">📍</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        })
        const marker = L.marker([pickedCoords.lat, pickedCoords.lng], { icon: pinIcon }).addTo(map)
        marker.bindPopup(popupHtml).openPopup()
        pickMarkerRef.current = marker
      }
    } else if (pickMarkerRef.current) {
      pickMarkerRef.current.remove()
      pickMarkerRef.current = null
    }
  }, [pickedCoords, pickedAddressName])

  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current || !circlesLayerRef.current || !hazardLayerRef.current) return

    const markersGroup = markersLayerRef.current
    const circlesGroup = circlesLayerRef.current
    const hazardGroup = hazardLayerRef.current
    const volcanoGroup = volcanoLayerRef.current

    markersGroup.clearLayers()
    circlesGroup.clearLayers()
    hazardGroup.clearLayers()
    if (volcanoGroup) volcanoGroup.clearLayers()

    // Hanya tampilkan musibah aktif (sembunyikan laporan palsu/karantina hoaks dan yang sudah selesai)
    let filteredLaporan = laporan.filter((l) => {
      if (l.status === 'Karantina Fiktif' || l.terindikasiFiktif) return false
      if (l.status === 'Selesai' || l.status === 'Digabung (Duplikat)') return false
      if (onlyVerified) {
        if (!l.isOfficial && !l.isVerified) {
          const st = (l.status || '').toLowerCase()
          if (!['diproses', 'sedang ditangani', 'selesai', 'disahkan', 'terverifikasi'].includes(st)) {
            return false
          }
        }
      }
      return true
    })

    if (regionFilter && regionFilter !== 'semua') {
      filteredLaporan = filteredLaporan.filter((l) => matchRegionOnMap(l.wilayah, l.lokasi, regionFilter))
    }
    if (filterType === 'kritis') {
      filteredLaporan = filteredLaporan.filter((l) => l.analisisAI?.prioritas === 'kritis')
    } else if (filterType !== 'semua' && filterType !== 'posko' && filterType !== 'faskes' && filterType !== 'gunung') {
      filteredLaporan = filteredLaporan.filter((l) => (l.jenis || l.kategori || '').toLowerCase().includes(filterType.toLowerCase()))
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      filteredLaporan = filteredLaporan.filter(
        (l) => (l.lokasi || '').toLowerCase().includes(q) || (l.jenis || l.kategori || '').toLowerCase().includes(q)
      )
    }

    if (filterType !== 'posko' && filterType !== 'faskes' && filterType !== 'gunung') {
      filteredLaporan.forEach((item) => {
        if (!item.lat || !item.lng) return

        const prio = item.analisisAI?.prioritas || 'sedang'
        let color = '#ca8a04' 
        if (prio === 'kritis') color = '#dc2626'
        else if (prio === 'tinggi') color = '#ea580c'
        else if (prio === 'rendah') color = '#16a34a'

        const customIcon = L.divIcon({
          className: 'disaster-map-icon',
          html: getDisasterIconSvg(item.jenis, color),
          iconSize: [38, 38],
          iconAnchor: [19, 19],
        })

        const marker = L.marker([item.lat, item.lng], { icon: customIcon })

        const popupContent = `
          <div class="map-popup-card">
            <div class="map-popup-badge-row">
              <span class="popup-badge ${prio}">Prioritas ${prio.toUpperCase()}</span>
              <span class="popup-status">${item.status}</span>
            </div>

            <h4 class="map-popup-title">${item.jenis}</h4>
            <div class="map-popup-loc">📍 ${item.lokasi}</div>
            
            <div class="map-popup-stats">
              <div class="popup-stat-item">
                <strong>${item.jumlahWarga}</strong>
                <span>Warga Terdampak</span>
              </div>
              <div class="popup-stat-item">
                <strong>${item.balitaDanLansia || 0}</strong>
                <span>Balita/Lansia</span>
              </div>
              <div class="popup-stat-item">
                <strong>${item.korbanLuka || 0}</strong>
                <span>Luka/Medis</span>
              </div>
            </div>

            <p class="map-popup-desc">${(item.kondisi || item.deskripsi || '').substring(0, 140)}...</p>
          </div>
        `

        marker.bindPopup(popupContent, { maxWidth: 320, className: 'salingjaga-map-popup' })

        marker.on('popupopen', () => {
          setSelectedId(item.id)
        })

        markersGroup.addLayer(marker)

        if (showZones && item.radius) {
          const circleColor = prio === 'kritis' ? '#ef4444' : prio === 'tinggi' ? '#f97316' : '#eab308'
          const circle = L.circle([item.lat, item.lng], {
            radius: item.radius,
            color: circleColor,
            weight: 2,
            opacity: 0.8,
            fillColor: circleColor,
            fillOpacity: 0.12,
            dashArray: '4, 8',
          })
          circlesGroup.addLayer(circle)
        }
      })
    }

    if (showShelters && (filterType === 'semua' || filterType === 'posko' || filterType === 'faskes')) {
      let filteredPosko = (regionFilter && regionFilter !== 'semua')
        ? poskoList.filter((p) => matchRegionOnMap(p.wilayah, `${p.nama || ''} ${p.alamat || ''}`, regionFilter))
        : poskoList

      if (filterType === 'posko') {
        filteredPosko = filteredPosko.filter((p) => p.kategori === 'posko')
      } else if (filterType === 'faskes') {
        filteredPosko = filteredPosko.filter((p) => p.kategori === 'faskes')
      }

      filteredPosko.forEach((posko) => {
        const shelterIcon = L.divIcon({
          className: 'shelter-map-icon',
          html: getPoskoIconSvg(posko.kategori),
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        })

        const shelterMarker = L.marker([posko.lat, posko.lng], { icon: shelterIcon })
        const badgeLabel =
          posko.kategori === 'posko' ? 'Posko Evakuasi' : posko.kategori === 'faskes' ? 'Fasilitas Medis' : 'Depo Logistik'

        const fasList = Array.isArray(posko.fasilitas)
          ? posko.fasilitas
          : (typeof posko.fasilitas === 'string' && posko.fasilitas)
          ? posko.fasilitas.split(',').map((s) => s.trim())
          : ['Dapur Umum', 'Tenda Medis Lapangan']

        const shelterPopup = `
          <div class="map-popup-card">
            <div class="map-popup-badge-row">
              <span class="popup-badge shelter-badge">${badgeLabel}</span>
              <span class="popup-status">${posko.statusPasokan || 'Siaga Aktif'}</span>
            </div>
            <h4 class="map-popup-title">${posko.nama || 'Posko Evakuasi'}</h4>
            <div class="map-popup-stats">
              <div class="popup-stat-item">
                <strong>${posko.terisi || 0} / ${posko.kapasitas || 0}</strong>
                <span>Kapasitas Jiwa</span>
              </div>
              <div class="popup-stat-item">
                <strong>${fasList.length}</strong>
                <span>Fasilitas Terpasang</span>
              </div>
            </div>
            <ul class="shelter-facility-list">
              ${fasList.map((f) => `<li>✓ ${f}</li>`).join('')}
            </ul>
            <div class="shelter-contact">📞 Koordinator: ${posko.kontak || 'Posko Satgas BPBD'}</div>
          </div>
        `
        shelterMarker.bindPopup(shelterPopup, { maxWidth: 320, className: 'salingjaga-map-popup' })
        markersGroup.addLayer(shelterMarker)
      })
    }

    // 3. LAYER ZONA RAWAN BENCANA (AMBANG BATAS RADIUS RW 300 - 500 METER)
    if (showHazardMap) {
      const filteredZones = (regionFilter && regionFilter !== 'semua')
        ? (zonaRawanList || []).filter((z) => matchRegionOnMap(z.wilayah, `${z.nama || ''} ${z.subWilayah || ''}`, regionFilter))
        : (zonaRawanList || [])

      filteredZones.forEach((zone) => {
        if (!zone.lat || !zone.lng) return
        const meta = HAZARD_LEVEL_META[zone.tingkat] || HAZARD_LEVEL_META.waspada

        // Lingkaran Radius Bahaya Setingkat RW (300 - 500m)
        const circle = L.circle([zone.lat, zone.lng], {
          radius: zone.radius || 450,
          color: meta.borderColor,
          weight: zone.tingkat === 'awas' ? 2.5 : 2,
          opacity: 0.9,
          fillColor: meta.fillColor,
          fillOpacity: zone.tingkat === 'awas' ? 0.22 : zone.tingkat === 'siaga' ? 0.17 : 0.13,
          dashArray: zone.tingkat === 'awas' ? '6, 6' : '4, 8',
          className: `hazard-circle-${zone.tingkat}`,
        })

        // Badge Pin Tengah
        const badgeHtml = `
          <div class="custom-hazard-badge badge-${zone.tingkat}">
            <span class="hazard-badge-icon">${meta.icon}</span>
            <span class="hazard-badge-level">${meta.singkat}</span>
            <span class="hazard-badge-count">${zone.jumlahLaporan} Lap</span>
          </div>
        `
        const badgeIcon = L.divIcon({
          className: 'hazard-badge-div',
          html: badgeHtml,
          iconSize: [110, 26],
          iconAnchor: [55, 13],
        })
        const centerMarker = L.marker([zone.lat, zone.lng], { icon: badgeIcon, zIndexOffset: 250 })

        const popupContent = `
          <div class="map-popup-card hazard-popup-card">
            <div class="map-popup-badge-row">
              <span class="popup-badge ${zone.tingkat === 'awas' ? 'kritis' : zone.tingkat === 'siaga' ? 'tinggi' : 'sedang'}">
                🛡️ ${meta.label.toUpperCase()}
              </span>
              <span class="popup-status">Radius RW (${zone.radius || 450}m)</span>
            </div>

            <div class="map-popup-trust-row">
              <span class="popup-trust-tag tag-verified">
                ✅ ${zone.statusVerifikasi || 'Tervalidasi Komunitas'}
              </span>
            </div>

            <h4 class="map-popup-title">${zone.nama}</h4>
            <div class="map-popup-loc">📍 ${zone.wilayah}${zone.subWilayah ? ' • ' + zone.subWilayah : ''}</div>

            <div class="map-popup-stats">
              <div class="popup-stat-item">
                <strong>${zone.jumlahLaporan}</strong>
                <span>Laporan Warga</span>
              </div>
              <div class="popup-stat-item">
                <strong>${zone.skorValidasi || 0}/10</strong>
                <span>Skor Bobot</span>
              </div>
              <div class="popup-stat-item">
                <strong>${zone.radius || 450}m</strong>
                <span>Radius RW</span>
              </div>
            </div>

            <p class="map-popup-desc"><strong>Karakteristik Risiko:</strong> ${zone.deskripsi || ''}</p>

            <div class="hazard-mitigation-box">
              <div class="mitigation-title">⚠️ Tindakan & Jalur Evakuasi:</div>
              <p class="mitigation-text">${zone.rekomendasiMitigasi || 'Ikuti arahan RT/RW menuju titik evakuasi aman.'}</p>
              ${zone.titikEvakuasiAman ? `<div class="mitigation-shelter">🎯 <strong>Titik Kumpul:</strong> ${zone.titikEvakuasiAman}</div>` : ''}
              ${zone.poskoTerdekat ? `<div class="mitigation-shelter">🏠 <strong>Posko Rujukan:</strong> ${zone.poskoTerdekat}</div>` : ''}
            </div>
          </div>
        `

        circle.bindPopup(popupContent, { maxWidth: 340, className: 'salingjaga-map-popup' })
        centerMarker.bindPopup(popupContent, { maxWidth: 340, className: 'salingjaga-map-popup' })

        hazardGroup.addLayer(circle)
        hazardGroup.addLayer(centerMarker)
      })
    }

    // 4. LAYER GUNUNG BERAPI AKTIF (PVMBG MAGMA INDONESIA)
    if (volcanoGroup && filterType !== 'posko' && filterType !== 'faskes') {
      let displayVolcanoes = ACTIVE_VOLCANOES
      if (regionFilter && regionFilter !== 'semua') {
        displayVolcanoes = ACTIVE_VOLCANOES.filter((v) => matchRegionOnMap(v.wilayah, `${v.nama} ${v.lokasi}`, regionFilter))
      }
      if (filterType === 'kritis') {
        displayVolcanoes = displayVolcanoes.filter((v) => v.levelCode >= 4)
      }

      displayVolcanoes.forEach((volcano) => {
        if (!volcano.lat || !volcano.lng) return

        const isAwas = volcano.levelCode === 4
        const color = isAwas ? '#dc2626' : volcano.levelCode === 3 ? '#ea580c' : '#d97706'
        const pulseAnimClass = isAwas ? 'pulse-awas' : 'pulse-siaga'

        const volcanoIcon = L.divIcon({
          className: 'volcano-map-icon',
          html: `
            <div class="custom-marker-wrapper volcano-marker-wrapper">
              <div class="custom-marker-pulse ${pulseAnimClass}" style="background-color: ${color}"></div>
              <div class="custom-marker-pin volcano-pin" style="background-color: ${color}; border: 2px solid #ffffff;">
                <span class="volcano-emoji">🌋</span>
              </div>
            </div>
          `,
          iconSize: [40, 40],
          iconAnchor: [20, 20],
        })

        const marker = L.marker([volcano.lat, volcano.lng], { icon: volcanoIcon, zIndexOffset: 300 })

        const popupContent = `
          <div class="map-popup-card volcano-popup-card">
            <div class="map-popup-badge-row">
              <span class="popup-badge ${volcano.levelClass}">🌋 ${volcano.level.toUpperCase()}</span>
              <span class="popup-status">Radius ${volcano.radiusBahayaKm} Km</span>
            </div>
            <div class="map-popup-trust-row">
              <span class="popup-trust-tag tag-verified">
                🌋 PVMBG MAGMA Indonesia
              </span>
              ${volcano.statusVONA ? `<span class="popup-vona-badge">VONA: ${volcano.statusVONA}</span>` : ''}
            </div>

            <h4 class="map-popup-title">${volcano.nama}</h4>
            <div class="map-popup-loc">📍 ${volcano.lokasi}</div>

            <div class="map-popup-stats">
              <div class="popup-stat-item">
                <strong>${volcano.radiusBahayaKm} km</strong>
                <span>Radius Steril</span>
              </div>
              <div class="popup-stat-item">
                <strong>${volcano.radiusSektoralKm || volcano.radiusBahayaKm} km</strong>
                <span>Sektoral</span>
              </div>
              <div class="popup-stat-item">
                <strong>Level ${volcano.levelCode}</strong>
                <span>Tingkat Siaga</span>
              </div>
            </div>

            <p class="map-popup-desc"><strong>Aktivitas Terkini:</strong> ${volcano.keterangan}</p>

            <div class="volcano-mitigation-box">
              <div class="mitigation-title">⚠️ Rekomendasi PVMBG:</div>
              <p class="mitigation-text">${volcano.rekomendasi}</p>
              <div class="mitigation-shelter">📡 <strong>Pos Pengamatan:</strong> ${volcano.posPengamatan}</div>
            </div>
          </div>
        `

        marker.bindPopup(popupContent, { maxWidth: 340, className: 'salingjaga-map-popup' })
        volcanoGroup.addLayer(marker)

        // Lingkaran radius bahaya steril
        if (showZones && volcano.radiusBahayaKm) {
          const circle = L.circle([volcano.lat, volcano.lng], {
            radius: volcano.radiusBahayaKm * 1000,
            color: color,
            weight: 2.5,
            opacity: 0.9,
            fillColor: color,
            fillOpacity: isAwas ? 0.22 : 0.16,
            dashArray: '5, 8',
            className: `volcano-circle-${volcano.levelClass}`,
          })
          circle.bindPopup(popupContent, { maxWidth: 340, className: 'salingjaga-map-popup' })
          volcanoGroup.addLayer(circle)
        }

        // Zona sektoral bukaan kawah
        if (showZones && volcano.radiusSektoralKm && volcano.radiusSektoralKm > volcano.radiusBahayaKm) {
          const sectorCircle = L.circle([volcano.lat, volcano.lng], {
            radius: volcano.radiusSektoralKm * 1000,
            color: '#f97316',
            weight: 1.5,
            opacity: 0.7,
            fillColor: '#ea580c',
            fillOpacity: 0.08,
            dashArray: '8, 8',
          })
          volcanoGroup.addLayer(sectorCircle)
        }
      })
    }
  }, [
    laporan,
    poskoList,
    zonaRawanList,
    regionFilter,
    filterType,
    showShelters,
    showZones,
    showHazardMap,
    searchQuery,
    setSelectedId,
  ])

  useEffect(() => {
    if (!selectedId || !mapInstanceRef.current) return
    const item =
      laporan.find((l) => l.id === selectedId) ||
      poskoList.find((p) => p.id === selectedId) ||
      ACTIVE_VOLCANOES.find((v) => v.id === selectedId)
    if (item && item.lat && item.lng) {
      mapInstanceRef.current.flyTo([item.lat, item.lng], 13, { duration: 1.2 })
    }
  }, [selectedId, laporan, poskoList])

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation tidak didukung pada browser ini.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([latitude, longitude], 15)
          const myPosMarker = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: '#10b981',
            fillColor: '#34d399',
            fillOpacity: 0.9,
          }).addTo(mapInstanceRef.current)
          myPosMarker.bindPopup('<b>Posisi Anda Saat Ini</b>').openPopup()
        }
      },
      (err) => {
        alert('Tidak dapat mendeteksi lokasi: ' + err.message)
      }
    )
  }

  return (
    <div className="disaster-map-wrapper">
      {/* TOOLBAR MODEL BERSIH & ADAPTIF MOBILE (TIDAK MEMBOROSKAN LAYAR) */}
      <div className="map-toolbar-clean">
        <div className="map-toolbar-top-row">
          <form className="map-search-box-clean" onSubmit={handleSearchSubmit}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Cari lokasi, kota, bencana..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button type="button" className="btn-clear-search" onClick={() => setSearchQuery('')}>
                ×
              </button>
            )}
            <button type="submit" className="btn-search-go" disabled={searchingAddress} title="Cari lokasi di peta">
              {searchingAddress ? '⏳' : 'Cari'}
            </button>
          </form>

          <button className="btn-locate-clean" onClick={handleLocateMe} title="Temukan Posisi Saya Saat Ini">
            <span className="locate-icon">📍</span>
            <span className="locate-text">Posisi Saya</span>
          </button>
        </div>

        {/* BARIS KONTROL SWIPEABLE HORIZONTAL: MODEL PETA & FILTER KATEGORI SATU BARIS */}
        <div className="map-toolbar-scroll-row">
          {/* 3 PILIHAN MODEL PETA: STANDAR, SATELIT, MEDAN */}
          <div className="map-layer-pills-clean" role="group" aria-label="Pilihan Model Peta">
            {Object.values(FREE_MAP_LAYERS).map((layer) => (
              <button
                key={layer.id}
                type="button"
                className={`clean-pill layer-pill ${activeTileLayer === layer.id ? 'active' : ''}`}
                onClick={() => setActiveTileLayer(layer.id)}
                title={`Ganti peta ke model ${layer.label}`}
              >
                <span className="layer-pill-icon">{layer.icon}</span>
                <span>{layer.label}</span>
              </button>
            ))}
          </div>

          <div className="map-filter-pills-clean">
            <button
              className={`clean-pill ${filterType === 'semua' ? 'active' : ''}`}
              onClick={() => { setFilterType('semua'); setShowShelters(true); }}
            >
              Semua
            </button>
            <button
              className={`clean-pill pill-danger ${filterType === 'kritis' ? 'active' : ''}`}
              onClick={() => { setFilterType('kritis'); setShowShelters(false); }}
            >
              Kritis
            </button>
            <button
              className={`clean-pill pill-safe pill-posko ${filterType === 'posko' ? 'active' : ''}`}
              onClick={() => {
                setFilterType('posko')
                setShowShelters(true)
                if (mapInstanceRef.current && poskoList && poskoList.length > 0) {
                  const valid = poskoList.filter((p) => p.lat && p.lng && p.kategori === 'posko')
                  if (valid.length > 0) {
                    const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng]))
                    mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
                  }
                }
              }}
              title="Tampilkan & arahkan peta ke Posko Pengungsian"
            >
              🏕️ Posko ({poskoOnlyCount})
            </button>
            <button
              className={`clean-pill pill-faskes ${filterType === 'faskes' ? 'active' : ''}`}
              onClick={() => {
                setFilterType('faskes')
                setShowShelters(true)
                if (mapInstanceRef.current && poskoList && poskoList.length > 0) {
                  const valid = poskoList.filter((p) => p.lat && p.lng && p.kategori === 'faskes')
                  if (valid.length > 0) {
                    const bounds = L.latLngBounds(valid.map((p) => [p.lat, p.lng]))
                    mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
                  }
                }
              }}
              title="Tampilkan & arahkan peta ke Fasilitas Medis & RS Darurat"
            >
              🏥 Faskes ({faskesOnlyCount})
            </button>
            <button
              type="button"
              className={`clean-pill pill-hazard ${showHazardMap ? 'active' : ''}`}
              onClick={() => setShowHazardMap(!showHazardMap)}
              title="Tampilkan atau sembunyikan Peta Rawan Bencana (Ambang Batas Radius RW 300-500m)"
            >
              🛡️ Rawan RW ({activeZonaRawanCount})
            </button>
            <button
              type="button"
              className={`clean-pill pill-volcano ${filterType === 'gunung' ? 'active' : ''}`}
              onClick={() => {
                setFilterType('gunung')
                setShowShelters(false)
                if (mapInstanceRef.current && ACTIVE_VOLCANOES.length > 0) {
                  const bounds = L.latLngBounds(ACTIVE_VOLCANOES.map((v) => [v.lat, v.lng]))
                  mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 })
                }
              }}
              title="Tampilkan dan arahkan peta ke 6 Gunung Api Aktif se-Indonesia"
            >
              🌋 Gunung Api ({ACTIVE_VOLCANOES.length})
            </button>

            {poskoMembutuhkan.length > 0 && (
              <button
                type="button"
                className={`clean-pill pill-posko-kritis ${!isNeedsDismissed && !isNeedsCollapsed ? 'active' : ''}`}
                onClick={() => {
                  setIsNeedsDismissed(false)
                  setIsNeedsCollapsed(false)
                }}
                title="Tampilkan & buka kembali panel Posko Paling Membutuhkan Logistik"
              >
                📦 Posko Kritis ({poskoMembutuhkan.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {searchNotice && (
        <div className="map-search-notice-banner">
          <span>{searchingAddress ? '🔄' : '📌'}</span>
          <span>{searchNotice}</span>
        </div>
      )}

      {pickingLocation && (
        <div className="picking-banner" role="status" aria-live="polite">
          <div className="picking-info">
            <span className="pulse-dot-ping" />
            <div>
              <div className="picking-mode-title">
                <strong>📍 Mode Tandai Titik Bencana:</strong> Klik langsung lokasi pada peta.
              </div>
              {pickedCoords ? (
                <div className="picked-addr-badge">
                  🎯 Titik Ditandai: <strong>{pickedAddressName || `Koordinat (${pickedCoords.lat}, ${pickedCoords.lng})`}</strong>
                </div>
              ) : (
                <div className="picked-hint-text">
                  👆 Belum ada titik dipilih — silakan klik lokasi manapun pada peta.
                </div>
              )}
            </div>
          </div>
          <div className="picking-actions">
            <button
              type="button"
              className="btn-use-coords"
              disabled={!pickedCoords}
              onClick={() => {
                setShowForm(true)
                setPickingLocation(false)
              }}
              title={pickedCoords ? 'Gunakan koordinat ini dan kembali ke formulir' : 'Klik lokasi pada peta terlebih dahulu'}
            >
              ✅ Gunakan Titik Ini
            </button>
            <button
              type="button"
              className="btn-cancel-pick"
              onClick={() => {
                setPickingLocation(false)
                setShowForm(true)
              }}
              title="Batal menandai dan kembali ke formulir"
            >
              Kembali ke Form
            </button>
          </div>
        </div>
      )}

      <div className="map-bottom-bar-clean">
        <div className="map-legend-clean">
          <span className="leg-item"><span className="leg-dot dot-red" /> Bencana</span>
          <span className="leg-item"><span className="leg-dot dot-green" /> 🏕️ Posko</span>
          <span className="leg-item"><span className="leg-dot dot-blue" /> 🏥 Faskes Medis</span>
          <span className="leg-item"><span className="leg-dot dot-volcano" /> 🌋 Gunung Api</span>
          {showHazardMap && (
            <span className="leg-item leg-hazard-group" title="Zona Rawan Bencana (Ambang Batas Radius RW 300-500m)">
              <span className="leg-hazard-title">🛡️ Rawan RW:</span>
              <span className="hazard-leg-dot dot-awas" title="Awas: ≥10 Laporan Warga / Validasi BPBD">🔴 Awas (≥10)</span>
              <span className="hazard-leg-dot dot-siaga" title="Siaga: 5-9 Laporan Warga">🟠 Siaga (5-9)</span>
              <span className="hazard-leg-dot dot-waspada" title="Waspada: 3-4 Laporan Warga">🟡 Waspada (3-4)</span>
            </span>
          )}
        </div>
      </div>

      <div
        id="disaster-leaflet-map"
        ref={mapContainerRef}
        className={`map-canvas ${pickingLocation ? 'is-picking-location' : ''}`}
      />

      {/* PANEL MINIMALIS DI PETA: POSKO PALING MEMBUTUHKAN LOGISTIK */}
      {poskoMembutuhkan.length > 0 && !isNeedsDismissed && (
        <aside
          className={`map-needs-panel ${isNeedsCollapsed ? 'collapsed' : 'expanded'}`}
          aria-label="Panel posko paling membutuhkan bantuan logistik"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          {isNeedsCollapsed ? (
            <button
              type="button"
              className="map-needs-pill-trigger"
              onClick={(e) => {
                e.stopPropagation()
                setIsNeedsCollapsed(false)
              }}
              title="Buka daftar posko yang butuh logistik mendesak"
            >
              <Package size={15} className="needs-title-icon" />
              <span>Posko Kritis ({poskoMembutuhkan.length})</span>
              <ChevronDown size={14} className="needs-arrow-icon" />
            </button>
          ) : (
            <div className="needs-expanded-wrap">
              <div className="needs-panel-header">
                <div className="needs-panel-title">
                  <Package size={15} className="needs-title-icon" />
                  <span>Posko Paling Membutuhkan</span>
                  <span className="needs-count-pill">{poskoMembutuhkan.length}</span>
                </div>
                <div className="needs-header-actions">
                  <button
                    type="button"
                    className="btn-toggle-needs-panel"
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsNeedsCollapsed(true)
                    }}
                    title="Ciutkan panel"
                    aria-label="Ciutkan panel"
                  >
                    <ChevronUp size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-dismiss-needs-panel"
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsNeedsDismissed(true)
                    }}
                    title="Tutup & sembunyikan agar tidak menutupi peta"
                    aria-label="Tutup panel"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div className="needs-panel-content">
              {poskoMembutuhkan.map((p) => {
                const ratio = p.kapasitas ? Math.round((Number(p.terisi || 0) / Number(p.kapasitas)) * 100) : 0
                const remaining = Math.max(0, Number(p.kapasitas || 0) - Number(p.terisi || 0))
                const isCritical = ratio >= 90
                return (
                  <div key={p.id || p.nama} className="needs-item-row">
                    <div className="needs-row-top">
                      <strong className="needs-item-name">{p.nama}</strong>
                      <span className={`needs-capacity-pill ${isCritical ? 'critical' : 'warning'}`}>
                        {remaining} jiwa tersisa
                      </span>
                    </div>
                    <p className="needs-item-status">
                      <strong>Kebutuhan Terdesak:</strong> {p.kebutuhanTerdesak || p.statusPasokan || 'Makanan bayi, Matras, Air mineral'}
                    </p>
                    <div className="needs-item-actions">
                      <button
                        type="button"
                        className="btn-needs-action-map"
                        onClick={() => handleFocusPosko(p)}
                        title="Arahkan peta ke posko ini"
                      >
                        <Compass size={11} /> Titik Peta
                      </button>
                      <button
                        type="button"
                        className="btn-needs-action-logistics"
                        onClick={() => setActiveTab && setActiveTab('logistics')}
                        title="Buka inventaris logistik di tab Gudang Logistik"
                      >
                        <ArrowRight size={11} /> Pasok Logistik
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </aside>
      )}

      {/* TOMBOL MUNCULKAN KEMBALI PANEL POSKO PALING MEMBUTUHKAN SAAT SUDAH DITUTUP */}
      {poskoMembutuhkan.length > 0 && isNeedsDismissed && (
        <aside
          className="map-needs-panel collapsed dismissed-reopen"
          aria-label="Tombol buka kembali panel posko paling membutuhkan"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="map-needs-pill-trigger map-reopen-pill"
            onClick={(e) => {
              e.stopPropagation()
              setIsNeedsDismissed(false)
              setIsNeedsCollapsed(false)
            }}
            title="Klik untuk memunculkan kembali panel Posko Paling Membutuhkan"
          >
            <Package size={15} className="needs-title-icon text-amber" />
            <span>Posko Kritis ({poskoMembutuhkan.length})</span>
            <span className="reopen-badge">Buka</span>
          </button>
        </aside>
      )}
    </div>
  )
}
