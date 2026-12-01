/**
 * hazardClustering.js
 * 
 * Sistem Ambang Batas (Threshold) & Klastering Geospasial Zona Rawan Bencana
 * Berbasis Laporan Warga (Crowdsourced Micro-Hazard Clustering)
 * 
 * ATURAN AMBANG BATAS DALAM RADIUS TINGKAT LINGKUNGAN (300 - 500 meter / setingkat RW):
 * - 🟡 Rawan Rendah / Waspada : 3 – 4 Laporan Unik (atau skor bobot >= 2.5)
 * - 🟠 Rawan Sedang / Siaga   : 5 – 9 Laporan Unik (atau skor bobot >= 5.0)
 * - 🔴 Rawan Tinggi / Awas    : >= 10 Laporan Unik (atau skor bobot >= 9.0 / validasi resmi BPBD)
 * 
 * BOBOT VERIFIKASI PER LAPORAN:
 * - Laporan baru / belum diverifikasi   : 0.3
 * - Laporan lolos deteksi AI Vision     : 0.7
 * - Laporan didukung >= 3 saksi warga   : 1.0
 * - Laporan tervalidasi resmi BPBD/Tim  : 3.0
 */

export const HAZARD_THRESHOLDS = {
  RADIUS_MIN_METERS: 300,
  RADIUS_MAX_METERS: 500,
  RADIUS_DEFAULT_METERS: 450, // Radius acuan standar setingkat RW
  
  WASPADA_MIN_REPORTS: 3,
  WASPADA_MAX_REPORTS: 4,
  
  SIAGA_MIN_REPORTS: 5,
  SIAGA_MAX_REPORTS: 9,
  
  AWAS_MIN_REPORTS: 10,
}

export const HAZARD_LEVEL_META = {
  awas: {
    key: 'awas',
    level: 3,
    label: 'Awas (Rawan Tinggi)',
    singkat: 'Rawan Tinggi',
    badgeClass: 'hazard-badge-awas',
    color: '#ef4444',
    fillColor: '#ef4444',
    borderColor: '#dc2626',
    icon: '🔴',
    deskripsiStatus: 'Zona Merah Rawan Bencana Mikro (Frekuensi laporan tinggi / validasi resmi BPBD)',
  },
  siaga: {
    key: 'siaga',
    level: 2,
    label: 'Siaga (Rawan Sedang)',
    singkat: 'Rawan Sedang',
    badgeClass: 'hazard-badge-siaga',
    color: '#f97316',
    fillColor: '#f97316',
    borderColor: '#ea580c',
    icon: '🟠',
    deskripsiStatus: 'Area Langganan Bencana Mikro (5-9 Laporan warga terverifikasi berulang)',
  },
  waspada: {
    key: 'waspada',
    level: 1,
    label: 'Waspada (Rawan Rendah)',
    singkat: 'Rawan Rendah',
    badgeClass: 'hazard-badge-waspada',
    color: '#eab308',
    fillColor: '#eab308',
    borderColor: '#ca8a04',
    icon: '🟡',
    deskripsiStatus: 'Potensi Titik Rawan Baru (3-4 Laporan warga terkonfirmasi saksi)',
  },
}

/**
 * Menghitung jarak antara 2 koordinat (Haversine Formula) dalam satuan meter
 */
export function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  if (lat1 === undefined || lon1 === undefined || lat2 === undefined || lon2 === undefined) return 0
  const R = 6371000 // Radius bumi dalam meter
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Menghitung bobot skor verifikasi satu laporan warga
 */
export function hitungBobotLaporan(laporan) {
  if (!laporan) return 0.3

  // Jika divalidasi resmi oleh BPBD atau status tervalidasi resmi
  if (
    (laporan.statusVerifikasi && /resmi|bpbd|terverifikasi resmi/i.test(laporan.statusVerifikasi)) ||
    laporan.diverifikasiOleh
  ) {
    return 3.0
  }

  // Jika didukung minimal 3 saksi konfirmasi warga sekitar (Witness Voting)
  const saksiCount =
    (Array.isArray(laporan.saksiList) ? laporan.saksiList.length : 0) ||
    laporan.konfirmasiWarga ||
    (laporan.voteYa && laporan.voteYa.length) ||
    0
  if (saksiCount >= 3) {
    return 1.0
  }

  // Jika ada foto bukti yang dianalisis oleh AI
  if (laporan.foto && laporan.analisisAI && (laporan.analisisAI.skor || 0) >= 60) {
    return 0.7
  }

  return 0.3
}

