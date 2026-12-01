import { API_BASE } from '../config/api'

const DIRECT_GEMINI_MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.8-flash', 'gemini-3.7-flash']

/**
 * Panggil Google Gemini Multimodal Vision API langsung dari browser
 * Digunakan sebagai failover tangguh saat backend offline atau tidak terjangkau.
 */
async function callDirectGeminiVision(base64DataUrl, options = {}) {
  const geminiKey = import.meta.env.VITE_GEMINI_API_KEY
  if (!geminiKey || !geminiKey.trim()) {
    return null
  }

  // Ekstrak base64 murni dan mimeType
  let mimeType = options.mimeType || 'image/jpeg'
  let rawBase64 = base64DataUrl
  if (base64DataUrl.startsWith('data:')) {
    const parts = base64DataUrl.split(',')
    const mimeMatch = parts[0].match(/:(.*?);/)
    if (mimeMatch && mimeMatch[1]) {
      mimeType = mimeMatch[1]
    }
    rawBase64 = parts[1] || ''
  }

  if (!rawBase64) return null

  const promptText = `Kamu adalah AI Pakar Forensik Citra Bencana BNPB (Badan Nasional Penanggulangan Bencana) & SalingJaga Tactical Vision Specialist.
Tugas utamamu adalah menganalisis citra/foto laporan darurat dari warga di Indonesia secara objektif, ketat, berbasis bukti fisik forensik, dan bebas dari halusinasi.

============================================================
INFORMASI LAPANGAN:
============================================================
Konteks Lokasi: ${options.location || '(tidak disertakan)'}
Petunjuk Laporan Awal: ${options.disasterHint || '(tidak disertakan)'}

============================================================
TAHAP 1: UJI FORENSIK INTEGRITAS CITRA (ANTI-SPOOFING & ANTI-HOAX):
============================================================
Periksa apakah gambar termasuk KATEGORI ANOMALI / BUKAN BENCANA:
1. LOGO APLIKASI / GRAFIS 2D / KARTUN: Set isAuthentic: false, authenticityStatus: "IRRELEVANT_NOT_DISASTER", fraudFlags: ["software_logo_or_graphic"], disasterType: "lainnya", rejectionReason: "Terdeteksi logo software/ikon aplikasi komputer, bukan foto fisik bencana alam."
2. RECAPTURE SCREEN (Foto Layar HP/Monitor): Set isAuthentic: false, authenticityStatus: "RECAPTURE_SCREEN", fraudFlags: ["screen_moire_pattern"], disasterType: "lainnya", rejectionReason: "Terdeteksi foto dari layar HP/monitor. Harap potret kejadian fisik langsung di lokasi."
3. BUKAN BENCANA (Swafoto/Makanan/Ruangan/Spam): Set isAuthentic: false, authenticityStatus: "IRRELEVANT_NOT_DISASTER", fraudFlags: ["out_of_domain_content"], disasterType: "lainnya", rejectionReason: "Citra tidak memuat indikasi bencana alam (terdeteksi objek sehari-hari/swafoto)."
4. DEEPFAKE / AI GENERATED: Set isAuthentic: false, authenticityStatus: "AI_GENERATED_OR_FAKE", fraudFlags: ["ai_synthetic_texture"], disasterType: "lainnya", rejectionReason: "Terindikasi citra sintetis buatan AI."
5. GELAP GULITA / BURAM PARAH: Set isAuthentic: false, authenticityStatus: "UNREADABLE_OR_BLURRED", fraudFlags: ["pitch_black_or_severe_blur"], disasterType: "lainnya", rejectionReason: "Foto terlalu gelap atau buram parah."

============================================================
TAHAP 2: JIKA FOTO BENCANA ALAM NYATA DI LAPANGAN:
============================================================
- "isAuthentic": true
- "authenticityStatus": "VALID_FIELD_PHOTO"
- "fraudFlags": []
- "rejectionReason": null
- "disasterType": "banjir" | "gempa" | "longsor" | "kebakaran" | "angin" | "erupsi" | "lainnya"
- "severity": 1 (Ringan) | 2 (Sedang) | 3 (Kritis)

============================================================
FORMAT OUTPUT:
============================================================
Kembalikan respons HANYA berupa objek JSON murni tanpa markdown \`\`\`json:
{
  "isAuthentic": true,
  "authenticityStatus": "VALID_FIELD_PHOTO",
  "fraudFlags": [],
  "rejectionReason": null,
  "disasterType": "banjir",
  "disasterName": "Banjir & Genangan Air",
  "confidence": 92,
  "severity": 2,
  "severityTitle": "Pinggang (50-100 cm)",
  "tags": ["arus_deras"],
  "visualIndicators": ["genangan air merendam jalan pemukiman"],
  "emergencyRecommendation": "Jauhi tiang listrik dan segera amankan dokumen ke tempat tinggi.",
  "summary": "Genangan air setinggi pinggang di kawasan permukiman."
}`

  for (const model of DIRECT_GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey.trim()}`
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 20000)

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { text: promptText },
                {
                  inlineData: {
                    mimeType,
                    data: rawBase64,
                  },
                },
              ],
            },
          ],
        }),
      })

      clearTimeout(timeoutId)

      if (response.ok) {
        const data = await response.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) {
          const cleanedText = text.replace(/```json\n?|```/gi, '').trim()
          const parsed = JSON.parse(cleanedText)
          if (parsed && typeof parsed.isAuthentic === 'boolean') {
            const isAuth = parsed.isAuthentic !== false
            return {
              ...parsed,
              isAuthentic: isAuth,
              authenticityStatus: parsed.authenticityStatus || (isAuth ? 'VALID_FIELD_PHOTO' : 'IRRELEVANT_NOT_DISASTER'),
              fraudFlags: Array.isArray(parsed.fraudFlags) ? parsed.fraudFlags : [],
              rejectionReason: parsed.rejectionReason || null,
              source: `Google Gemini Direct Vision (${model})`,
              isOfflineFallback: false,
            }
          }
        }
      }
    } catch (err) {
      console.warn(`[AI Vision Direct] Model ${model} failed:`, err.message)
    }
  }

  return null
}

/**
 * Client-side Disaster AI Vision Analyzer
 * Mengirimkan citra foto ke endpoint AI Vision (Google Gemini Multimodal)
 * dengan perlindungan fallback otomatis jika offline/koneksi terputus.
 * 
 * @param {string|File|Blob} imageSource - Base64 Data URL atau File gambar
 * @param {Object} options - { mimeType, disasterHint, location }
 * @returns {Promise<Object>} Hasil deteksi AI lengkap
 */
export async function analyzeDisasterImage(imageSource, options = {}) {
  let base64DataUrl = ''

  if (typeof imageSource === 'string') {
    base64DataUrl = imageSource
  } else if (imageSource instanceof Blob || imageSource instanceof File) {
    base64DataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = (err) => reject(err)
      reader.readAsDataURL(imageSource)
    })
  }

  if (!base64DataUrl) {
    throw new Error('Citra foto kosong atau tidak valid.')
  }

  // 1. Coba panggil server backend API_BASE/ai/vision-detect jika server online
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 20000)

    const res = await fetch(`${API_BASE}/ai/vision-detect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        image: base64DataUrl,
        mimeType: options.mimeType || 'image/jpeg',
        disasterHint: options.disasterHint || '',
        location: options.location || '',
      }),
    })

    clearTimeout(timeoutId)

    if (res.ok) {
      const json = await res.json()
      if (json && json.detection && !json.detection.fraudFlags?.includes('offline_ai_unavailable')) {
        const isAuth = json.detection.isAuthentic !== false
        return {
          ...json.detection,
          isAuthentic: isAuth,
          authenticityStatus: json.detection.authenticityStatus || (isAuth ? 'VALID_FIELD_PHOTO' : 'IRRELEVANT_NOT_DISASTER'),
          fraudFlags: Array.isArray(json.detection.fraudFlags) ? json.detection.fraudFlags : [],
          rejectionReason: json.detection.rejectionReason || null,
          source: json.source || 'AI Multimodal Vision',
          isOfflineFallback: Boolean(json.isOfflineFallback),
        }
      }
    }
  } catch (err) {
    console.warn('[AI Vision Client] Backend detection unavailable, trying direct client Gemini Vision...', err.message)
  }

  // 2. Direct Client-Side Gemini Multimodal Vision (Bila backend belum dijalankan/cPanel, namun browser punya koneksi internet)
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    try {
      const directResult = await callDirectGeminiVision(base64DataUrl, options)
      if (directResult) {
        return directResult
      }
    } catch (directErr) {
      console.warn('[AI Vision Client] Direct Gemini Vision failed:', directErr.message)
    }
  }

  // 3. Client-Side Resilient Fallback (Bila jaringan seluler/internet mati total di lokasi bencana)
  return getLocalHeuristicVisionDetection(options.disasterHint || '')
}

/**
 * Deteksi cadangan deterministik client-side jika jaringan seluler mati total.
 * Sistem keselamatan SalingJaga mengizinkan pelaporan darurat offline dengan verifikasi manual oleh petugas.
 */
function getLocalHeuristicVisionDetection(hint = '') {
  return {
    isAuthentic: true,
    authenticityStatus: 'OFFLINE_MANUAL_VERIFY',
    fraudFlags: [],
    rejectionReason: null,
    disasterType: hint || 'bencana',
    disasterName: 'Verifikasi Manual Lapangan',
    confidence: 80,
    severity: 2,
    severityTitle: 'Verifikasi Manual Lapangan',
    tags: ['mode_darurat_lapangan'],
    visualIndicators: [
      'Foto disimpan & terlampir dengan aman.',
      'Verifikasi dialihkan ke petugas Posko Pusdalops BPBD.',
    ],
    emergencyRecommendation: 'Laporan dan foto diteruskan ke petugas posko untuk ditindaklanjuti.',
    summary: 'Mode Darurat: Foto diterima dan dialihkan untuk verifikasi manual oleh petugas BPBD.',
    source: 'SalingJaga Edge Device (Verifikasi Lapangan)',
    isOfflineFallback: true,
  }
}
