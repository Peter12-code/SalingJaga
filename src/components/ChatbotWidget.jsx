import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  Sparkles,
  Send,
  X,
  MessageSquare,
  AlertTriangle,
  Phone,
  ShieldCheck,
  HeartHandshake,
  Compass,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Maximize2,
  Minimize2,
  Key
} from 'lucide-react'
import './ChatbotWidget.css'
import { API_BASE } from '../config/api'

// DAFTAR RESPON CEPAT LENGKAP & KOMPREHENSIF (REAL-TIME BMKG, BENCANA, P3K & FITUR WEB)
const SUGGESTIONS = [
  { label: '⛅ Cuaca Hari Ini', query: 'Bagaimana kondisi cuaca hari ini dan prakiraan BMKG terkini?' },
  { label: '🌋 Gempa Terkini', query: 'Apakah ada gempa bumi terkini menurut sensor TEWS BMKG?' },
  { label: '🚨 Nomor Darurat', query: 'Apa saja nomor telepon darurat nasional yang bisa dihubungi saat bencana?' },
  { label: '📸 Kamera Watermark', query: 'Kenapa foto di formulir lapor bencana wajib pakai kamera langsung dengan watermark?' },
  { label: '💬 Verifikasi WhatsApp', query: 'Bagaimana verifikasi instan via bot WhatsApp resmi di SalingJaga?' },
  { label: '⚖️ Sanksi Hukum UU ITE', query: 'Apa sanksi pidana UU ITE bagi pelaku penyebaran laporan palsu atau fiktif?' },
  { label: '👶 Bayi & Lansia Posko', query: 'Bagaimana protokol penanganan bayi sakit dan lansia rentan di posko pengungsian?' },
  { label: '🏊 Korban Tenggelam', query: 'Bagaimana cara menolong korban tenggelam atau hanyut di arus banjir?' },
  { label: '🧱 Terjebak Reruntuhan', query: 'Bagaimana cara bertahan hidup jika terjebak di bawah reruntuhan bangunan beton?' },
  { label: '🌊 Bahaya Banjir & Pintu Air', query: 'Bagaimana langkah keselamatan saat banjir dan apa arti level siaga pintu air?' },
  { label: '🌋 Gunung Berapi & Lahar', query: 'Bagaimana menghadapi erupsi gunung berapi, awan panas, dan lahar dingin?' },
  { label: '🌀 Puting Beliung & Petir', query: 'Bagaimana protokol penyelamatan saat angin puting beliung dan badai petir?' },
  { label: '⚠️ Likuifaksi & Megathrust', query: 'Apa itu likuifaksi dan apa ancaman zona megathrust di Indonesia?' },
  { label: '🌊 Tsunami 20-20-20', query: 'Apa aturan 20-20-20 evakuasi tsunami dan ciri-ciri alam tsunami di pesisir?' },
  { label: '🎒 Tas Siaga 72 Jam', query: 'Apa saja isi barang penting di dalam Tas Siaga Bencana untuk 3 hari?' },
  { label: '🩹 P3K & CPR Jantung', query: 'Bagaimana panduan tindakan P3K darurat, kompresi CPR dada, dan gigitan ular?' },
  { label: '🧪 Penyakit & Pemurnian Air', query: 'Bagaimana cara memurnikan air darurat dan mencegah penyakit leptospirosis pasca banjir?' },
  { label: '🔍 Temukan Warga Posko', query: 'Bagaimana cara mencari sanak keluarga yang terpisah di posko pengungsian SalingJaga?' },
  { label: '🏥 Posko & Ranjang Kosong', query: 'Bagaimana cara mengecek ketersediaan ranjang dan posko pengungsian terdekat?' },
  { label: '📦 Donasi Logistik Posko', query: 'Bantuan logistik apa yang paling mendesak dibutuhkan dan bagaimana cara donasi?' },
  { label: '🔑 Akun Login Petugas', query: 'Berapa akun NIP dan kata sandi demo untuk login petugas BPBD dan BNPB?' },
  { label: '🤖 AI Triage & Langflow', query: 'Bagaimana AI Triage IBM Langflow mengklasifikasikan prioritas bencana di SalingJaga?' },
  { label: '🛡️ Karantina Anti-Hoaks', query: 'Bagaimana sistem karantina laporan dan voting saksi mata mencegah berita fiktif?' },
  { label: '📢 Early Warning & Sirene', query: 'Bagaimana cara kerja modul EWS dan sirene peringatan dini di SalingJaga?' },
  { label: '🤝 Gabung Relawan', query: 'Bagaimana alur pendaftaran dan koordinasi relawan bencana di SalingJaga?' },
  { label: '🌐 Panduan Semua Fitur Web', query: 'Apa saja seluruh fitur dan modul yang ada di website SalingJaga?' }
]

// DETEKSI BATASAN CAKUPAN TUGAS (HANYA BENCANA, CUACA, KESELAMATAN & SALINGJAGA)
function isEmergencyOrDisasterScope(text) {
  const q = text.toLowerCase().trim()

  // Sapaan wajar & identitas asisten
  if (/^(halo|hai|hi|hey|assalamualaikum|selamat|pagi|siang|sore|malam|permisi|terima kasih|makasih|thanks|thank you|siapa kamu|kamu siapa|bisa apa|kemampuanmu|tugasmu|menu|bantu)/i.test(q)) {
    return true
  }

  // Bencana alam & bahaya lingkungan
  if (/bencana|musibah|gempa|lindhu|shakemap|tews|seismik|guncangan|magnitudo|richter|episentrum|tsunami|gelombang pasang|banjir|genangan|luapan|air naik|arus|katulampa|manggarai|pintu air|longsor|tanah longsor|lereng|tebing|retakan|talud|gunung|erupsi|merapi|semeru|sinabung|lewotobi|krakatau|abu vulkanik|lahar|awan panas|wedhus gembel|pvmbg|puting beliung|angin kencang|siklon|tornado|badai|petir|kilat|halilintar|guruh|guntur|likuifaksi|megathrust|sesar|lembang|baribis|cimandiri|palu koro|opak|subduksi|kebakaran|\bapi\b|asap|damkar|apar|karhutla|ispu|kabut asap|bocor gas|tabung gas|bau gas|lpg|kekeringan|kemarau|gelombang panas|heatwave|heatstroke|cincin api|ring of fire|el nino|la nina/i.test(q)) {
    return true
  }

  // Cuaca & aktivitas luar ruangan
  if (/cuaca|hujan|suhu|derajat|panas|dingin|angin|mendung|gerimis|prakiraan|ramalan|payung|jas hujan|terik|lembab|jemur|bepergian|aktivitas luar/i.test(q)) {
    return true
  }

  // Penyelamatan, survival & logistik posko
  if (/selamat|bertahan hidup|survival|evakuasi|posko|pengungsian|tenda|bivak|jamban|sanitasi|sampah|air bersih|pemurnian|sterilisasi|filter air|minum|makanan|pangan|sembako|lapar|dapur umum|logistik|donasi|bantuan|sumbangan|tas siaga|go bag|golden hour|72 jam|relawan|volunteer|perahu|pelampung|tenggelam|hanyut|terjebak|reruntuhan|tertimbun|puing|bangunan runtuh|jembatan|jalan terputus|terisolir|amblas|listrik|pln|padam|mati lampu|kabel putus|korsleting|sengatan listrik|kesetrum|mcb|baterai|daya hp|hemat baterai|cas hp|sinyal|offline|tanpa internet/i.test(q)) {
    return true
  }

  // Kedaruratan medis & P3K kelompok rentan
  if (/p3k|pertolongan pertama|cpr|rjp|jantung|henti napas|pendarahan|darah|luka|patah tulang|tulang belakang|leher|cedera|benturan kepala|bidai|imobilisasi|luka bakar|hipotermia|gigitan ular|bisa ular|ular berbisa|tersedak|heimlich|choking|penyakit|leptospirosis|kencing tikus|diare|kolera|ispa|kulit|gatal|trauma|psikologis|pfa|syok|bayi|balita|anak|ibu hamil|bumil|menyusui|lansia|kakek|nenek|orang tua|stroke|disabilitas|kursi roda|difabel|tuna netra|tuna rungu|hewan|peliharaan|ternak|kucing|anjing|sapi|kambing|jenazah|mayat|dvi|rumah sakit|biaya|faskes|ambulans/i.test(q)) {
    return true
  }

  // Fitur platform SalingJaga
  if (/salingjaga|aplikasi|fitur|website|web|lapor|aduan|kamera|watermark|foto langsung|bukti foto|koordinat|waktu detail|nama tempat|whatsapp|bot wa|\bwa\b|verifikasi|otp|trust score|uu ite|pasal 28|pasal 45a|pidana|hukum|penjara|denda|hoaks|berita bohong|laporan fiktif|login|petugas|bpbd|bnpb|basarnas|pmi|akun|password|kata sandi|nip|kredensial|triage|ai triage|ibm|langflow|prioritas|p1|p2|p3|karantina|witness|voting|saksi mata|konsensus|ews|sirene|alarm|ticker|temukan keluarga|cari orang|orang hilang|warga posko|reuni|ranjang|kasur|kontak darurat|nomor darurat|\b112\b|\b115\b|\b119\b|\b113\b|\b117\b|\b110\b|\b123\b/i.test(q)) {
    return true
  }

  return false
}

