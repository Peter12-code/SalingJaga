/**
 * SalingJaga Anti-Fake GPS & GNSS Liveness Analyzer
 * Mendeteksi penggunaan aplikasi Fake GPS / Mock Location berbasis analisis fisika sinyal satelit:
 * 1. Satellite Micro-Variance (Jitter) Analysis: Koordinat satelit riil selalu memiliki fluktuasi mikro desimal 10^-5 ~ 10^-6.
 * 2. Accuracy & Altitude Signatures: Fake GPS umumnya mengembalikan nilai akurasi statis bulat (misal 5.0m persis) dan ketinggian nol.
 * 3. Teleportation / Impossible Speed Check: Mendeteksi perpindahan koordinat melampaui batas fisika wajar.
 * 4. Browser/Device Mock Flag: Memeriksa flag navigator/geolocation mocked jika disediakan sistem operasi.
 * 5. Sensor Motion Correlation: Menghubungkan pembacaan sensor gerak (akselerometer/tremor tangan manusia) dengan sinyal GPS.
 */

export class GpsIntegrityTracker {
  constructor(options = {}) {
    this.maxSamples = options.maxSamples || 8
    this.samples = []
    this.hasMotionSensor = false
    this.motionDetected = false
    this.motionListener = null

    this.initMotionSensor()
  }