/**
 * Menentukan tingkat kerawanan berdasarkan jumlah laporan dan total skor validasi
 */
export function tentukanTingkatKerawanan(jumlahLaporan, skorValidasi, isBpbdVerified = false) {
  if (isBpbdVerified || jumlahLaporan >= HAZARD_THRESHOLDS.AWAS_MIN_REPORTS || skorValidasi >= 9.0) {
    return 'awas'
  }
  if (jumlahLaporan >= HAZARD_THRESHOLDS.SIAGA_MIN_REPORTS || skorValidasi >= 5.0) {
    return 'siaga'
  }
  if (jumlahLaporan >= HAZARD_THRESHOLDS.WASPADA_MIN_REPORTS || skorValidasi >= 2.5) {
    return 'waspada'
  }
  return null // Belum memenuhi ambang batas minimum untuk disebut zona rawan
}

/**
 * Mengelompokkan laporan warga secara spasial (radius 300 - 500m)
 * Menghasilkan klaster zona rawan dinamis
 */
export function klasterLaporanZonaRawan(daftarLaporan = [], maxDistanceMeters = 450) {
  const validReports = (daftarLaporan || []).filter((l) => l && l.lat && l.lng)
  if (validReports.length === 0) return []

  const visited = new Set()
  const clusters = []

  validReports.forEach((seedReport, index) => {
    if (visited.has(seedReport.id || index)) return

    const currentCluster = [seedReport]
    visited.add(seedReport.id || index)

    validReports.forEach((otherReport, otherIndex) => {
      const otherKey = otherReport.id || otherIndex
      if (visited.has(otherKey)) return

      const dist = haversineDistanceMeters(
        seedReport.lat,
        seedReport.lng,
        otherReport.lat,
        otherReport.lng
      )

      if (dist <= maxDistanceMeters) {
        currentCluster.push(otherReport)
        visited.add(otherKey)
      }
    })

    const jumlahLaporan = currentCluster.length
    const totalBobot = currentCluster.reduce((sum, rep) => sum + hitungBobotLaporan(rep), 0)
    const isBpbdVerified = currentCluster.some(
      (rep) => rep.statusVerifikasi && /resmi|bpbd/i.test(rep.statusVerifikasi)
    )

    const tingkat = tentukanTingkatKerawanan(jumlahLaporan, totalBobot, isBpbdVerified)

    // Hanya yang memenuhi threshold minimal 3 laporan / bobot >= 2.5 yang dijadikan Zona Rawan
    if (tingkat) {
      // Hitung koordinat pusat massa (centroid)
      const avgLat = currentCluster.reduce((sum, r) => sum + r.lat, 0) / jumlahLaporan
      const avgLng = currentCluster.reduce((sum, r) => sum + r.lng, 0) / jumlahLaporan

      // Ekstrak nama lokasi dominan
      const primaryReport = currentCluster[0]
      const jenisDominan = primaryReport.jenis || 'Bencana'
      const lokasiNama = primaryReport.lokasi || 'Kawasan Warga'

      clusters.push({
        id: `ZRB-DYN-${clusters.length + 1}`,
        nama: `Zona Rawan ${jenisDominan} (${lokasiNama.split(',')[0]})`,
        wilayah: primaryReport.wilayah || 'Wilayah Terkait',
        jenis: jenisDominan,
        tingkat,
        lat: Number(avgLat.toFixed(5)),
        lng: Number(avgLng.toFixed(5)),
        radius: maxDistanceMeters,
        jumlahLaporan,
        skorValidasi: Number(totalBobot.toFixed(1)),
        statusVerifikasi: isBpbdVerified
          ? 'Tervalidasi Resmi BPBD'
          : `${jumlahLaporan} Laporan Warga Terkonfirmasi`,
        deskripsi: `Klaster deteksi otomatis dari ${jumlahLaporan} laporan warga dalam radius ${maxDistanceMeters}m (lingkup RW).`,
        laporanIds: currentCluster.map((r) => r.id),
        isDynamic: true,
      })
    }
  })

  return clusters
}