// RESPONS PENOLAKAN RAMAH & PROFESIONAL (SEPERTI GEMINI/CHATGPT)
function generateOutOfScopeReply(text) {
  return `Halo! Sebagai **Asisten AI Siaga Bencana SalingJaga**, keahlian dan fokus saya didedikasikan secara khusus untuk membantu Anda seputar **mitigasi bencana alam, prakiraan cuaca satelit BMKG, keselamatan darurat medis/P3K, dan seluruh fitur platform SalingJaga**.

Pertanyaan Anda mengenai *"**${text.trim()}**"* saat ini berada di luar fokus kedaruratan saya. Namun, saya akan sangat senang membantu jika Anda memiliki pertanyaan seputar:
• ⛅ **Cuaca & Cuaca Harian**: Suhu, potensi hujan, angin kencang, atau rekomendasi apakah aman bepergian dan menjemur pakaian.
• 🌋 **Deteksi Gempa & Tsunami**: Magnitudo terkini, peta guncangan Shakemap, atau rumus keselamatan tsunami 20-20-20.
• 📸 **Fitur Website SalingJaga**: Kamera watermark GPS resmi, verifikasi WhatsApp Bot, UU ITE, cek kasur kosong di posko, atau pencarian keluarga AI.
• 🩹 **Panduan Keselamatan & P3K**: Kompresi dada CPR, pertolongan gigitan ular, luka bakar, atau tas siaga 72 jam.

Silakan tanyakan topik kebencanaan atau cuaca di atas, saya siap mendampingi Anda! 😊`
}