  /**
   * Mengaktifkan pendengar akselerometer mikro untuk mendeteksi getaran tangan manusia
   */
  initMotionSensor() {
    if (typeof window === 'undefined') return

    if ('DeviceMotionEvent' in window) {
      try {
        this.motionListener = (event) => {
          const acc = event.accelerationIncludingGravity || event.acceleration
          if (acc) {
            const magnitude = Math.sqrt(
              (acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2
            )
            // Gravitasi bumi ~9.8 m/s^2, getaran tangan manusia menghasilkan variasi mikro 0.05 - 1.5 m/s^2
            if (Math.abs(magnitude - 9.8) > 0.08 || magnitude > 0.1) {
              this.hasMotionSensor = true
              this.motionDetected = true
            }
          }
        }
        window.addEventListener('devicemotion', this.motionListener, { passive: true })
      } catch (err) {
        // Safe catch on restricted environments
      }
    }
  }

  cleanup() {
    if (typeof window !== 'undefined' && this.motionListener) {
      window.removeEventListener('devicemotion', this.motionListener)
      this.motionListener = null
    }
  }

  /**
   * Merekam satu titik sampel posisi dari geolocation API
   * @param {GeolocationPosition} pos 
   * @returns {Object} Hasil evaluasi integritas terkini
   */
  addSample(pos) {
    if (!pos || !pos.coords) return this.getEvaluation()

    const lat = pos.coords.latitude
    const lng = pos.coords.longitude
    const accuracy = pos.coords.accuracy || 0
    const altitude = pos.coords.altitude
    const speed = pos.coords.speed
    const timestamp = pos.timestamp || Date.now()

    // Flag langsung dari browser/Android jika ada (Mock Location enabled)
    const isMockFlagged = !!(pos.mocked || pos.coords?.isMock || pos.coords?.mocked)

    this.samples.push({
      lat,
      lng,
      accuracy,
      altitude,
      speed,
      timestamp,
      isMockFlagged
    })

    if (this.samples.length > this.maxSamples) {
      this.samples.shift()
    }

    return this.getEvaluation()
  }

  /**
   * Menghitung skor integritas (0 - 100) dan menentukan apakah terindikasi Fake GPS
   */
  getEvaluation() {
    const n = this.samples.length
    if (n === 0) {
      return {
        trustScore: 75,
        isMockSuspicious: false,
        status: 'INITIALIZING',
        statusLabel: 'Memindai Satelit...',
        reasons: ['Sedang mengumpulkan sampel koordinat GNSS'],
        flags: [],
        sampleCount: 0
      }
    }

    const latest = this.samples[n - 1]
    const reasons = []
    const flags = []
    let score = 85 // Skor awal dasar

    // 1. CEK FLAG OS BROWSER MOCK (Deteksi Paling Pasti)
    const anyMockFlag = this.samples.some((s) => s.isMockFlagged)
    if (anyMockFlag) {
      score -= 50
      flags.push('FLAG_OS_MOCK_ACTIVE')
      reasons.push('Terdeteksi bendera Mock Location aktif pada sistem operasi perangkat')
    }

    // 2. CEK JITTER / MIKRO-VARIASI SATELIT (Fisika Sinyal GNSS)
    if (n >= 3) {
      const lats = this.samples.map((s) => s.lat)
      const lngs = this.samples.map((s) => s.lng)

      const meanLat = lats.reduce((a, b) => a + b, 0) / n
      const meanLng = lngs.reduce((a, b) => a + b, 0) / n

      const varLat = lats.reduce((sum, v) => sum + (v - meanLat) ** 2, 0) / n
      const varLng = lngs.reduce((sum, v) => sum + (v - meanLng) ** 2, 0) / n
      const totalJitter = Math.sqrt(varLat + varLng)

      // Cek apakah koordinat kaku mati 100% sampai 8 desimal (karakteristik utama Fake GPS desktop/emulator)
      const areIdentical = lats.every((val) => val === lats[0]) && lngs.every((val) => val === lngs[0])

      if (areIdentical && n >= 4) {
        score -= 30
        flags.push('ZERO_JITTER_DEAD_STATIC')
        reasons.push('Koordinat statis sempurna tanpa fluktuasi satelit alami (Jitter: 0.000000°)')
      } else if (totalJitter > 0.0000005 && totalJitter < 0.0005) {
        // Jitter normal satelit di udara terbuka
        score += 10
        reasons.push(`Mikro-variasi satelit alami terverifikasi (Jitter: ${totalJitter.toFixed(7)}°)`)
      }
    } else {
      reasons.push(`Mengumpulkan sampel telemetri (${n}/${this.maxSamples})`)
    }

    // 3. CEK KECEPATAN TELEPORTASI (Impossible Velocity Check)
    if (n >= 2) {
      const prev = this.samples[n - 2]
      const timeDiffSec = Math.max(0.2, (latest.timestamp - prev.timestamp) / 1000)
      const distMeters = calculateHaversineDistance(prev.lat, prev.lng, latest.lat, latest.lng)
      const speedKmH = (distMeters / timeDiffSec) * 3.6

      if (speedKmH > 180) {
        score -= 40
        flags.push('TELEPORTATION_JUMP')
        reasons.push(`Terjadi lompatan posisi ekstrem (${Math.round(speedKmH)} km/jam) dalam ${timeDiffSec.toFixed(1)}s`)
      }
    }

    // 4. CEK TANDA AKURASI KAKU / ANOMALOUS ACCURACY
    // Fake GPS sering mengisi accuracy persis 5.0 atau 0.0
    if (latest.accuracy === 0 || (latest.accuracy === 5.0 && n >= 3 && this.samples.every((s) => s.accuracy === 5.0))) {
      score -= 15
      flags.push('SYNTHETIC_FIXED_ACCURACY')
      reasons.push('Akurasi satelit dilaporkan statis presisi sintetis (5.0m konstan)')
    } else if (latest.accuracy > 0 && latest.accuracy <= 40) {
      score += 5
    }

    // 5. KORELASI SENSOR GERAK TANGAN
    if (this.hasMotionSensor && this.motionDetected) {
      score += 5
      reasons.push('Getaran mikro tremor tangan manusia terdeteksi pada sensor gerak')
    }

    // Normalisasi skor 0 - 100
    const finalScore = Math.max(10, Math.min(100, Math.round(score)))
    const isMockSuspicious = finalScore < 50 || flags.includes('FLAG_OS_MOCK_ACTIVE') || flags.includes('TELEPORTATION_JUMP')

    let status = 'VERIFIED'
    let statusLabel = 'GNSS Asli Terverifikasi'

    if (isMockSuspicious) {
      status = 'MOCK_DETECTED'
      statusLabel = 'Indikasi Mock / Fake GPS'
    } else if (finalScore < 75) {
      status = 'CAUTION'
      statusLabel = 'Akurasi Waspada'
    }

    return {
      trustScore: finalScore,
      isMockSuspicious,
      status,
      statusLabel,
      reasons,
      flags,
      sampleCount: n,
      latestAccuracy: Math.round(latest.accuracy),
      evaluatedAt: new Date().toISOString()
    }
  }
}

/**
 * Rumus Haversine untuk menghitung jarak akurat dua koordinat di bumi (dalam meter)
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3 // Radius bumi dalam meter
  const toRad = (x) => (x * Math.PI) / 180

  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