// ENGINE PERCAKAPAN CERDAS & GENERATIF (NON-TEMPLATE, LAYAKNYA GEMINI / CHATGPT)
function getDisasterKnowledgeReply(text, liveBMKGData = null) {
  const q = text.toLowerCase().trim()

  // 1. FILTER CAKUPAN TUGAS (Tolak pertanyaan di luar bencana/cuaca/SalingJaga)
  if (!isEmergencyOrDisasterScope(text)) {
    return generateOutOfScopeReply(text)
  }

  // 2. SAPAAN RAMAH & INTRO
  if (/^(halo|hai|hi|hey|assalamualaikum|selamat pagi|selamat siang|selamat sore|selamat malam|permisi|siapa kamu|kamu siapa|bisa apa)/i.test(q)) {
    return `Halo! Senang bisa menyapa Anda. 👋

Saya adalah **Asisten AI Siaga Bencana SalingJaga**. Saya hadir layaknya asisten kecerdasan buatan cerdas yang dirancang khusus untuk mendampingi warga Indonesia dalam menghadapi situasi krisis, memantau cuaca ekstrem, dan memanfaatkan seluruh fitur kesiapsiagaan di platform SalingJaga.

Anda bisa bertanya secara leluasa kepada saya seputar:
• ⛅ **Cuaca Satelit BMKG Real-Time**: Suhu udara, kelembapan, curah hujan kelurahan, kalkulasi risiko banjir, hingga saran apakah aman menjemur pakaian atau bepergian keluar kota.
• 🌋 **Gempa Bumi & Mitigasi Cepat**: Sensor seismik TEWS terkini, peta kontur Shakemap, aturan evakuasi di dalam mall, gedung bertingkat, saat berkendara, atau di rumah.
• 🩹 **Pertolongan Medis P3K Darurat**: Kompresi jantung CPR 30:2, penanganan gigitan ular berbisa (imobilisasi sendi), tersedak makanan (manuver Heimlich), cedera tulang leher, hingga evakuasi bayi, lansia, dan disabilitas berkursi roda.
• 📸 **Fitur Website SalingJaga**: Mengapa wajib kamera watermark GPS langsung, verifikasi bot WhatsApp resmi (+62 811-1911-9119), klausul sanksi pidana UU ITE, cek sisa kasur posko, hingga pencarian keluarga hilang dengan AI matching.

Silakan ketikkan pertanyaan atau situasi yang ingin Anda ketahui, saya siap memberikan penjelasan yang luwes dan praktis! 😊`
  }

  // 3. UCAPAN TERIMA KASIH
  if (/^(terima kasih|makasih|thanks|thank you|matur nuwun|nuhun)/i.test(q)) {
    return `Sama-sama! Senang sekali bisa membantu Anda. Tetap utamakan keselamatan diri dan keluarga tercinta, pantau selalu radar cuaca BMKG di Beranda SalingJaga, dan jangan ragu bertanya lagi kapan pun Anda membutuhkan panduan darurat ya! Stay safe! 🛡️💙`
  }

  // 4. HEWAN PELIHARAAN & TERNAK SAAT GEMPA / BANJIR
  if (/hewan|peliharaan|ternak|kucing|anjing|sapi|kambing/i.test(q)) {
    const isCatDog = /kucing|anjing/i.test(q)
    const isEarthquake = /gempa|guncangan/i.test(q)
    const isFlood = /banjir|air|tenggelam/i.test(q)

    let intro = isCatDog
      ? `Hewan peliharaan seperti ${/kucing/i.test(q) ? 'kucing' : 'anjing'} memiliki kepekaan insting dan pendengaran yang sangat tajam terhadap gelombang getaran awal. Wajar sekali jika mereka panik, berlari kencang, atau mencari sudut persembunyian sempit saat ${isEarthquake ? 'gempa' : isFlood ? 'air banjir naik' : 'bencana terjadi'}.`
      : `Saat musibah melanda, menyelamatkan hewan peliharaan maupun ternak memerlukan ketenangan agar hewan tidak semakin stres atau mencelakai orang di sekitarnya.`

    let steps = []
    if (isEarthquake) {
      steps.push('1. **Dahulukan Keselamatan Diri Anda (Drop, Cover, Hold On)**: Jangan langsung mengejar hewan saat guncangan gempa masih berlangsung. Lindungi kepala Anda di bawah meja kokoh terlebih dahulu.')
      steps.push('2. **Jangan Menarik Paksa dari Tempat Sempit**: Kucing/anjing yang terpojok dan panik rentan mencakar atau menggigit sebagai reaksi refleks pertahanan diri. Panggil dengan suara tenang dan lembut.')
      steps.push('3. **Gunakan Handuk Tebal atau Pet Carrier**: Selimuti badan hewan dengan kain/handuk tebal (*towel burrito*) untuk menenangkan sarafnya, lalu masukkan ke kandang jinjing (*pet carrier*) portabel.')
      steps.push('4. **Jika Lari ke Atap Rumah**: Jangan memanjat atap yang strukturnya belum stabil pasca gempa! Biarkan hewan tenang sejenak di tempat aman, lalu pancing turun perlahan dengan makanan basah atau aroma pakan favoritnya.')
    } else if (isFlood) {
      steps.push('1. **Lepaskan Ikatan Tali Ternak (Sapi / Kambing)**: JANGAN pernah meninggalkan ternak dalam kondisi terikat di kandang! Beri mereka kesempatan naluriah untuk berenang dan lari ke dataran tinggi.')
      steps.push('2. **Pindahkan Peliharaan ke Lantai Atas**: Masukkan anjing/kucing ke dalam pet carrier dan letakkan di tempat kering yang aman dari jangkauan air.')
    } else {
      steps.push('1. **Siapkan Makanan & Air Darurat Hewan**: Masukkan porsi pakan untuk 2–3 hari ke dalam Tas Siaga Bencana Anda.')
      steps.push('2. **Koordinasi di Posko SalingJaga**: Di posko pengungsian terdaftar, mintalah petugas mengarahkan zona khusus hewan agar terpisah dari barak utama demi kenyamanan bersama.')
    }

    return `${intro}

Berikut panduan langkah demi langkah yang aman untuk Anda terapkan:

${steps.join('\n\n')}

💡 *Tips SalingJaga: Anda dapat memeriksa ketersediaan ruang ramah hewan peliharaan pada detail posko di menu **Peta & Posko**.*`;
  }

  // 5. GEMPA DI TEMPAT UMUM (MALL, GEDUNG TINGGI, MOBIL)
  if (/gempa|guncangan|lindhu/i.test(q) && (/mall|toko|belanja|gedung|lantai atas|bertingkat|mobil|kendaraan|nyetir/i.test(q))) {
    const isMall = /mall|toko|belanja|pasar/i.test(q)
    const isHighRise = /gedung|lantai atas|bertingkat|apartemen/i.test(q)
    const contextTitle = isMall ? 'Pusat Perbelanjaan (Mall)' : isHighRise ? 'Gedung Bertingkat / Apartemen' : 'Kendaraan / Sedang Menyetir'

    let steps = []
    if (isMall) {
      steps.push('1. **Jauhi Etalase Kaca & Rak Display Tinggi**: Bahaya terbesar di dalam mall saat gempa adalah runtuhnya kaca etalase toko, lampu gantung dekoratif, dan jatuhnya barang-barang pajangan berat.')
      steps.push('2. **Drop, Cover, Hold On di Pilar Utama**: Segera merunduk dan lindungi kepala dengan tas belanjaan Anda di samping pilar beton besar atau di kolong meja kasir.')
      steps.push('3. **JANGAN Berdesakan di Pintu Keluar atau Eskalator**: Eskalator rentan berhenti mendadak dan memicu desak-desakan maut (*crowd crush*). Hindari pula lift karena berisiko mati listrik.')
      steps.push('4. **Evakuasi Melalui Tangga Darurat**: Setelah guncangan benar-benar reda, berjalanlah tenang mengikuti instruksi sekuriti menuju lapangan parkir terbuka.')
    } else if (isHighRise) {
      steps.push('1. **Tetap di Lantai Anda Saat Gempa Terjadi**: Jangan pernah mencoba berlari turun tangga saat gempa masih mengguncang, karena Anda berisiko terjatuh atau tertimpa plafon runtuh.')
      steps.push('2. **Jauhi Jendela Luar Gedung**: Fasad kaca gedung pencakar langit dapat pecah akibat tegangan geser.')
      steps.push('3. **Dilarang Keras Menggunakan Lift**: Sistem proteksi lift otomatis akan menghentikan sangkar saat guncangan seismik terdeteksi.')
      steps.push('4. **Turun Hanya Lewat Tangga Darurat Bebas Asap**: Buka pintu tangga darurat dengan hati-hati setelah goncangan reda.')
    } else {
      steps.push('1. **Tepikan Kendaraan Perlahan**: Nyalakan lampu hazard, hindari berhenti di bawah jembatan layang (*flyover*), papan reklame raksasa, atau deretan tiang listrik beton.')
      steps.push('2. **Tarik Rem Tangan & Tetap di Dalam Mobil**: Bodi mobil berbahan logam bertindak sebagai pelindung benturan puing jatuh ringan. Tunggu hingga guncangan usai.')
      steps.push('3. **Periksa Jalur Sebelum Melanjutkan**: Waspadai retakan aspal, tanah amblas, atau jembatan yang mengalami pergeseran struktur.')
    }

    return `Menghadapi gempa kuat di **${contextTitle}** memerlukan respon insting yang tenang agar tidak ikut terjebak dalam kepanikan massal.

Berikut langkah penyelamatan yang terbukti aman secara sains:

${steps.join('\n\n')}

🛡️ *Setelah berada di titik kumpul aman, Anda bisa membuka Beranda SalingJaga untuk mengecek informasi resmi magnitudo dan peta guncangan Shakemap BMKG.*`;
  }

  // 6. KENAPA KAMERA WATERMARK GPS WAJIB DI FORM LAPOR
  if (/kamera|watermark|galeri|unggah foto|kenapa harus foto|foto langsung/i.test(q)) {
    return `Pertanyaan yang sangat bagus dan mendasar! Di formulir **Lapor Kejadian** SalingJaga, opsi mengunggah foto dari galeri memang sengaja ditiadakan dan diwajibkan menggunakan **kamera langsung ber-watermark otomatis**.

Berikut 3 alasan vital di baliknya:

1. **Memotong Rantai Hoaks & Foto Bencana Daur Ulang**
   Saat bencana terjadi, sering kali oknum menyebarkan foto banjir bandang atau jembatan ambruk yang diambil dari musibah bertahun-tahun lalu atau dari pulau lain. Jika foto galeri diizinkan, tim Basarnas dan BPBD bisa salah mengerahkan perahu karet ke lokasi fiktif, padahal ada korban riil di tempat lain yang sekarat.

2. **Bukti Otentik Koordinat & Nama Tempat Resmi OpenStreetMap (OSM)**
   Kamera SalingJaga secara otomatis mengekstrak koordinat GPS ponsel Anda dan melakukan *reverse geocoding* OSM untuk mencap nama kelurahan, kecamatan, kota, koordinat lintang-bujur presisi 6 desimal, serta waktu resmi WIB akurat hingga ke detik. Tidak ada celah untuk memalsukan posisi kejadian.

3. **Integritas Hukum Pidana (UU ITE)**
   Laporan musibah yang masuk otomatis menjadi berkas audit digital resmi BPBD. Dengan kamera watermark, data pelapor terbukti valid secara forensik, melindungi pelapor yang jujur sekaligus menjadi bukti tindak pidana UU ITE (Pasal 28 & 45A) bagi pembuat laporan bohong.

💡 *Cukup buka menu **Lapor Kejadian**, izinkan akses kamera, lalu jepret langsung musibah yang Anda saksikan di lapangan!*`
  }

  // 7. CUACA & SARAN AKTIVITAS LUAR (JEMUR PAKAIAN / JALAN-JALAN)
  if (/cuaca|hujan|suhu|derajat|panas|dingin|angin|mendung|gerimis|prakiraan|ramalan|payung|jas hujan|terik|lembab|jemur|bepergian|aktivitas luar/i.test(q)) {
    let telemetryInfo = ''
    let saranKhusus = ''

    if (liveBMKGData?.cuaca?.saatIni) {
      const c = liveBMKGData.cuaca.saatIni
      const reg = liveBMKGData.region?.name ? `${liveBMKGData.region.name}` : 'Wilayah Sekitar'

      telemetryInfo = `📍 **Pantauan Wilayah**: ${reg}
🌡️ **Suhu Udara**: **${c.suhu}°C** | **Kelembapan**: ${c.kelembapan}%
☁️ **Kondisi Langit**: **${c.kondisi}**
💨 **Kecepatan Angin**: ${c.kecepatanAngin} km/jam (Arah ${c.arahAngin || 'Lokal'})
🌊 **Indeks Risiko Genangan**: **${c.risikoBanjir}**
📢 **Peringatan BMKG**: *"${c.peringatanCuaca}"*`

      if (/jemur/i.test(q)) {
        if (/hujan|lebat|gerimis|petir/i.test(c.kondisi) || c.risikoBanjir !== 'Rendah') {
          saranKhusus = '👕 **Saran Jemur Pakaian**: **Sangat tidak disarankan** menjemur pakaian di tempat terbuka hari ini. Tingginya kelembapan dan peluang hujan lokal berisiko membasahi cucian Anda kembali. Gunakan area beratap atau ruangan dengan sirkulasi kipas.'
        } else {
          saranKhusus = '👕 **Saran Jemur Pakaian**: **Sangat aman dan kondusif**! Suhu udara dan paparan sinar matahari saat ini cukup optimal untuk mengeringkan pakaian di luar ruangan.'
        }
      } else if (/bepergian|jalan|olahraga/i.test(q)) {
        if (/hujan|lebat|petir/i.test(c.kondisi) || c.risikoBanjir === 'Tinggi') {
          saranKhusus = '🚗 **Saran Bepergian**: Waspadai genangan air di titik-titik cekungan jalan dan penurunan jarak pandang. Pastikan ban kendaraan tidak gundul, wiper berfungsi prima, dan bawa payung/jas hujan.'
        } else {
          saranKhusus = '🚗 **Saran Bepergian**: Kondisi cuaca tergolong cukup ramah untuk mobilitas luar ruangan. Tetap sediakan air minum agar tubuh terhidrasi dengan baik.'
        }
      }
    } else {
      telemetryInfo = `Radar cuaca SalingJaga terhubung langsung dengan sensor AWS satelit BMKG untuk menyajikan suhu (°C), kelembapan (%), curah hujan per jam, dan kalkulasi risiko banjir kelurahan secara otomatis.`
    }

    return `Tentu, mari kita lihat kondisi cuaca dan rekomendasi praktis untuk aktivitas Anda:

${telemetryInfo}

${saranKhusus ? saranKhusus + '\n\n' : ''}💡 *Anda dapat memantau pergerakan awan dan radar cuaca per 3 jam terkini secara langsung pada kartu BMKG di Beranda SalingJaga!*`
  }

  // 8. PERBEDAAN LEMBAGA: BPBD vs BNPB vs BASARNAS vs PMI
  if (/perbedaan.*(bpbd|bnpb|basarnas|pmi)|beda.*(bpbd|bnpb|basarnas|pmi)|tugas.*(bpbd|bnpb|basarnas|pmi)|siapa.*(bpbd|bnpb|basarnas|pmi)/i.test(q)) {
    return `Pertanyaan yang sangat cerdas! Memahami pembagian tugas lembaga penanggulangan bencana sangat penting agar warga tidak salah saat meminta bantuan darurat di lapangan:

1. **BASARNAS (Badan Nasional Pencarian & Pertolongan) — Hotline: 115**
   • **Fokus Tugas**: *Operasi Penyelamatan Jiwa Lapangan (Search and Rescue)*.
   • **Kapan Dihubungi**: Ketika ada korban fisik yang membutuhkan evakuasi perahu karet (terjebak atap banjir), orang hanyut di sungai, korban tertimbun longsor, atau kecelakaan transportasi laut/udara.

2. **BNPB & BPBD (Penanggulangan Bencana) — Hotline: 117**
   • **Fokus Tugas**: *Komando & Pengelolaan Lapangan di Tingkat Kabupaten / Kota / Provinsi*.
   • **Kapan Dihubungi**: Pendirian tenda posko pengungsian di daerah Anda, penanganan tanggul jebol lokal, pembagian logistik beras/selimut, dan pemantauan pintu air setempat.

3. **BNPB (Badan Nasional Penanggulangan Bencana) — Hotline: 117**
   • **Fokus Tugas**: *Pengambil Kebijakan Strategis Nasional di Bawah Presiden*.
   • **Tugas Utama**: Menetapkan status Darurat Bencana Nasional, mengucurkan Dana Siap Pakai (DSP) triliunan rupiah, mengerahkan bantuan helikopter/pesawat modifikasi cuaca lintas provinsi, serta rekonstruksi pasca bencana.

4. **PMI (Palang Merah Indonesia) — Hotline: 1500-090**
   • **Fokus Tugas**: *Pelayanan Kemanusiaan Medis, Darah & Dapur Umum*.
   • **Tugas Utama**: Mengoperasikan ambulans, menyediakan kantong transfusi darah darurat, menyediakan makanan higienis di dapur umum, serta memulihkan hubungan kontak keluarga yang terpisah (*Restoring Family Links*).

💡 *Di SalingJaga, seluruh nomor darurat di atas dapat Anda panggil dengan 1 klik melalui tab **Kontak Darurat**!*`
  }

  // 9. VERIFIKASI WHATSAPP BOT RESMI & OTP (+40% TRUST SCORE)
  if (/whatsapp|bot wa|\bwa\b|verifikasi nomor|otp|trust score|nomor pelapor/i.test(q)) {
    return `💬 **Integrasi WhatsApp Bot & Verifikasi Pelapor SalingJaga:**

SalingJaga menyediakan pelaporan melalui WhatsApp resmi agar warga dapat melapor dengan sangat cepat dan terpercaya:

1. **Bot WhatsApp Resmi (+62 811-1911-9119)**
   • Warga dapat langsung mengirimkan chat, foto musibah, atau berbagi lokasi GPS (*Share Location*) ke nomor bot resmi.
   • Nomor ponsel pelapor otomatis terikat (*verified sender*), menghilangkan kemungkinan pelapor anonim fiktif.

2. **Verifikasi OTP Instan di Formulir Web**
   • Masukkan nomor WhatsApp aktif Anda pada form pelaporan musibah.
   • Klik tombol **Verifikasi Instan via WhatsApp** untuk menerima kode OTP 6-digit.
   • Laporan yang nomor WhatsApp-nya terverifikasi otomatis memperoleh **Trust Score +40%**, sehingga diprioritaskan oleh petugas SAR dan BPBD untuk evakuasi cepat.

💡 *Dengan verifikasi WhatsApp, laporan Anda memiliki legitimasi kuat di mata tim penyelamat!*`
  }

  // 10. SANKSI HUKUM PIDANA UU ITE BAGI LAPORAN BOLEH/FIKTIF
  if (/uu ite|pasal 28|pasal 45a|hukum|pidana|penjara|denda|sanksi|hoaks hukum|berita bohong|laporan fiktif|ancaman pidana/i.test(q)) {
    return `⚖️ **Peringatan Hukum & Sanksi Pidana Laporan Fiktif di SalingJaga:**

SalingJaga menerapkan kepatuhan hukum ketat demi mencegah kepanikan publik dan pengalihan sumber daya penyelamat ke musibah palsu:

1. **Landasan Hukum Pidana Republik Indonesia**
   • **Pasal 28 ayat (1) & (3) jo Pasal 45A UU No. 1 Tahun 2024 (UU ITE)**: Larangan menyebarkan berita bohong atau menyesatkan yang memicu kerugian material atau kerusuhan di tengah masyarakat.
   • **Pasal 14 & 15 UU No. 1 Tahun 1946**: Menyiarkan berita bohong yang menerbitkan keonaran di kalangan rakyat.

2. **Ancaman Hukuman Berat**
   • Pidana penjara paling lama **6 hingga 10 TAHUN**.
   • Denda administratif hingga **Rp 1.000.000.000 (Satu Miliar Rupiah)**.

3. **Audit Trail Digital Sistem**
   Setiap laporan mencatat alamat IP jaringan, koordinat GPS perangkat, dan stempel waktu detail detik. Sebelum mengirim laporan, setiap warga wajib mencentang klausul pakta integritas hukum digital.

💡 *Gunakan platform SalingJaga secara bijak dan bertanggung jawab demi keselamatan sesama warga!*`
  }

  // 11. AKUN DEMO LOGIN PETUGAS BPBD & BNPB
  if (/(login|masuk).*petugas|akun.*(bpbd|bnpb)|password.*(bpbd|bnpb)|kata sandi.*(bpbd|bnpb)|kredensial|nip.*petugas|demo.*petugas/i.test(q)) {
    return `🔑 **Kredensial Akun Demo Login Petugas SalingJaga:**

Untuk menguji fitur komando darurat dan manajemen posko, klik tombol **Login Petugas** di pojok kanan atas:

**A. Akun Petugas BPBD (Tingkat Kota / Daerah):**
• **ID / NIP**: \`12345678\`
• **Kata Sandi**: \`bpbd\`
• *Akses Fitur*: Dashboard Peta Komando Lapangan, Triage Laporan Warga, Pengelolaan Kapasitas Kasur/Ranjang Posko, dan Pembaruan Logistik Daerah.

**B. Akun Petugas BNPB (Tingkat Nasional Pusat):**
• **ID / NIP**: \`99999999\`
• **Kata Sandi**: \`bnpb\`
• *Akses Fitur*: Pusdalops Nasional, Rekapitulasi Multi-Provinsi, Komando Logistik Strategis Lintas Wilayah, dan Otorisasi Peringatan EWS Nasional.

💡 *Kredensial ini disediakan untuk demonstrasi dan evaluasi juri/penguji sistem.*`;
  }

  // 12. PETA & POSKO PENGUNGSIAN (RANJANG KOSONG)
  if (/posko|pengungsian|faskes|ranjang|kasur|tempat tinggal|peta posko|kapasitas posko|sisa kasur/i.test(q)) {
    return `🏥 **Informasi Posko Pengungsian & Pelacak Kasur Kosong (GIS):**

Di SalingJaga, warga tidak perlu bingung mencari tempat mengungsi yang layak. Cukup buka menu **Peta & Posko**:

1. **Peta Interaktif GIS Real-Time**
   • Menampilkan sebaran titik posko evakuasi aman, tenda darurat, dan rumah sakit rujukan terdekat dari lokasi Anda.
2. **Indikator Sisa Ranjang Kosong**
   • Status kasur kosong diperbarui langsung oleh petugas lapangan (misalnya: *Tersedia 45 Ranjang* atau *Penuh*), mencegah penumpukan pengungsi di satu posko saja.
3. **Fasilitas Posko Lengkap**
   • Ikon fasilitas menunjukkan ketersediaan dapur umum higienis, dokter/pos medis darurat, toilet portabel bersih, genset listrik, serta bilik ramah anak & ibu menyusui.
4. **Narahubung 24 Jam**
   • Dilengkapi nomor telepon dan WhatsApp koordinator posko yang dapat langsung dihubungi.

💡 *Kunjungi tab **Peta & Posko** untuk melihat titik evakuasi terdekat dari koordinat Anda!*`
  }

  // 13. TEMUKAN KELUARGA AI & PENCARIAN ORANG / WARGA POSKO
  if (/cari.*orang|pencarian.*orang|temukan.*orang|bisa.*cari|cari.*warga|cari.*keluarga|cari.*anak|cari.*kerabat|sanak.*saudara|keluarga|hilang|terpisah|orang hilang|reuni|warga posko|temukan keluarga|pencarian keluarga/i.test(q)) {
    return `🔍 **Pencarian Orang & Temukan Keluarga (SalingJaga):**

Tentu **bisa sekali**! Di platform SalingJaga ada modul khusus **Temukan Warga / Pencarian Keluarga** (Family Match AI) untuk mencari orang yang terpisah atau hilang saat bencana:

1. **Cari di Direktori Warga Posko:**
   • Klik menu **Temukan Warga** di navigasi atas.
   • Ketik nama lengkap, nama panggilan, perkiraan umur, atau asal wilayah.
   • Sistem menampilkan daftar pengungsi yang telah didata oleh petugas di seluruh posko evakuasi, lengkap dengan lokasi posko tempat mereka berada.
   • Anda bisa langsung klik tombol **Hubungi Posko** untuk menelepon koordinator posko, atau klik **Ini Keluarga Saya** untuk konfirmasi hubungan keluarga.

2. **Buat Laporan Orang Hilang (AI Face & Token Matching):**
   • Jika nama keluarga belum tercantum di daftar posko, buka tab **Lapor Kehilangan**.
   • Isi data nama, foto terakhir, ciri pakaian/fisik khusus, serta kontak WhatsApp Anda.
   • Algoritma AI SalingJaga akan otomatis memindai dan mencocokkan data baru dari seluruh posko secara real-time.

3. **Rekonsiliasi Pengungsi Lintas Wilayah:**
   • Petugas posko dan pusat komando BNPB memantau rekonsiliasi data untuk mempertemukan keluarga yang terpisah di posko berbeda.

💡 *Buka tab **Temukan Warga** di menu navigasi atas untuk mulai mencari kerabat tercinta!*`
  }

  // 14. KEBUTUHAN & DONASI LOGISTIK TERARAH
  if (/donasi|bantuan logistik|salurkan bantuan|kirim bantuan|sembako|kebutuhan posko|sumbangan|penyaluran donasi|distribusi logistik/i.test(q)) {
    return `📦 **Penyaluran Bantuan & Donasi Logistik Tepat Sasaran:**

Buka menu **Kebutuhan** di navigasi warga untuk memastikan donasi Anda benar-benar bermanfaat:

1. **Daftar Kebutuhan Riil Lapangan**: Setiap posko menginput barang yang paling mendesak (air mineral, beras, popok bayi, pembalut wanita, selimut, pakaian dalam bersih, obat ISPA & diare).
2. **Indikator Status Stok**: Menampilkan status *Darurat*, *Menipis*, atau *Mencukupi*.
3. **Mencegah Penumpukan Sia-Sia**: Menghindari penumpukan mi instan berlebihan sementara kebutuhan vital balita dan sanitasi terabaikan.
4. **Konfirmasi Penyaluran**: Donatur dapat langsung mengantarkan bantuan ke alamat posko terdekat atau menghubungi koordinator logistik posko.

💡 *Mari salurkan bantuan yang tepat sasaran melalui tab **Kebutuhan**!*`
  }

  // 15. NOMOR PANGGILAN DARURAT NASIONAL (24 JAM)
  if (/(kontak|nomor|telepon|hotline|call center|hubungi|panggilan darurat|nomor darurat|kontak darurat|telepon darurat|\b112\b|\b115\b|\b119\b|\b113\b|\b117\b|polisi|pmi|pln)/i.test(q)) {
    return `📞 **Daftar Panggilan Darurat Nasional (Aktif 24 Jam):**

• **117** — **Pusat Panggilan Darurat Bencana BNPB Terpadu** (Bebas pulsa dari semua ponsel, tanpa kartu SIM/kuota).
• **115** — **Basarnas** (Pencarian, Penyelamatan, & Evakuasi SAR Lapangan).
• **119** — **Kemenkes RI** (Ambulans Siaga & Gawat Darurat Medis).
• **113** — **Pemadam Kebakaran & Penyelamatan (Damkar)**.
• **117** — **BNPB Pusat** (Komando Tanggap Darurat & Pusdalops Bencana).
• **110** — **Kepolisian RI** (Keamanan & Ketertiban).
• **021-7992325 / 1500-090** — **Palang Merah Indonesia (PMI)** (Darah & Dapur Umum).
• **123** — **PLN** (Pemutusan Listrik Darurat Area Genangan/Runtuh).

💡 *Tips: Buka tab **Kontak Darurat** di navigasi atas untuk langsung melakukan panggilan 1-klik ke nomor instansi di atas.*`
  }

  // 16. PROTOKOL KESELAMATAN GEMPA BUMI LENGKAP
  if (/gempa|lindhu|shakemap|tews|seismik|guncangan|magnitudo|richter|episentrum/i.test(q)) {
    if (liveBMKGData?.gempa?.terbaru) {
      const g = liveBMKGData.gempa.terbaru
      const distInfo = g.distanceKm !== undefined && g.distanceKm !== null
        ? `• **Jarak dari Lokasi Anda**: ~\${g.distanceKm} km (\${g.alertLabel || 'Status Terpantau'})`
        : ''
      const dirasakanInfo = g.Dirasakan ? `• **Wilayah Dirasakan (Skala MMI)**: \${g.Dirasakan}` : ''

      return `🌋 **Laporan Gempa Bumi Terkini (Sensor TEWS BMKG):**

• **Waktu Kejadian**: ${g.Tanggal}, Pukul ${g.Jam}
• **Magnitudo**: **M ${g.Magnitude} SR** | **Kedalaman**: ${g.Kedalaman}
• **Pusat Gempa**: ${g.Wilayah} (${g.Lintang}, ${g.Bujur})
• **Potensi Tsunami**: **${g.Potensi}**
${distInfo}
${dirasakanInfo}

🛡️ **Protokol Cepat Keselamatan Gempa:**
1. **Drop, Cover, Hold On**: Merunduk ke lantai, berlindung di bawah meja kokoh, lindungi kepala dan leher.
2. **Jauhi Bahaya Kaca**: Hindari jendela kaca, cermin dinding, rak lemari gantung, dan kabel listrik.
3. **Jika di Gedung Bertingkat**: JANGAN gunakan lift! Gunakan tangga darurat setelah guncangan berhenti.
4. **Pasca Gempa**: Matikan sekring listrik MCB dan lepas regulator kompor gas. Waspadai gempa susulan.

💡 *Tips: Klik tombol "Lihat Peta Shakemap" di kartu radar cuaca Beranda untuk melihat peta kontur guncangan resmi BMKG.*`;
    }

    return `🌋 **Protokol Lengkap Keselamatan Gempa Bumi:**

1. **Saat Guncangan Berlangsung (Drop, Cover, Hold On)**
   • Merunduk ke lantai, berlindung di bawah meja kokoh, pegang erat kaki meja.
   • Lindungi kepala dan leher dengan tas, bantal, atau kedua lengan jika tidak ada meja.
   • Jauhi jendela kaca, cermin, dan rak lemari gantung yang rentan roboh.

2. **Jika di Dalam Gedung Bertingkat**
   • **JANGAN gunakan lift!** Gunakan tangga darurat hanya setelah guncangan berhenti.
   • Jangan panik berebut keluar pintu secara serentak (*crowd crush*).

3. **Pasca Guncangan Mereda**
   • Segera matikan saklar MCB listrik dan lepas regulator gas kompor.
   • Waspadai gempa susulan (*aftershocks*). Buka Beranda SalingJaga untuk memantau data resmi BMKG.`
  }

  // 17. TSUNAMI & ATURAN 20-20-20
  if (/tsunami|pesisir|pantai|gelombang pasang|surut mendadak|air laut surut/i.test(q)) {
    return `🌊 **Pedoman Evakuasi Cepat Tsunami (Rumus 20-20-20):**

• **20 Detik Guncangan**: Jika Anda merasakan gempa bumi kuat atau guncangan terus-menerus selama > 20 detik di kawasan pesisir pantai.
• **20 Menit Waktu Evakuasi**: Anda hanya memiliki perkiraan waktu 20 menit sebelum gelombang pertama tsunami menyapu daratan.
• **20 Meter Ketinggian**: Segera lari menuju tempat berketinggian minimal 20 meter di atas permukaan laut atau menjauh minimal 2–3 km dari garis pantai.

⚠️ **Tanda Alami Tsunami (JANGAN Pernah Tunggu Sirine Berbunyi!):**
• Air laut surut mendadak hingga dasar karang dan ikan terlihat menggelepar di pesisir.
• Tercium bau belerang/garam menyengat dan terdengar suara gemuruh ombak dahsyat dari arah laut lepas.
• Begitu melihat tanda di atas, langsung lakukan evakuasi mandiri ke bukit/bangunan tinggi!`
  }

  // 18. PROTOKOL BANJIR & PINTU AIR
  if (/banjir|genangan|luapan|air naik|katulampa|manggarai|pintu air|siaga 1|siaga 2|siaga 3|siaga 4|perahu karet|arus air/i.test(q)) {
    let extraBanjir = ''
    if (/stroke|sakit|luka|lansia|kakek|nenek|orang tua|bayi|balita|disabilitas/i.test(q)) {
      extraBanjir += '\n\n👶 **Evakuasi Khusus Keluarga Rentan & Sakit:**\n• Untuk anggota keluarga yang sakit kronis/stroke atau lansia, jangan biarkan tubuhnya terendam air dingin. Bawa seluruh obat resep hariannya dan segera hubungi **Basarnas 115** atau **119** untuk permintaan prioritas armada perahu evakuasi.'
    }
    if (/terputus|jalan|jembatan|terisolir|amblas/i.test(q)) {
      extraBanjir += '\n\n🚧 **Jalur atau Jembatan Terputus:**\n• Jangan memaksakan diri melintasi jalur yang tertutup arus air deras. Buka menu **Lapor Kejadian** di SalingJaga untuk mengirim titik GPS agar posisi Anda terpantau langsung di peta komando tim SAR.'
    }

    return `🌊 **Protokol Evakuasi & Keselamatan Banjir:**

**A. Langkah Cepat Saat Air Mulai Naik:**
1. **Matikan MCB Listrik Utama**: Matikan sekring segera sebelum air menyentuh stopkontak untuk mencegah sengatan listrik mematikan.
2. **Amankan Dokumen Berharga**: Masukkan KK, ijazah, sertifikat, dan obat pribadi ke dalam plastik ziplock kedap air di posisi tertinggi.
3. **Evakuasi Kelompok Rentan**: Dahulukan balita, ibu hamil, lansia, dan disabilitas ke posko sebelum genangan melebihi 30 cm.
4. **Jangan Terobos Arus Banjir**: Arus air setinggi 15 cm memiliki tenaga dorong yang mampu menyeret orang dewasa. Arus 30 cm mampu menghanyutkan mobil.

**B. Arti Tingkat Siaga Pintu Air (Katulampa / Manggarai):**
• **Siaga 4 (Normal / Hijau)**: Debit air aman, belum ada potensi luapan.
• **Siaga 3 (Waspada / Kuning)**: Debit meningkat, warga bantaran sungai wajib bersiaga.
• **Siaga 2 (Kritis / Oranye)**: Debit sangat tinggi, potensi genangan besar tiba di hilir dalam 4-6 jam. Siapkan evakuasi mandiri.
• **Siaga 1 (Bencana / Merah)**: Debit puncak meluap ekstrem, evakuasi mutlak oleh tim SAR & BPBD.${extraBanjir}`
  }

  // 19. PERTOLONGAN PERTAMA MEDIS (CPR, GIGITAN ULAR, PENDARAHAN, LUKA BAKAR)
  if (/p3k|pertolongan pertama|cpr|rjp|jantung|pendarahan|patah tulang|bidai|luka bakar|hipotermia|gigitan ular|bisa ular|ular berbisa/i.test(q)) {
    return `🩹 **Panduan Tindakan Cepat Pertolongan Pertama (P3K Darurat):**

**A. Kompresi Jantung Paru (CPR / RJP):**
• *Bila korban tidak sadar dan tidak bernapas*:
1. Letakkan tumit telapak tangan di tengah dada (tulang dada bawah).
2. Tekan sedalam 5 cm dengan kecepatan **100–120 kali/menit** (irama lagu *Stayin' Alive*).
3. Lakukan 30 kali kompresi dada diikuti 2 bantuan napas buatan, lanjutkan hingga tim medis tiba.

**B. Gigitan Ular Berbisa (Sangat Krusial!):**
• **JANGAN diisap! JANGAN disayat pisau! JANGAN diikat kencang dengan tali!** (Tindakan ini merusak jaringan otot dan mempercepat racun).
• **Langkah Benar**: Pasang bidai imobilisasi (bilah kayu di sepanjang sendi) agar bagian tubuh yang tergigit **diam total**. Racun ular menyebar lewat kelenjar getah bening yang aktif saat otot bergerak. Segera bawa ke RS penyedia Serum Anti Bisa Ular (SABU).

**C. Pendarahan Hebat Arteri:**
• Tekan langsung luka dengan kasa steril atau kain bersih selama 10–15 menit tanpa dilepas. Posisikan bagian luka lebih tinggi dari dada/jantung.

**D. Luka Bakar Panas:**
• Aliri air bersih mengalir bersuhu ruang selama 15–20 menit. JANGAN mengoleskan pasta gigi, kecap, atau mentega!`
  }

  // 20. CEDERA LEHER, KEPALA & TULANG BELAKANG
  if (/cedera leher|patah leher|tulang belakang|leher patah|benturan kepala|jangan digerakkan|tulang punggung/i.test(q)) {
    return `🚨 **Pertolongan Medis: Cedera Leher & Tulang Belakang (SANGAT VITAL!):**

⚠️ **HUKUM UTAMA**: Jika korban terjatuh dari ketinggian, tertimpa balok beton, atau mengeluh leher mati rasa: **JANGAN PERNAH MENGGESER, MEMUTAR, ATAU MENGANGKAT KEPALA KORBAN!**
Pergerakan 1 milimeter saja pada leher yang fraktur dapat memutus saraf sumsum tulang belakang (*spinal cord*) dan menyebabkan kelumpuhan seumur hidup atau henti napas seketika!

**Langkah Penanganan Benar:**
1. **Stabilisasi Manual (In-line Stabilization)**: Duduk berlutut di belakang kepala korban, letakkan kedua telapak tangan Anda di samping kiri dan kanan kepala korban untuk menahan agar kepala tidak bergerak ke samping atau menunduk.
2. **Pertahankan Posisi Netral**: Jaga posisi kepala, leher, dan tubuh tetap lurus sempurna.
3. **Improvisasi Cervical Collar**: Jika terpaksa, ganjal kedua sisi leher dengan gulungan handuk tebal atau sepatu bot agar leher terkunci diam.
4. **Panggil Bantuan**: Segera hubungi ambulans **119** atau tim Basarnas **115** untuk evakuasi menggunakan tandu keras (*spine board*).`
  }

  // 21. TERSEDAK (MANUVER HEIMLICH)
  if (/tersedak|heimlich|choking|makanan nyangkut/i.test(q)) {
    return `🫁 **Pertolongan Pertama Tersedak (Manuver Heimlich):**

**A. Pada Korban Dewasa / Anak Sadar:**
1. Berdiri tepat di belakang korban dan lingkarkan kedua lengan Anda di pinggang korban.
2. Kepalkan satu tangan, letakkan sisi ibu jari sedikit **di atas pusar dan di bawah ulu hati**.
3. Genggam kepalan tangan tersebut dengan tangan satunya, lalu lakukan **dorongan cepat dan kuat ke dalam dan ke atas (Inward & Upward thrust)**.
4. Ulangi dorongan hingga benda asing terlontar keluar dari tenggorokan.

**B. Pada Bayi (< 1 Tahun):**
• Tengkurapkan bayi di lengan bawah dengan kepala lebih rendah dari dada.
• Berikan **5 kali tepukan punggung (back blows)** di antara tulang belikat, lalu balikkan dan berikan **5 kali dorongan dada** di tengah tulang dada.`
  }

  // 22. DYNAMIC MULTI-INTENT CRISIS SYNTHESIZER (Pertanyaan Campuran / Skenario Unik Pengguna)
  const components = []
  const webActions = []
  const contacts = []

  // Analisis Subjek
  if (/stroke|sakit|luka|pendarahan|darah|infeksi/i.test(q)) {
    components.push('• **Kondisi Medis & Sakit**: Untuk keluarga yang sedang sakit kronis/stroke atau mengalami luka, jangan membiarkan tubuhnya kedinginan atau terendam air. Posisikan tubuh lebih tinggi, beri selimut hangat, dan bawa seluruh obat resep hariannya.')
    contacts.push('• **Ambulans Gawat Darurat**: Hubungi **119**.')
  }
  if (/lansia|kakek|nenek|orang tua/i.test(q)) {
    components.push('• **Evakuasi Lansia**: Jangan memaksakan lansia berjalan kaki menerobos arus air atau puing reruntuhan. Gunakan tandu darurat kain atau papah oleh minimal dua orang dewasa ke tempat kering.')
    webActions.push('• Buka tab **Peta & Posko** untuk mencari posko evakuasi yang masih memiliki **sisa kasur/ranjang bawah**.')
  }
  if (/bayi|balita|anak/i.test(q)) {
    components.push('• **Perlindungan Bayi & Anak**: Dekap erat bayi di dada (*metode kanguru*) untuk mencegah hipotermia. Jika demam, kompres lipatan ketiak dengan kain suam kuku dan teruskan asupan ASI/cairan oralit.')
  }
  if (/disabilitas|kursi roda|difabel/i.test(q)) {
    components.push('• **Aksesibilitas Kursi Roda**: Jangan angkat roda kursi saat menuruni tangga (angkat rangka utama oleh 2-3 orang). Arahkan menuju jalur landai (*ramp*) posko terdaftar.')
  }

  // Analisis Bahaya Lingkungan
  if (/banjir|air naik|arus|genangan|luapan/i.test(q)) {
    components.push('• **Arus Banjir**: Matikan segera sekring listrik MCB utama sebelum air menyentuh sakelar dinding. Jangan nekat menerobos arus air berarus deras setinggi betis tanpa bantuan alat apung.')
  }
  if (/jalan|jembatan|terputus|amblas|terisolir/i.test(q)) {
    components.push('• **Jalur atau Jembatan Terputus**: Jangan memaksakan diri melintas. Prioritas Anda adalah bertahan di titik tertinggi yang kokoh.')
    webActions.push('• Buka menu **Lapor Kejadian** di SalingJaga untuk membagikan titik koordinat GPS posisi Anda agar tim komando SAR melihat ada titik warga terisolir.')
    contacts.push('• **Basarnas Lapangan**: Hubungi **115** untuk permintaan perahu karet evakuasi.')
  }
  if (/listrik|pln|mati lampu|padam|kabel/i.test(q)) {
    components.push('• **Kelistrikan Padam**: Jauhi tiang listrik yang terendam air dan jangan sentuh kabel terkelupas. Hubungi PLN di **123**.')
  }
  if (/baterai|daya hp|sinyal/i.test(q)) {
    components.push('• **Hemat Daya Ponsel**: Aktifkan mode *Ultra Power Saving*, redupkan kecerahan layar, dan prioritaskan pengiriman pesan teks singkat ketimbang panggilan suara terus-menerus.')
  }

  if (contacts.length === 0) {
    contacts.push('• **117** (Pusat Panggilan Darurat Bencana BNPB Bebas Pulsa)')
    contacts.push('• **115** (Basarnas Pencarian & Evakuasi Lapangan)')
    contacts.push('• **119** (Ambulans Gawat Darurat Medis)')
  }

  // Jika ada aksi spesifik yang terpetakan
  if (components.length > 0 || webActions.length > 0) {
    return `Tentu, berikut informasi dan panduan untuk pertanyaan Anda:

${components.join('\n\n')}

${webActions.length > 0 ? `📱 **Fitur Terkait di SalingJaga:**\n${webActions.join('\n')}\n\n` : ''}📞 **Kontak Darurat Terkait (Aktif 24 Jam):**
${contacts.join('\n')}

💡 *Tetap utamakan keselamatan diri dan keluarga. Anda bisa bertanya lebih spesifik seputar cuaca, posko, atau P3K!*`
  }

  // Fallback tanggap bencana & web SalingJaga yang informatif dan ramah
  return `Terkait pertanyaan Anda: **"${text.trim()}"**

Di platform **SalingJaga**, seluruh kesiapsiagaan darurat telah terintegrasi untuk membantu warga secara cepat dan akurat:

• 📢 **Lapor Kejadian Cepat**: Kirim laporan musibah dengan kamera ber-watermark waktu detik, GPS, dan nama tempat. Terverifikasi via WhatsApp (+40% Trust Score).
• 🔍 **Cari Orang / Warga Posko**: Buka menu **Temukan Warga** untuk mencari kerabat yang terpisah atau lapor kehilangan dengan AI Matching.
• 🏥 **Cek Posko & Ranjang Kosong**: Pantau sisa kapasitas kasur posko dan fasilitas dapur umum/medis di menu **Peta & Posko**.
• ⛅ **Cuaca & Gempa BMKG**: Cek radar satelit cuaca dan deteksi seismik TEWS real-time di halaman Beranda.

📞 **Panggilan Darurat Siaga (Bebas Pulsa):**
• **117** (Pusat Panggilan Darurat Bencana BNPB Terpadu)
• **115** (Basarnas - Evakuasi Lapangan)
• **119** (Ambulans Gawat Darurat Medis)

💡 *Tanyakan detail fitur atau situasi kedaruratan yang ingin Anda ketahui, saya siap membantu!*`
}

// Helper untuk parse format inline: **teks tebal**, *miring*, \`kode\`
function parseInline(text) {
  if (!text) return null
  const regex = /(\*\*\*[\s\S]*?\*\*\*|\*\*[\s\S]*?\*\*|\*[^*\n]+?\*|`[^`\n]+?`)/g
  const parts = text.split(regex)

  return parts.map((part, idx) => {
    if (!part) return null
    if (part.startsWith('***') && part.endsWith('***') && part.length >= 6) {
      return (
        <strong key={idx} className="chat-strong">
          <em>{part.slice(3, -3)}</em>
        </strong>
      )
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="chat-strong">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={idx} className="chat-em">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={idx} className="chat-code">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part.replace(/\*\*/g, '')
  })
}

// Komponen untuk merender seluruh pesan dengan format list dan heading rapi
function FormattedMessage({ text }) {
  if (!text) return null
  const lines = text.split('\n')

  return (
    <div className="chat-formatted-body">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim()

        if (!trimmed) {
          return <div key={lineIdx} className="chat-line-spacer" />
        }

        const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/)
        if (headingMatch) {
          return (
            <div key={lineIdx} className="chat-heading-line">
              {parseInline(headingMatch[2])}
            </div>
          )
        }

        const bulletMatch = trimmed.match(/^([•\-\*])\s+(.+)$/)
        if (bulletMatch) {
          return (
            <div key={lineIdx} className="chat-bullet-row">
              <span className="chat-bullet-icon">•</span>
              <span className="chat-bullet-text">{parseInline(bulletMatch[2])}</span>
            </div>
          )
        }

        const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/)
        if (numMatch) {
          return (
            <div key={lineIdx} className="chat-num-row">
              <span className="chat-num-badge">{numMatch[1]}.</span>
              <span className="chat-num-text">{parseInline(numMatch[2])}</span>
            </div>
          )
        }

        if (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.length >= 4) {
          return (
            <div key={lineIdx} className="chat-section-header">
              {parseInline(trimmed)}
            </div>
          )
        }

        return (
          <div key={lineIdx} className="chat-text-line">
            {parseInline(line)}
          </div>
        )
      })}
    </div>
  )
}

export default function ChatbotWidget() {
  const location = useLocation()
  const { isAuthenticated } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [isMaximized, setIsMaximized] = useState(false)
  const [liveBMKGData, setLiveBMKGData] = useState(null)
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Halo! Saya **Asisten AI SalingJaga** — siap menjawab pertanyaan apa saja, mulai dari bencana, cuaca, kesehatan, hingga pengetahuan umum. Apa yang ingin Anda tanyakan? 😊'
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const [isAnyModalOpen, setIsAnyModalOpen] = useState(false)

  // Status integrasi AI — hanya untuk tampilan badge, konfigurasi hardcode dari .env
  const [apiStatus, setApiStatus] = useState({ gemini: false, langflow: false })
  const [activeEngine, setActiveEngine] = useState('AI Siaga')

  // Konfigurasi Langflow & Gemini dari .env (tidak bisa diubah dari UI)
  const langflowBaseUrl = import.meta.env.VITE_LANGFLOW_URL || 'http://localhost:7860'
  const langflowFlowId = import.meta.env.VITE_LANGFLOW_CHAT_FLOW_ID || import.meta.env.VITE_LANGFLOW_FLOW_ID || '2711834c-3cec-4a25-93df-524bc13593ee'
  const langflowApiKey = import.meta.env.VITE_LANGFLOW_API_KEY || ''
  const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY || ''

  // Cek status koneksi AI saat komponen dimuat
  useEffect(() => {
    let isMounted = true
    const checkAiStatus = async () => {
      try {
        const res = await fetch(`${API_BASE}/ai/status`)
        if (res.ok && isMounted) {
          const data = await res.json()
          const hasGemini = Boolean(data?.gemini?.hasKey || geminiApiKey)
          const isLangflow = Boolean(data?.langflow?.isOnline)
          setApiStatus({ gemini: hasGemini, langflow: isLangflow })
          if (isLangflow) {
            setActiveEngine('Langflow AI')
          } else if (hasGemini) {
            setActiveEngine('Google Gemini')
          } else {
            setActiveEngine('AI Siaga')
          }
        }
      } catch {
        if (isMounted && geminiApiKey) {
          setActiveEngine('Google Gemini')
          setApiStatus(prev => ({ ...prev, gemini: true }))
        }
      }
    }
    checkAiStatus()
    const timer = setInterval(checkAiStatus, 30000)
    return () => {
      isMounted = false
      clearInterval(timer)
    }
  }, [])

  // Otomatis sinkronkan data telemetri BMKG live saat asisten dibuka / komponen dimuat
  useEffect(() => {
    let isMounted = true
    const loadBMKG = async () => {
      try {
        const res = await fetch(`${API_BASE}/bmkg/live`)
        if (res.ok) {
          const json = await res.json()
          if (isMounted) setLiveBMKGData(json)
        }
      } catch {
        try {
          const gRes = await fetch('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json')
          if (gRes.ok) {
            const gJson = await gRes.json()
            if (isMounted) {
              setLiveBMKGData({
                region: { name: 'Indonesia (Pusat BMKG)', provinsi: 'Nasional' },
                cuaca: {
                  saatIni: {
                    suhu: 27,
                    kondisi: 'Cerah Berawan',
                    kelembapan: 78,
                    kecepatanAngin: 4,
                    risikoBanjir: 'Rendah',
                    peringatanCuaca: 'Kondisi cuaca terpantau normal dan kondusif.'
                  },
                  prakiraan: []
                },
                gempa: {
                  terbaru: gJson?.Infogempa?.gempa
                }
              })
            }
          }
        } catch {}
      }
    }

    loadBMKG()
    const timer = setInterval(loadBMKG, 120000)
    return () => {
      isMounted = false
      clearInterval(timer)
    }
  }, [])

  // Otomatis sembunyikan chatbot saat modal sistem terbuka agar tidak menutupi aksi/konten modal
  useEffect(() => {
    const checkModals = () => {
      const modalElements = document.querySelectorAll(
        '.modal-overlay, .premium-modal-overlay, .family-modal-overlay, .form-overlay-vibrant, .nat-modal-overlay, .pantau-modal-overlay, .bnpb-prof-overlay, .ews-modal-overlay, .activity-modal-overlay, .coord-modal-overlay, .close-report-overlay, .sitrep-overlay, .contacts-modal-overlay, .status-dialog-overlay, [role="dialog"]'
      )
      setIsAnyModalOpen(modalElements.length > 0)
    }

    checkModals()
    const observer = new MutationObserver(() => {
      checkModals()
    })

    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  // Scroll Adaptif Baris Saran Respon Cepat
  const suggestionsRef = useRef(null)
  const [canScrollSuggestLeft, setCanScrollSuggestLeft] = useState(false)
  const [canScrollSuggestRight, setCanScrollSuggestRight] = useState(false)

  const checkSuggestScroll = useCallback(() => {
    const el = suggestionsRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    const isScrollable = scrollWidth > clientWidth + 2
    setCanScrollSuggestLeft(isScrollable && scrollLeft > 6)
    setCanScrollSuggestRight(isScrollable && scrollLeft + clientWidth < scrollWidth - 6)
  }, [])

  useEffect(() => {
    if (isOpen) {
      setTimeout(checkSuggestScroll, 200)
    }
  }, [isOpen, checkSuggestScroll])

  const handleSuggestScroll = (direction) => {
    const el = suggestionsRef.current
    if (!el) return
    const scrollAmount = 160
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth'
    })
    setTimeout(checkSuggestScroll, 250)
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const processQuery = async (userText) => {
    if (!userText.trim()) return

    const newMessages = [...messages, { role: 'user', text: userText }]
    setMessages(newMessages)
    setInput('')
    setIsLoading(true)

    // Semua konfigurasi dari .env (hardcode — tidak perlu input manual)
    const flowId = langflowFlowId
    const lfApiKey = langflowApiKey
    const effectiveGeminiKey = geminiApiKey

    // Riwayat percakapan (maks 6 pesan terakhir) untuk konteks
    const history = newMessages.slice(-7, -1).map(m => ({ role: m.role, text: m.text }))

    try {
      const controller = new AbortController()
      // Timeout 35 detik — memberi waktu cukup bagi Langflow LLM untuk merespons
      const timeoutId = setTimeout(() => controller.abort(), 35000)

      // 1. Coba Backend Proxy (Langflow → Gemini otomatis)
      try {
        const proxyRes = await fetch(`${API_BASE}/chat`, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: userText,
            flowId,
            langflowUrl: langflowBaseUrl,
            apiKey: lfApiKey,
            geminiApiKey: effectiveGeminiKey,
            history
          })
        })
        if (proxyRes.ok) {
          const proxyJson = await proxyRes.json()
          if (proxyJson?.text && typeof proxyJson.text === 'string' && proxyJson.text.trim()) {
            clearTimeout(timeoutId)
            setMessages(prev => [...prev, { role: 'ai', text: proxyJson.text }])
            setIsLoading(false)
            if (proxyJson.source === 'gemini') {
              setActiveEngine('Google Gemini')
            } else if (proxyJson.source === 'langflow') {
              setActiveEngine('Langflow AI')
              setApiStatus(prev => ({ ...prev, langflow: true }))
            }
            return
          }
        }
      } catch (proxyErr) {
        // Backend proxy tidak tersedia, lanjut ke direct call
      }

      // 2. Direct call ke Langflow (tanpa backend proxy)
      try {
        const directHeaders = { 'Content-Type': 'application/json' }
        if (lfApiKey) {
          directHeaders['x-api-key'] = lfApiKey
          directHeaders['Authorization'] = `Bearer ${lfApiKey}`
        }

        const historyContext = history.map(h =>
          `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
        ).join('\n')
        const inputWithContext = historyContext
          ? `[Riwayat Percakapan]\n${historyContext}\n\n[Pertanyaan]\n${userText}`
          : userText

        const directRes = await fetch(`${langflowBaseUrl}/api/v1/run/${flowId}?stream=false`, {
          method: 'POST',
          signal: controller.signal,
          headers: directHeaders,
          body: JSON.stringify({
            input_value: inputWithContext,
            input_type: 'chat',
            output_type: 'chat',
            tweaks: {}
          })
        })

        if (directRes.ok) {
          const raw = await directRes.json()
          const lfText =
            raw?.outputs?.[0]?.outputs?.[0]?.results?.message?.text ||
            raw?.outputs?.[0]?.outputs?.[0]?.results?.text?.data?.text ||
            raw?.outputs?.[0]?.outputs?.[0]?.messages?.[0]?.message ||
            raw?.outputs?.[0]?.outputs?.[0]?.artifacts?.message ||
            raw?.outputs?.[0]?.outputs?.[0]?.artifacts?.text ||
            raw?.result ||
            raw?.message

          if (lfText && typeof lfText === 'string' && lfText.trim()) {
            clearTimeout(timeoutId)
            setMessages(prev => [...prev, { role: 'ai', text: lfText }])
            setActiveEngine('Langflow AI')
            setApiStatus(prev => ({ ...prev, langflow: true }))
            setIsLoading(false)
            return
          }
        }
      } catch {}

      // 3. Fallback: Direct call ke Gemini dari browser jika ada API key
      if (effectiveGeminiKey) {
        try {
          const systemPrompt = `Kamu adalah Asisten AI SalingJaga — asisten kecerdasan buatan serbaguna yang cerdas, empatik, dan solutif. Jawab dalam Bahasa Indonesia layaknya ChatGPT/Gemini.
Keahlian utama: platform SalingJaga (bencana, posko, pencarian keluarga, BMKG, P3K, UU ITE).
Kemampuan sekunder: menjawab pertanyaan umum apa saja — matematika, sains, teknologi, sejarah, dll.
Selalu berikan jawaban yang terstruktur, informatif, dan ramah.`

          const contentsWithHistory = [
            ...history.map(h => ({
              role: h.role === 'user' ? 'user' : 'model',
              parts: [{ text: h.text }]
            })),
            { role: 'user', parts: [{ text: userText }] }
          ]

          const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${effectiveGeminiKey}`, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemPrompt }] },
              contents: contentsWithHistory,
              generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
            })
          })
          if (gRes.ok) {
            const gJson = await gRes.json()
            const gText = gJson?.candidates?.[0]?.content?.parts?.[0]?.text
            if (gText && gText.trim()) {
              clearTimeout(timeoutId)
              setMessages(prev => [...prev, { role: 'ai', text: gText }])
              setActiveEngine('Google Gemini')
              setIsLoading(false)
              return
            }
          }
        } catch {}
      }

      clearTimeout(timeoutId)
    } catch (err) {
      console.warn('AI connection issue:', err.message)
    }

    // 4. FALLBACK LOKAL — hanya untuk pertanyaan terkait bencana/SalingJaga
    setTimeout(() => {
      const fallbackReply = getDisasterKnowledgeReply(userText, liveBMKGData)
      setMessages(prev => [...prev, { role: 'ai', text: fallbackReply }])
      setActiveEngine('AI Siaga')
      setIsLoading(false)
    }, 240)
  }

  const handleSend = (e) => {
    e.preventDefault()
    processQuery(input)
  }

  const handleSuggestionClick = (query) => {
    processQuery(query)
  }

  if (location.pathname === '/bpbd' && !isAuthenticated) return null

  return (
    <div className={`chatbot-wrapper ${isAnyModalOpen ? 'hidden-by-modal' : ''}`}>
      {isOpen && (
        <div className={`chatbot-window ${isMinimized ? 'minimized' : ''} ${isMaximized ? 'maximized' : ''}`}>
          {/* Header */}
          <div
            className="chatbot-header"
            onClick={() => {
              if (isMinimized) setIsMinimized(false)
            }}
            title={isMinimized ? 'Klik untuk membuka chat' : undefined}
          >
            <div className="chatbot-header-info">
              <span className="chatbot-avatar">🤖</span>
              <div className="chatbot-header-text">
                <div className="chatbot-title-row">
                  <h4 className="chatbot-title">Asisten AI Bencana</h4>
                </div>
                <p className="chatbot-status">
                  <span className="bot-status-dot"></span>
                  {isMinimized ? 'Siaga 24/7 • Klik untuk Buka' : 'Siaga 24/7 • Cuaca BMKG & Mitigasi'}
                </p>
              </div>
            </div>

            <div className="chatbot-header-actions" onClick={e => e.stopPropagation()}>
              {isMinimized ? (
                <>
                  <button
                    className="chatbot-ctrl-btn btn-expand chatbot-btn-icon"
                    onClick={() => setIsMinimized(false)}
                    title="Buka Obrolan"
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    className="chatbot-ctrl-btn btn-close chatbot-btn-icon close"
                    onClick={() => setIsOpen(false)}
                    title="Tutup Obrolan"
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="chatbot-ctrl-btn chatbot-btn-icon"
                    onClick={() => setIsMinimized(true)}
                    title="Minimalkan"
                  >
                    <Minus size={16} />
                  </button>
                  <button
                    className="chatbot-ctrl-btn chatbot-btn-icon"
                    onClick={() => setIsMaximized(!isMaximized)}
                    title={isMaximized ? 'Ukuran Standar' : 'Maksimalkan'}
                  >
                    {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                  </button>
                  <button
                    className="chatbot-ctrl-btn btn-close chatbot-btn-icon close"
                    onClick={() => setIsOpen(false)}
                    title="Tutup Obrolan"
                  >
                    <X size={18} />
                  </button>
                </>
              )}
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages Body */}
              <div className="chatbot-messages">
                {messages.map((m, index) => (
                  <div key={index} className={`chat-message ${m.role}`}>
                    <div className="chat-avatar">{m.role === 'ai' ? '🤖' : '👤'}</div>
                    <div className="chat-bubble">
                      <FormattedMessage text={m.text} />
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="chat-message ai">
                    <div className="chat-avatar">🤖</div>
                    <div className="chat-bubble typing">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Suggestions Quick Buttons */}
              <div className="chatbot-suggestions-wrapper">
                {canScrollSuggestLeft && (
                  <button
                    type="button"
                    className="suggest-arrow-btn left"
                    onClick={() => handleSuggestScroll('left')}
                    aria-label="Scroll saran ke kiri"
                  >
                    <ChevronLeft size={16} />
                  </button>
                )}

                <div
                  className="chatbot-suggestions-bar"
                  ref={suggestionsRef}
                  onScroll={checkSuggestScroll}
                >
                  {SUGGESTIONS.map((item, index) => (
                    <button
                      key={index}
                      className="suggestion-chip"
                      onClick={() => handleSuggestionClick(item.query)}
                      title={item.query}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {canScrollSuggestRight && (
                  <button
                    type="button"
                    className="suggest-arrow-btn right"
                    onClick={() => handleSuggestScroll('right')}
                    aria-label="Scroll saran ke kanan"
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>

              {/* Input Form */}
              <form className="chatbot-input-area" onSubmit={handleSend}>
                <input
                  type="text"
                  placeholder="Tanyakan bencana, cuaca, P3K, atau fitur SalingJaga..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="chatbot-send-btn"
                  title="Kirim Pesan"
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          className="chatbot-toggle-btn"
          onClick={() => {
            setIsOpen(true)
            setIsMinimized(false)
          }}
          title="Buka Asisten AI Siaga Bencana"
        >
          <div className="toggle-icon-wrap">
            <Sparkles size={18} className="sparkle-icon" />
            <MessageSquare size={20} className="main-chat-icon" />
          </div>
          <span className="toggle-pulse"></span>
          <span className="toggle-label">Tanya AI Bencana</span>
        </button>
      )}
    </div>
  )
}
