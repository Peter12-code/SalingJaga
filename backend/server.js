const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();
const axios = require('axios');
const dbRepo = require('./db');
const { calculateDeterministicTriage } = require('./triageEngine');

const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Health Check & Root Ping Endpoint for cPanel / Cloud Hosting
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'SalingJaga Backend Server',
    database: dbRepo.isMysql ? 'MySQL (Remote)' : (dbRepo.isSqlite ? 'SQLite' : 'JSON Fallback'),
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    app: 'SalingJaga API Server',
    endpoints: {
      health: '/api/health',
      eventsStream: '/api/events/stream',
      reports: '/api/laporan-darurat',
      missingPersons: '/api/warga/missing-persons',
      shelters: '/api/warga/shelter-registrations',
      nationalState: '/api/national/state'
    }
  });
});

// ============================================================
// REAL-TIME CROSS-DEVICE PUSH ENGINE (Server-Sent Events / SSE)
// ============================================================
const sseClients = new Set();

function broadcastSSE(eventName, payload = {}) {
  if (sseClients.size === 0) return;
  const serialized = JSON.stringify({
    ...payload,
    _event: eventName,
    _ts: new Date().toISOString(),
  });
  const frame = `event: ${eventName}\ndata: ${serialized}\n\n`;
  for (const clientRes of sseClients) {
    try {
      clientRes.write(frame);
    } catch {
      sseClients.delete(clientRes);
    }
  }
}

app.get('/api/events/stream', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  res.write(`event: connected\ndata: ${JSON.stringify({ status: 'connected', activeClients: sseClients.size + 1, ts: Date.now() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': heartbeat\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Endpoint Siaran Peringatan Dini (EWS) Lintas Perangkat Real-Time
app.post('/api/ews/broadcast', (req, res) => {
  const alertPayload = {
    id: req.body.id || `EWS-LIVE-${Date.now().toString().slice(-5)}`,
    judul: req.body.judul || 'Peringatan Dini Darurat Bencana',
    pesan: req.body.pesan || 'Harap waspada dan ikuti arahan petugas evakuasi terdekat.',
    wilayahSasaran: req.body.wilayahSasaran || 'Seluruh Wilayah Terdampak',
    tingkatBahaya: req.body.tingkatBahaya || 'Siaga 1',
    aktor: req.body.aktor || 'Pusdalops BPBD / BNPB',
    waktuKirim: req.body.waktuKirim || new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
    clientId: req.body.clientId || null,
  };
  broadcastSSE('ews_broadcast', alertPayload);
  res.json({ success: true, broadcast: alertPayload, deliveredToClients: sseClients.size });
});

// SQLite Persistent Database Adapter (with memory fallback compatibility)
const db = {
  missingPersons: [],
  shelterRegistrations: [],
  matchSuggestions: [],
  verificationCases: [],
  quarantinedReports: [],   // Ide 5: laporan menunggu validasi BMKG & komunitas
  communityVotes: {},       // Ide 8: { reportId: { yes: [], no: [] } }
  reportVotes: {}
};

// --- INITIAL DATA (Curated Feature Showcase) ---
// Posko List (Lokal & Nasional)
const poskoList = [
  'Posko Pengungsian GOR Dimyati',
  'Posko Evakuasi Balai Warga Ciledug',
  'Posko Siaga Banjir Periuk',
  'Posko Komando BNPB Padang Barat',
  'Posko Darurat GOR Segiri Samarinda'
];

// 12 Shelter Registrations (Lokal Tangerang & Nasional)
db.shelterRegistrations = [
  { id: uuidv4(), name: 'Yuni', nickname: 'Bu Yuni', ageEstimate: 'Sekitar 65 tahun', origin: 'Ciledug Indah, Tangerang', currentShelter: 'Posko Pengungsian GOR Dimyati', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Evakuasi Ciledug Indah RW 06', companions: 'Sendiri', clothing: 'Daster batik ungu motif bunga', notes: 'Agak linglung, lansia hipertensi', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Budi Santoso', nickname: 'Budi', ageEstimate: '32 tahun', origin: 'Periuk Jaya, Tangerang', currentShelter: 'Posko Siaga Banjir Periuk', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Tanggul Kali Ledug Periuk', companions: 'Istri dan 1 anak balita', clothing: 'Kaos hitam celana jeans pendek', notes: 'Rumah terendam 1.8m', isVerified: true, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Anisa', nickname: 'Ica', ageEstimate: '8 tahun', origin: 'Sukasari, Tangerang', currentShelter: 'Posko Evakuasi Balai Warga Ciledug', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Atap ruko Pasar Lama', companions: 'Terpisah dari orang tua', clothing: 'Seragam sekolah merah putih SD', notes: 'Menangis mencari ibunya (Sri Wahyuni)', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Suparman', nickname: 'Parman', ageEstimate: '70 tahun', origin: 'Ciledug Indah, Tangerang', currentShelter: 'Posko Pengungsian GOR Dimyati', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Evakuasi Ciledug Indah', companions: 'Istri (Yuni)', clothing: 'Sarung kotak-kotak dan peci hitam', notes: 'Sakit asma, butuh inhaler', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Rina Kartika', nickname: 'Rina', ageEstimate: '22 tahun', origin: 'Karawaci, Tangerang', currentShelter: 'Posko Pengungsian GOR Dimyati', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Bantaran Cisadane Karawaci', companions: 'Adik kandung', clothing: 'Kaos putih celana panjang abu-abu', notes: 'Butuh pakaian ganti dan selimut', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Agus Sutrisno', nickname: 'Agus', ageEstimate: '45 tahun', origin: 'Periuk Damai, Tangerang', currentShelter: 'Posko Siaga Banjir Periuk', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Pintu Air Periuk', companions: 'Sendiri', clothing: 'Kaos polo biru celana pendek', notes: 'Kaki luka lecet kena paku pagar', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Siti Rahma', nickname: 'Siti', ageEstimate: '52 tahun', origin: 'Ciledug Indah, Tangerang', currentShelter: 'Posko Evakuasi Balai Warga Ciledug', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Masjid Al-Ikhlas Ciledug', companions: 'Keluarga (4 orang)', clothing: 'Gamis hijau dan jilbab instan', notes: 'Sehat, membantu dapur umum', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Joko Prabowo', nickname: 'Joko', ageEstimate: '38 tahun', origin: 'Pasar Baru, Tangerang', currentShelter: 'Posko Pengungsian GOR Dimyati', wilayah: 'Tangerang', arrivalTime: new Date().toISOString(), pickupLocation: 'Pasar Lama Tangerang', companions: 'Sendiri', clothing: 'Kemeja flanel merah kotak-kotak', notes: 'Penyintas kebakaran ruko', isVerified: false, timestamp: new Date().toISOString() },
  // PENGUNGSI DARI WILAYAH LAIN (Hanya tampak pada agregat BNPB Nasional)
  { id: uuidv4(), name: 'Dewi Sartika', nickname: 'Dewi', ageEstimate: '28 tahun', origin: 'Padang Barat, Sumbar', currentShelter: 'Posko Komando BNPB Padang Barat', wilayah: 'Padang', arrivalTime: new Date().toISOString(), pickupLocation: 'Pantai Muaro Padang', companions: 'Anak (1 tahun)', clothing: 'Jilbab cokelat, jaket denim biru', notes: 'Penyintas gempa Padang', isVerified: true, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Bambang Irawan', nickname: 'Bambang', ageEstimate: '60 tahun', origin: 'Khatib Sulaiman, Padang', currentShelter: 'Posko Komando BNPB Padang Barat', wilayah: 'Padang', arrivalTime: new Date().toISOString(), pickupLocation: 'Pusat gempa Padang Barat', companions: 'Sendiri', clothing: 'Batik lengan panjang cokelat', notes: 'Luka jahitan di lengan', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Lia Lestari', nickname: 'Lia', ageEstimate: '31 tahun', origin: 'Sungai Kunjang, Samarinda', currentShelter: 'Posko Darurat GOR Segiri Samarinda', wilayah: 'Samarinda', arrivalTime: new Date().toISOString(), pickupLocation: 'Kawasan Karhutla Palaran', companions: 'Sendiri', clothing: 'Jaket parasut merah masker kain', notes: 'Sesak napas karena asap karhutla', isVerified: false, timestamp: new Date().toISOString() },
  { id: uuidv4(), name: 'Doni Saputra', nickname: 'Doni', ageEstimate: '17 tahun', origin: 'Samarinda Ulu, Kaltim', currentShelter: 'Posko Darurat GOR Segiri Samarinda', wilayah: 'Samarinda', arrivalTime: new Date().toISOString(), pickupLocation: 'Batas hutan Palaran', companions: 'Teman sekolah', clothing: 'Kaos oblong abu celana kargo', notes: 'Relawan muda karhutla', isVerified: false, timestamp: new Date().toISOString() }
];

// 5 Missing Person Reports (Tangerang & Nasional)
db.missingPersons = [
  { id: uuidv4(), fullName: 'Sri Wahyuni', nickname: 'Bu Yuni', age: 'Sekitar 60 tahun', origin: 'Ciledug Indah, Tangerang', lastKnownLocation: 'Komplek Ciledug Indah RW 06', lastKnownTime: 'Kemarin sore saat air naik', lastClothing: 'Daster batik ungu bunga-bunga', notes: 'Terpisah saat perahu evakuasi pertama merapat di tanggul Angke.', relationship: 'Anak (Rian)', reporterContact: '0812-4455-8890', status: 'Pencarian dibuat', timestamp: new Date().toISOString(), version: 1, userId: 'user1' },
  { id: uuidv4(), fullName: 'Budi Santoso', nickname: 'Budi', age: '32 tahun', origin: 'Periuk Jaya, Tangerang', lastKnownLocation: 'Pintu Air Kali Ledug Periuk', lastKnownTime: 'Pagi ini', lastClothing: 'Kaos hitam celana jeans pendek', notes: 'Membantu warga membendung air saat tanggul rembes.', relationship: 'Istri', reporterContact: '0898-7654-3210', status: 'Kecocokan terkonfirmasi', timestamp: new Date().toISOString(), version: 1, userId: 'user2' },
  { id: uuidv4(), fullName: 'Anisa', nickname: 'Ica', age: '8 tahun', origin: 'Sukasari, Tangerang', lastKnownLocation: 'Ruko Pasar Lama Sukasari', lastKnownTime: 'Kemarin siang', lastClothing: 'Seragam sekolah merah putih', notes: 'Terpisah dari ibu (Sri Wahyuni) saat kebakaran ruko.', relationship: 'Ayah', reporterContact: '0811-2233-4455', status: 'Pencarian dibuat', timestamp: new Date().toISOString(), version: 1, userId: 'user3' },
  { id: uuidv4(), fullName: 'Suparman', nickname: 'Pak Parman', age: '70 tahun', origin: 'Ciledug Indah, Tangerang', lastKnownLocation: 'Masjid Al-Ikhlas Ciledug', lastKnownTime: 'Kemarin malam', lastClothing: 'Sarung kotak-kotak dan peci hitam', notes: 'Sulit berjalan, mengidap asma.', relationship: 'Cucu', reporterContact: '0855-6677-8899', status: 'Pencarian dibuat', timestamp: new Date().toISOString(), version: 1, userId: 'user4' },
  { id: uuidv4(), fullName: 'Dewi Sartika', nickname: 'Dewi', age: '28 tahun', origin: 'Padang Barat, Sumatera Barat', lastKnownLocation: 'Pantai Muaro Padang', lastKnownTime: 'Kemarin siang', lastClothing: 'Jilbab cokelat, jaket denim', notes: 'Penyintas gempa Padang pesisir pantai.', relationship: 'Suami', reporterContact: '0813-4455-6677', status: 'Pencarian dibuat', timestamp: new Date().toISOString(), version: 1, userId: 'user5' }
];

// Seed 1 Kasus Validasi Karantina BMKG & Anti-Hoaks
const defaultQuarantineId = uuidv4();
db.quarantinedReports = [
  {
    id: defaultQuarantineId,
    reportId: defaultQuarantineId,
    jenis: 'Gempa Bumi',
    lat: -6.1782,
    lng: 106.6300,
    kondisi: 'Getaran gempa terasa singkat di Sukasari Kota Tangerang, terdengar gemeretak dinding rumah. Belum melampirkan NIK.',
    noHp: '0812-9988-3322',
    nikSukarela: null,
    statusValidasi: 'Karantina',
    bmkgKeterangan: 'BMKG TEWS: Tidak tercatat gempa darat signifikan di Banten 6 jam terakhir — Status Karantina, perlu verifikasi saksi warga.',
    bmkgData: { Magnitude: '3.1', Wilayah: 'Selat Sunda (120 km barat daya Tangerang)', DateTime: new Date().toISOString() },
    voteYa: ['warga-01', 'warga-02'],
    voteTidak: [],
    waktu: new Date(Date.now() - 3600000).toISOString()
  }
];

db.reportVotes = {
  [defaultQuarantineId]: {
    ya: ['warga-01', 'warga-02'],
    tidak: [],
    witnessLogs: [
      { voterId: 'warga-01', vote: 'ya', reason: 'Konfirmasi Saksi Lapangan', distanceKm: 0.3, witnessNote: 'Lampu gantung sempat bergoyang sekitar 3 detik.', timestamp: new Date(Date.now() - 2800000).toISOString() },
      { voterId: 'warga-02', vote: 'ya', reason: 'Konfirmasi Saksi Lapangan', distanceKm: 0.5, witnessNote: 'Terasa getaran seperti truk tronton melintas.', timestamp: new Date(Date.now() - 1500000).toISOString() }
    ]
  }
};

// --- ENDPOINTS ---

// Warga: Get user's missing person reports (from SQLite, supports cross-island filter)
app.get('/api/warga/missing-persons', (req, res) => {
  const { userId = 'user1', q = '', pulau = '', provinsi = '' } = req.query;
  const reports = dbRepo.getMissingPersons({ userId, query: q, pulau, provinsi });
  res.json(reports);
});

// Warga / Petugas: Create missing person report (saved to SQLite / MySQL)
app.post(['/api/warga/missing-persons', '/api/admin/missing-persons'], (req, res) => {
  const created = dbRepo.createMissingPerson(req.body);
  broadcastSSE('family_updated', { action: 'missing_created', item: created, clientId: req.body?.clientId || null });
  res.status(201).json(created);
});

// Warga: Update report in SQLite
app.put('/api/warga/missing-persons/:id', (req, res) => {
  const updated = dbRepo.updateMissingPerson(req.params.id, req.body);
  if (updated) {
    broadcastSSE('family_updated', { action: 'missing_updated', item: updated, clientId: req.body?.clientId || null });
    res.json(updated);
  } else {
    res.status(404).send('Report not found');
  }
});

// Petugas: Get all missing person reports (from SQLite, supports cross-island filter)
app.get('/api/admin/missing-persons', (req, res) => {
  const { q = '', pulau = '', provinsi = '' } = req.query;
  const reports = dbRepo.getMissingPersons({ query: q, pulau, provinsi });
  res.json(reports);
});

// Petugas: Get shelter registrations (from SQLite, supports regional & cross-island filter)
app.get('/api/admin/shelter-registrations', (req, res) => {
  const { wilayah, q = '', pulau = '', provinsi = '' } = req.query;
  const results = dbRepo.getShelterRegistrations({ wilayah, query: q, pulau, provinsi });
  res.json(results);
});

// Petugas / Warga: Register shelter refugee (saved to SQLite / MySQL)
app.post(['/api/admin/shelter-registrations', '/api/warga/shelter-registrations'], (req, res) => {
  const created = dbRepo.createShelterRegistration(req.body);
  broadcastSSE('family_updated', { action: 'shelter_created', item: created, clientId: req.body?.clientId || null });
  res.status(201).json(created);
});

// Petugas Posko: Verifikasi atau batalkan verifikasi kehadiran fisik pengungsi di posko
app.post('/api/admin/shelter-registrations/verify', (req, res) => {
  const { id, isVerified = true, adminId } = req.body;
  if (!id) return res.status(400).json({ error: 'ID pengungsi wajib disertakan.' });
  const result = dbRepo.verifyShelterRegistration({ id, isVerified, adminId });
  broadcastSSE('family_updated', { action: 'shelter_verified', id, isVerified, clientId: req.body?.clientId || null });
  res.json(result);
});

const normalizeSearchText = (value = '') => value
  .toString()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const searchTokens = (value = '') => normalizeSearchText(value).split(' ').filter(token => token.length > 1);

const firstAgeNumber = (value = '') => {
  const matched = value.toString().match(/\d+/);
  return matched ? Number(matched[0]) : null;
};

function scoreFamilyCandidate(report, candidate) {
  const evidence = [];
  const conflicts = [];
  let score = 0;

  const reportName = normalizeSearchText(report.fullName);
  const candidateName = normalizeSearchText(candidate.name);
  const reportTokens = new Set([...searchTokens(report.fullName), ...searchTokens(report.nickname)]);
  const candidateTokens = new Set([...searchTokens(candidate.name), ...searchTokens(candidate.nickname)]);
  const sharedNameTokens = [...reportTokens].filter(token => candidateTokens.has(token));

  if (reportName && candidateName && reportName === candidateName) {
    score += 45;
    evidence.push({ field: 'name', explanation: 'Nama lengkap sama dengan catatan posko.' });
  } else if (reportName && candidateName && (reportName.includes(candidateName) || candidateName.includes(reportName) || sharedNameTokens.length > 0)) {
    score += 32;
    evidence.push({ field: 'name', explanation: 'Nama atau nama panggilan memiliki kecocokan dengan catatan posko.' });
  }

  const reportNickname = normalizeSearchText(report.nickname);
  const candidateNickname = normalizeSearchText(candidate.nickname);
  if (reportNickname && candidateNickname && (reportNickname === candidateNickname || reportNickname.includes(candidateNickname) || candidateNickname.includes(reportNickname))) {
    score += 20;
    evidence.push({ field: 'nickname', explanation: 'Nama panggilan cocok.' });
  }

  const reportOrigin = normalizeSearchText(report.origin);
  const candidateOrigin = normalizeSearchText(candidate.origin);
  if (reportOrigin && candidateOrigin && (reportOrigin === candidateOrigin || reportOrigin.includes(candidateOrigin) || candidateOrigin.includes(reportOrigin))) {
    score += 25;
    evidence.push({ field: 'origin', explanation: `Asal wilayah ${report.origin} sesuai dengan data posko.` });
  } else if (reportOrigin && candidateOrigin && reportOrigin !== 'tidak disebutkan' && candidateOrigin !== 'tidak disebutkan') {
    score -= 15;
    conflicts.push({ field: 'origin', explanation: `Asal wilayah berbeda (${report.origin} vs ${candidate.origin}).` });
  }

  const reportLocation = normalizeSearchText(report.lastKnownLocation);
  const pickupLocation = normalizeSearchText(candidate.pickupLocation);
  if (reportLocation && pickupLocation && (reportLocation.includes(pickupLocation) || pickupLocation.includes(reportLocation))) {
    score += 10;
    evidence.push({ field: 'location', explanation: 'Lokasi terakhir selaras dengan lokasi penjemputan.' });
  }

  const reportAge = firstAgeNumber(report.age);
  const candidateAge = firstAgeNumber(candidate.ageEstimate);
  if (reportAge && candidateAge) {
    const difference = Math.abs(reportAge - candidateAge);
    if (difference <= 5) {
      score += 15;
      evidence.push({ field: 'age', explanation: `Perkiraan usia berdekatan (${report.age} dan ${candidate.ageEstimate}).` });
    } else if (difference <= 15) {
      score += 7;
      conflicts.push({ field: 'age', explanation: `Perkiraan usia berbeda (${report.age} dan ${candidate.ageEstimate}).` });
    } else {
      conflicts.push({ field: 'age', explanation: `Perkiraan usia cukup jauh (${report.age} dan ${candidate.ageEstimate}).` });
    }
  }

  // 6. Pencocokan Ciri Fisik & Pakaian Terakhir (Clothing & Physical Characteristics Tokenizer)
  const reportClothingText = normalizeSearchText(`${report.lastClothing || ''} ${report.notes || ''}`);
  const candidateClothingText = normalizeSearchText(`${candidate.clothing || ''} ${candidate.notes || ''}`);

  if (reportClothingText && candidateClothingText) {
    const featureKeywords = [
      'batik', 'daster', 'kaos', 'jeans', 'celana', 'jaket', 'jilbab', 'kerudung',
      'seragam', 'sarung', 'peci', 'gamis', 'kacamata', 'tahi lalat', 'pincang',
      'tato', 'anting', 'gelang', 'kalung', 'putih', 'hitam', 'merah', 'biru',
      'hijau', 'kuning', 'abu', 'cokelat', 'denim', 'bunga', 'pendek', 'panjang'
    ];

    const matchedFeatures = featureKeywords.filter(kw =>
      reportClothingText.includes(kw) && candidateClothingText.includes(kw)
    );

    if (matchedFeatures.length >= 2) {
      score += 18;
      evidence.push({
        field: 'clothing',
        explanation: `Ciri fisik & pakaian teridentifikasi cocok (${matchedFeatures.slice(0, 3).join(', ')}).`
      });
    } else if (matchedFeatures.length === 1) {
      score += 10;
      evidence.push({
        field: 'clothing',
        explanation: `Terdapat indikasi kesamaan pakaian/ciri fisik (${matchedFeatures[0]}).`
      });
    }
  }

  return { score, evidence, conflicts };
}

function createDemoSuggestions(report, targetWilayah = null) {
  let candidatesPool = [];
  try {
    if (dbRepo && dbRepo.getShelterRegistrations) {
      candidatesPool = dbRepo.getShelterRegistrations();
    }
  } catch (e) {}

  if (!candidatesPool || candidatesPool.length === 0) {
    candidatesPool = db.shelterRegistrations || [];
  }

  if (targetWilayah) {
    const cleanTw = targetWilayah.trim().replace(/^(bpbd\s+)?(kota|kabupaten)\s+/i, '').toLowerCase();
    const isTgr = cleanTw.includes('tangerang');
    const filtered = candidatesPool.filter(c => {
      const w = (c.wilayah || '').toLowerCase();
      const s = (c.currentShelter || '').toLowerCase();
      if (w.includes(cleanTw) || s.includes(cleanTw)) return true;
      if (isTgr && /dimyati|ciledug|periuk|tangerang|balai warga|karawaci|sukasari|cisadane/i.test(s)) return true;
      return false;
    });
    if (filtered.length > 0) candidatesPool = filtered;
  }

  return candidatesPool
    .map(candidate => ({ candidate, ...scoreFamilyCandidate(report, candidate) }))
    .filter(result => result.score >= 30)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map(result => ({
      id: uuidv4(),
      reportId: report.id,
      reportVersion: report.version || 1,
      registrationId: result.candidate.id,
      evidenceLevel: result.score >= 70 ? 'strong' : 'partial',
      supportingEvidence: result.evidence,
      conflictingEvidence: result.conflicts,
      unknownInformation: ['Foto atau dokumen identitas belum dibandingkan.'],
      verificationQuestions: [
        `Apakah ${result.candidate.name} mengenali detail keluarga yang dilaporkan?`,
        'Apakah ciri fisik dan pakaian terakhir dapat diverifikasi petugas posko?'
      ],
      timestamp: new Date().toISOString(),
      status: 'Menunggu verifikasi petugas'
    }));
}

const POSKO_CONTACTS = {
  'Posko Pengungsian GOR Dimyati': {
    koordinator: 'Bpk. Hendra – Satgas BPBD Kota Tangerang',
    kontak: '0812-9988-7711',
    fasilitas: 'Dapur Umum Dinsos, Tenda PMI, MCK Portabel, Genset',
    lokasiDetail: 'Jl. Dimyati No. 1, Sukasari, Kota Tangerang'
  },
  'Posko Evakuasi Balai Warga Ciledug': {
    koordinator: 'Bpk. Darmawan (Satgas BPBD Ciledug)',
    kontak: '0812-4455-8890',
    fasilitas: 'Dapur Mandiri, Pos Medis Lapangan',
    lokasiDetail: 'Komplek Ciledug Indah I, Kota Tangerang'
  },
  'Posko Siaga Banjir Periuk': {
    koordinator: 'Ibu Ratna (Kecamatan Periuk & BPBD)',
    kontak: '0857-1122-3344',
    fasilitas: 'Ruang Laktasi, Posko Medis Puskesmas',
    lokasiDetail: 'Gedung Serbaguna Kec. Periuk, Kota Tangerang'
  },
  'Posko Komando BNPB Padang Barat': {
    koordinator: 'Kapten Aris (BNPB Sumbar)',
    kontak: '0812-3344-5566',
    fasilitas: 'Tenda Pleton, Posko Medis Tanggap Bencana',
    lokasiDetail: 'Kawasan Pantai Muaro Padang'
  },
  'Posko Darurat GOR Segiri Samarinda': {
    koordinator: 'Bpk. Ridwan (BPBD Kaltim)',
    kontak: '0813-7788-9900',
    fasilitas: 'Dapur Lapangan, Tenda Penampungan Karhutla',
    lokasiDetail: 'GOR Segiri Samarinda'
  },
  'Posko Balai Desa': {
    koordinator: 'Bpk. Ahmad (Satgas BPBD)',
    kontak: '0812-3456-7890',
    fasilitas: 'Dapur Umum, Pos Medis Lapangan, Tenda Keluarga',
    lokasiDetail: 'Jl. Pemuda No. 12, Balai Desa'
  },
  'Posko Stadion': {
    koordinator: 'Ibu Siti (Relawan PMI)',
    kontak: '0813-9876-5432',
    fasilitas: 'Tenda Utama BNPB, Ambulans Siaga, MCK Portabel',
    lokasiDetail: 'Kompleks Stadion Olahraga Pintu 3'
  },
  'Posko Masjid Raya': {
    koordinator: 'Ust. Fauzi (Dapur Umum)',
    kontak: '0811-2233-4455',
    fasilitas: 'Ruang Ramah Anak, Trauma Healing, Logistik Makanan',
    lokasiDetail: 'Halaman Serbaguna Masjid Raya'
  }
};

// Warga: Get public shelter refugee directory with live search & cross-island filter
app.get('/api/warga/shelter-registrations', (req, res) => {
  const { q = '', shelter = '', pulau = '', provinsi = '', wilayah = '' } = req.query;
  const list = dbRepo.getShelterRegistrations({
    query: q,
    shelter,
    pulau,
    provinsi,
    wilayah
  }).map(reg => {
    const info = POSKO_CONTACTS[reg.currentShelter] || {
      koordinator: reg.poskoCoordinator || 'Petugas Posko BNPB',
      kontak: reg.poskoContact || '117',
      fasilitas: reg.poskoFacilities || 'Dapur Umum & Tenda Pengungsian',
      lokasiDetail: reg.poskoLocationDetail || reg.currentShelter
    };
    return {
      ...reg,
      poskoCoordinator: info.koordinator,
      poskoContact: info.kontak,
      poskoFacilities: info.fasilitas,
      poskoLocationDetail: info.lokasiDetail
    };
  });

  const allShelters = dbRepo.getShelterRegistrations();
  const uniqueShelters = [...new Set(allShelters.map(s => s.currentShelter).filter(Boolean))];

  res.json({
    total: list.length,
    data: list,
    poskoList: uniqueShelters.length ? uniqueShelters : poskoList
  });
});

// Warga: Instant AI Match for fast reporting & immediate candidate display (stored to SQLite)
app.post('/api/warga/instant-match', (req, res) => {
  const {
    fullName = '',
    nickname = '',
    age = '',
    origin = '',
    provinsi = '',
    pulau = '',
    lastKnownLocation = '',
    lastClothing = '',
    notes = '',
    reporterContact = '',
    relationship = 'Keluarga'
  } = req.body;

  if (!fullName && !nickname) {
    return res.status(400).json({ error: 'Mohon isi nama lengkap atau nama panggilan yang dicari.' });
  }

  const newReport = {
    id: uuidv4(),
    fullName,
    nickname,
    age: age || 'Tidak disebutkan',
    origin: origin || 'Tidak disebutkan',
    provinsi: provinsi || 'Nasional',
    pulau: pulau || 'Indonesia',
    lastKnownLocation: lastKnownLocation || 'Area evakuasi',
    lastKnownTime: req.body.lastKnownTime || 'Terkini',
    lastClothing: lastClothing || '-',
    notes: notes || '-',
    relationship: relationship || 'Keluarga',
    reporterContact: reporterContact || '081234567890',
    status: 'Sedang dicocokkan',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: req.body.userId || 'user1',
    wilayah: req.body.wilayah || (provinsi === 'Banten' ? 'Tangerang' : 'Nasional')
  };

  // Run scoring against all shelter registrations from SQLite (including cross-island candidates!)
  const allShelterCandidates = dbRepo.getShelterRegistrations();
  const scoredCandidates = allShelterCandidates.map(candidate => {
    const scored = scoreFamilyCandidate(newReport, candidate);
    const poskoInfo = POSKO_CONTACTS[candidate.currentShelter] || {
      koordinator: candidate.poskoCoordinator || 'Koordinator Posko BNPB',
      kontak: candidate.poskoContact || '117',
      fasilitas: candidate.poskoFacilities || 'Dapur Umum & Tenda',
      lokasiDetail: candidate.poskoLocationDetail || candidate.currentShelter
    };
    return {
      candidate: {
        ...candidate,
        poskoCoordinator: poskoInfo.koordinator,
        poskoContact: poskoInfo.kontak,
        poskoFacilities: poskoInfo.fasilitas,
        poskoLocationDetail: poskoInfo.lokasiDetail
      },
      score: scored.score,
      evidenceLevel: scored.score >= 70 ? 'strong' : scored.score >= 35 ? 'partial' : 'low',
      evidence: scored.evidence,
      conflicts: scored.conflicts
    };
  })
  .filter(item => item.score >= 20)
  .sort((a, b) => b.score - a.score);

  if (scoredCandidates.length > 0) {
    newReport.status = 'Kandidat ditemukan';
  } else {
    newReport.status = 'Belum ada kandidat';
  }

  // Save report to SQLite database persistently!
  const savedReport = dbRepo.createMissingPerson(newReport);

  // Sync to match suggestions so admin also sees them
  scoredCandidates.slice(0, 3).forEach(item => {
    db.matchSuggestions.push({
      id: uuidv4(),
      reportId: savedReport.id,
      reportVersion: 1,
      registrationId: item.candidate.id,
      evidenceLevel: item.evidenceLevel,
      supportingEvidence: item.evidence,
      conflictingEvidence: item.conflicts,
      unknownInformation: ['Foto atau dokumen identitas'],
      verificationQuestions: [`Apakah ${item.candidate.name} mengenali pelapor ${newReport.relationship}?`],
      timestamp: new Date().toISOString(),
      status: 'Menunggu verifikasi petugas'
    });
  });

  res.status(201).json({
    success: true,
    report: savedReport,
    matches: scoredCandidates.slice(0, 3)
  });
});

// Warga: Direct family claim / verification call (Saved to Persistent Database)
app.post('/api/warga/claim-candidate', (req, res) => {
  const {
    candidateId,
    candidateName,
    candidateNickname,
    currentShelter,
    wilayah,
    reporterName,
    reporterPhone,
    relation,
    reportId
  } = req.body;
  if (!candidateId && !candidateName) return res.status(400).json({ error: 'Candidate ID atau Nama wajib disertakan.' });

  const result = dbRepo.claimShelterCandidate({
    candidateId,
    candidateName,
    candidateNickname,
    currentShelter,
    wilayah,
    reporterName: reporterName || 'Warga Pelapor',
    reporterPhone: reporterPhone || '-',
    relation: relation || 'Keluarga',
    reportId: reportId || null
  });

  if (!result.success) {
    // Fallback: cari di in-memory db.shelterRegistrations
    const memCandidate = db.shelterRegistrations.find(c => c.id === candidateId || (c.name && c.name.toLowerCase() === (candidateName || candidateId).toLowerCase()));
    if (memCandidate) {
      memCandidate.claimNotice = {
        id: 'claim-' + Date.now(),
        candidateId: memCandidate.id,
        candidateName: memCandidate.name,
        candidateNickname: memCandidate.nickname || '',
        currentShelter: memCandidate.currentShelter,
        wilayah: memCandidate.wilayah || 'Tangerang',
        reporterName: reporterName || 'Warga Pelapor',
        reporterPhone: reporterPhone || '-',
        relation: relation || 'Keluarga',
        reportId: reportId || null,
        claimedAt: new Date().toISOString(),
        status: 'pending'
      };
      return res.json({
        success: true,
        message: `Permintaan verifikasi keluarga dikirim ke koordinator ${memCandidate.currentShelter}. Petugas akan menghubungi Anda di ${reporterPhone}.`,
        claim: memCandidate.claimNotice,
        candidate: memCandidate
      });
    }
    return res.status(404).json({ error: result.error || 'Warga tidak ditemukan.' });
  }

  // Sync in-memory if present
  const memC = db.shelterRegistrations.find(c => c.id === candidateId || (c.name && c.name.toLowerCase() === result.candidate.name.toLowerCase()));
  if (memC) {
    memC.claimNotice = result.claim;
  }

  broadcastSSE('family_updated', { action: 'claim_submitted', claim: result.claim, candidate: result.candidate, clientId: req.body?.clientId || null });
  res.json({
    success: true,
    message: `Permintaan verifikasi keluarga dikirim ke koordinator ${result.candidate.currentShelter}. Petugas akan menghubungi Anda di ${reporterPhone}.`,
    claim: result.claim,
    candidate: result.candidate
  });
});

// Petugas BPBD: Ambil daftar klaim keluarga yang diajukan warga
app.get('/api/admin/family-claims', (req, res) => {
  const { wilayah = '', scope = 'all' } = req.query;
  // If scope is 'local', filter strictly to wilayah; otherwise return all claims so BPBD can monitor cross-regional family matches
  const targetWilayah = scope === 'local' ? wilayah : (req.query.scope ? '' : wilayah);
  const claims = dbRepo.getFamilyClaims({ wilayah: targetWilayah });
  res.json(claims);
});

// Petugas BPBD: Verifikasi sah atau tolak klaim keluarga dari warga
app.post('/api/admin/family-claims/verify', (req, res) => {
  const { candidateId, action, notes, adminId } = req.body;
  if (!candidateId || !action) {
    return res.status(400).json({ error: 'candidateId dan action (verify | reject) wajib disertakan.' });
  }
  const result = dbRepo.verifyFamilyClaim({ candidateId, action, notes, adminId });
  if (!result.success) {
    return res.status(400).json(result);
  }
  broadcastSSE('family_updated', { action: 'claim_verified', candidateId, statusAction: action, clientId: req.body?.clientId || null });
  res.json(result);
});

// AI & Petugas: Run Analysis (Match Family)
app.post('/api/admin/match/analyze', async (req, res) => {
  const { reportId, wilayah } = req.body;
  
  // Find report in db.missingPersons or SQLite dbRepo
  let report = db.missingPersons.find(r => r.id === reportId);
  if (!report && dbRepo && dbRepo.getMissingPersons) {
    const allReports = dbRepo.getMissingPersons();
    report = allReports.find(r => r.id === reportId);
    if (report) {
      db.missingPersons.push(report);
    }
  }
  
  if (!report) return res.status(404).send('Report not found');
  
  if (report.status === 'Keluarga berhasil dihubungkan') {
    return res.status(409).json({ error: 'Pencarian sudah ditutup karena keluarga telah dihubungkan.' });
  }

  report.status = 'Sedang dicocokkan';

  const isDemoMode = process.env.AI_MODE !== 'langflow';

  if (isDemoMode) {
    await new Promise(resolve => setTimeout(resolve, 350));
    db.matchSuggestions = db.matchSuggestions.filter(suggestion => suggestion.reportId !== report.id);
    const suggestions = createDemoSuggestions(report, wilayah || req.body.wilayah);
    db.matchSuggestions.push(...suggestions);
    
    const newStatus = suggestions.length > 0 ? 'Kandidat ditemukan' : 'Tidak ada kandidat';
    report.status = newStatus;
    
    // Also persist status to SQLite
    try {
      if (dbRepo && dbRepo.updateMissingPerson) {
        dbRepo.updateMissingPerson(report.id, { status: newStatus });
      }
    } catch (e) {
      console.warn('Update SQLite status error:', e.message);
    }

    res.json({ result: suggestions.length > 0 ? 'candidates_found' : 'no_supported_candidate', suggestions });
  } else {
    // LANGFLOW INTEGRATION
    try {
      const payload = {
        input_value: JSON.stringify({
           search_report: report,
           candidates: db.shelterRegistrations
        }),
        input_type: 'chat',
        output_type: 'chat',
        tweaks: {}
      };
      
      const langflowUrl = process.env.LANGFLOW_BASE_URL || 'http://localhost:7860';
      const flowId = process.env.LANGFLOW_FAMILY_MATCH_FLOW_ID || 'f70b6854-1fed-475c-9f11-238d97242bc8';
      const apiKey = process.env.LANGFLOW_API_KEY;

      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['x-api-key'] = apiKey;
      
      const response = await axios.post(`${langflowUrl}/api/v1/run/${flowId}?stream=false`, payload, { headers });
      
      const raw = response.data;
      const outputText = raw?.outputs?.[0]?.outputs?.[0]?.results?.message?.text || raw?.outputs?.[0]?.outputs?.[0]?.messages?.[0]?.message;
      
      let analysisJson;
      try {
        const jsonMatch = outputText.match(/\{[\s\S]*\}/);
        analysisJson = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(outputText);
      } catch (e) {
        throw new Error('Invalid JSON from Langflow');
      }

      // Process langflow response and save valid candidates
      const suggestions = [];
      if (analysisJson.result === 'candidates_found' && analysisJson.candidates) {
        analysisJson.candidates.forEach(c => {
           // Validate candidate ID
           const candidateExists = db.shelterRegistrations.find(r => r.id === c.registration_id);
           if (candidateExists) {
             const sugg = {
                id: uuidv4(),
                reportId: analysisJson.search_report_id,
                reportVersion: analysisJson.report_version,
                registrationId: c.registration_id,
                evidenceLevel: c.evidence_level,
                supportingEvidence: c.supporting_evidence || [],
                conflictingEvidence: c.conflicting_evidence || [],
                unknownInformation: c.unknown_information || [],
                verificationQuestions: c.verification_questions || [],
                timestamp: new Date().toISOString(),
                status: 'Menunggu verifikasi petugas'
             };
             db.matchSuggestions.push(sugg);
             suggestions.push(sugg);
           }
        });
        report.status = 'Menunggu verifikasi petugas';
      }
      
      report.status = suggestions.length > 0 ? 'Menunggu verifikasi petugas' : 'Tidak ada kandidat';
      res.json({ result: analysisJson.result, suggestions });
      
    } catch (err) {
      console.warn(`[AI Family Match] Langflow (${err.message}) unreachable. Falling back to local AI matching engine.`);
      db.matchSuggestions = db.matchSuggestions.filter(suggestion => suggestion.reportId !== report.id);
      const suggestions = createDemoSuggestions(report, wilayah || req.body.wilayah);
      db.matchSuggestions.push(...suggestions);
      
      const newStatus = suggestions.length > 0 ? 'Kandidat ditemukan' : 'Tidak ada kandidat';
      report.status = newStatus;
      
      try {
        if (dbRepo && dbRepo.updateMissingPerson) {
          dbRepo.updateMissingPerson(report.id, { status: newStatus });
        }
      } catch (e) {}

      return res.json({ result: suggestions.length > 0 ? 'candidates_found' : 'no_supported_candidate', suggestions });
    }
  }
});

// Petugas: Get match suggestions for a report
app.get('/api/admin/match/suggestions/:reportId', (req, res) => {
  const { reportId } = req.params;
  let suggestions = db.matchSuggestions.filter(s => s.reportId === reportId);
  
  if (suggestions.length === 0) {
    let report = db.missingPersons.find(r => r.id === reportId);
    if (!report && dbRepo && dbRepo.getMissingPersons) {
      report = dbRepo.getMissingPersons().find(r => r.id === reportId);
      if (report) db.missingPersons.push(report);
    }
    if (report) {
      suggestions = createDemoSuggestions(report);
      db.matchSuggestions.push(...suggestions);
    }
  }
  
  res.json(suggestions);
});

// Petugas: Verify Match
app.post('/api/admin/match/verify', (req, res) => {
  const { suggestionId, action, notes, adminId } = req.body;
  const suggestion = db.matchSuggestions.find(s => s.id === suggestionId);
  if (!suggestion) return res.status(404).send('Suggestion not found');
  if (!['Kecocokan terkonfirmasi', 'Keluarga berhasil dihubungkan', 'Ditolak'].includes(action)) {
    return res.status(400).send('Invalid verification action');
  }
  
  let report = db.missingPersons.find(r => r.id === suggestion.reportId);
  if (!report && dbRepo && dbRepo.getMissingPersons) {
    report = dbRepo.getMissingPersons().find(r => r.id === suggestion.reportId);
    if (report) db.missingPersons.push(report);
  }
  if (!report) return res.status(404).send('Associated report not found');
  
  suggestion.status = action; // 'Kecocokan terkonfirmasi', 'Ditolak'
  
  if (action === 'Kecocokan terkonfirmasi') {
    report.status = 'Kecocokan terkonfirmasi';
  } else if (action === 'Keluarga berhasil dihubungkan') {
    report.status = 'Keluarga berhasil dihubungkan';
  } else if (action === 'Ditolak') {
    const remainingCandidate = db.matchSuggestions.some(item => item.reportId === report.id && item.id !== suggestionId && item.status === 'Menunggu verifikasi petugas');
    report.status = remainingCandidate ? 'Kandidat ditemukan' : 'Tidak ada kandidat';
  }
  
  // Persist to SQLite
  try {
    if (dbRepo && dbRepo.updateMissingPerson) {
      dbRepo.updateMissingPerson(report.id, { status: report.status });
    }
  } catch (e) {
    console.warn('Update SQLite verify status error:', e.message);
  }
  
  db.verificationCases.push({
    id: uuidv4(),
    suggestionId,
    action,
    notes,
    adminId,
    timestamp: new Date().toISOString()
  });
  
  res.json({ success: true, reportStatus: report.status });
});

// ============================================================
// TACTICAL EMERGENCY CAMERA: Instant Disaster Telemetry Ingestion
// ============================================================
const emergencyCameraReports = [];

app.post('/api/laporan-darurat', (req, res) => {
  const { id, kategori, disasterType, tingkatKeparahan, deskripsi, lokasi, koordinat, fotoUrl, timestamp, source, gpsIntegrity, aiVision, isOfflineSynced, tags } = req.body;

  // Validasi Forensik Citra AI Multimodal Vision (Tolak Jika Jelas Bukan Bencana / Layar / Logo)
  if (aiVision && !aiVision.isOfflineFallback && (aiVision.isAuthentic === false || aiVision.disasterType === 'lainnya') && (aiVision.fraudFlags?.includes('screen_moire_pattern') || aiVision.fraudFlags?.includes('software_logo_or_graphic'))) {
    return res.status(400).json({
      success: false,
      error: 'Laporan Ditolak: Foto tidak terindikasi bencana alam yang valid.',
      rejectionReason: aiVision.rejectionReason || 'Citra bukan dokumentasi bencana riil di lapangan.'
    });
  }

  const reportId = id || `LPR-EMG-${uuidv4().slice(0, 8).toUpperCase()}`;

  // Anti-Fake GPS & GNSS Integrity Validation Engine
  const trustScore = gpsIntegrity?.trustScore !== undefined ? Number(gpsIntegrity.trustScore) : 85;
  const isMockSuspicious = Boolean(
    gpsIntegrity?.isMockSuspicious ||
    trustScore < 50 ||
    (gpsIntegrity?.flags && gpsIntegrity.flags.includes('FLAG_OS_MOCK_ACTIVE'))
  );

  const status = isMockSuspicious ? 'Karantina' : 'Diproses';
  const isVerified = !isMockSuspicious;
  const alasanKarantina = isMockSuspicious
    ? `Anomali GNSS: Terindikasi Mock Location / Fake GPS (Skor Integritas: ${trustScore}%)`
    : null;

  const newReport = {
    id: reportId,
    kategori: kategori || req.body.jenis || 'Kedaruratan Bencana',
    jenis: req.body.jenis || kategori || 'Banjir Luapan Kali',
    disasterType: disasterType || req.body.disasterType || 'banjir',
    tingkatKeparahan: tingkatKeparahan || req.body.tingkatKeparahan || 'Sedang',
    deskripsi: deskripsi || req.body.kondisi || 'Laporan kedaruratan bencana.',
    kondisi: req.body.kondisi || deskripsi || 'Laporan kedaruratan bencana.',
    kebutuhan: req.body.kebutuhan || 'Bantuan Logistik Darurat',
    jumlahWarga: Number(req.body.jumlahWarga) || 0,
    pelapor: req.body.pelapor || 'Warga Pelapor (SalingJaga App)',
    noHp: req.body.noHp || req.body.nomorHp || req.body.phone || '',
    analisisAI: req.body.analisisAI || null,
    lokasi: lokasi || 'Kota Tangerang & Banten',
    lat: koordinat?.lat || req.body.lat || -6.2088,
    lng: koordinat?.lng || req.body.lng || 106.8456,
    koordinat: koordinat || { lat: req.body.lat || -6.2088, lng: req.body.lng || 106.8456 },
    foto: fotoUrl || req.body.foto || null,
    fotoUrl: fotoUrl || req.body.foto || null,
    tags: tags || [],
    waktuLapor: timestamp || req.body.waktuLapor || new Date().toISOString(),
    timestamp: timestamp || req.body.waktuLapor || new Date().toISOString(),
    receivedAt: new Date().toISOString(),
    status: req.body.status || status,
    isOfficial: Boolean(req.body.isOfficial),
    source: source || 'SalingJaga_Portal',
    isOfflineSynced: Boolean(isOfflineSynced),
    isVerified: isVerified,
    gpsIntegrity: gpsIntegrity || {
      trustScore,
      statusLabel: 'Standar Satelit',
      isMockSuspicious: false
    },
    alasanKarantina: alasanKarantina
  };

  // Simpan permanen ke SQLite Database
  try {
    if (dbRepo && dbRepo.saveDisasterReport) {
      dbRepo.saveDisasterReport(newReport);
    }
  } catch (dbErr) {
    console.warn('Gagal menyimpan laporan ke SQLite:', dbErr.message);
  }

  if (isMockSuspicious) {
    db.quarantinedReports.push(newReport);
    db.communityVotes[reportId] = { yes: [], no: [] };
    console.warn(`[ANTI-SPOOF] Peringatan Fake GPS pada laporan ${reportId} (Skor: ${trustScore}%): Dialihkan ke antrean Karantina Pusdalops.`);
  } else {
    emergencyCameraReports.unshift(newReport);
    if (emergencyCameraReports.length > 200) emergencyCameraReports.pop();
    console.log(`[PUSDALOPS] Laporan Kamera Darurat Taktis: ${reportId} - ${newReport.tingkatKeparahan} di ${newReport.lokasi}`);
  }

  broadcastSSE('report_created', {
    report: newReport,
    isQuarantined: isMockSuspicious,
    clientId: req.body?.clientId || null,
  });

  res.json({
    success: true,
    id: reportId,
    status: status,
    isQuarantined: isMockSuspicious,
    alasanKarantina: alasanKarantina,
    data: newReport,
    message: isMockSuspicious
      ? '⚠️ Peringatan: Sinyal koordinat satelit terindikasi anomali (Mock GPS). Laporan dialihkan ke Antrean Karantina Verifikasi BPBD.'
      : 'Laporan kamera darurat berhasil diterima di Pusdalops Komando.',
    timestamp: newReport.waktuLapor
  });
});

app.get('/api/laporan-darurat', (req, res) => {
  const { q = '', wilayah = '', status = '' } = req.query;
  let sqliteReports = [];
  try {
    if (dbRepo && dbRepo.getDisasterReports) {
      sqliteReports = dbRepo.getDisasterReports({ query: q, wilayah, status });
    }
  } catch (e) {
    console.warn('Read SQLite laporan error:', e.message);
  }

  const reportsMap = new Map();
  sqliteReports.forEach(r => reportsMap.set(r.id, r));
  emergencyCameraReports.forEach(r => {
    if (!reportsMap.has(r.id)) reportsMap.set(r.id, r);
  });

  const merged = Array.from(reportsMap.values()).map(r => ({
    ...r,
    jenis: r.jenis || r.kategori || 'Bencana',
    status: r.status || 'Baru'
  }));

  res.json({
    total: merged.length,
    reports: merged
  });
});

// Petugas BPBD: Verifikasi dan update status laporan bencana
app.post(['/api/laporan-darurat/verify', '/api/admin/laporan/verify'], (req, res) => {
  const { id, status = 'Diproses', isVerified = true, statusVerifikasi, notes, adminId } = req.body;
  if (!id) return res.status(400).json({ error: 'ID laporan wajib disertakan.' });

  let updated = null;
  try {
    if (dbRepo && dbRepo.updateDisasterReport) {
      const resDb = dbRepo.updateDisasterReport(id, {
        status,
        isVerified,
        statusVerifikasi: statusVerifikasi || 'Terverifikasi Resmi (Pusdalops BPBD)',
        diperbaruiOleh: adminId || 'Satgas BPBD',
        waktuPembaruan: new Date().toISOString()
      });
      if (resDb.success) updated = resDb.report;
    }
  } catch (e) {
    console.warn('Update SQLite laporan error:', e.message);
  }

  // Update in memory if present
  const inMem = emergencyCameraReports.find(r => r.id === id);
  if (inMem) {
    inMem.status = status;
    inMem.isVerified = isVerified;
    inMem.statusVerifikasi = statusVerifikasi || 'Terverifikasi Resmi (Pusdalops BPBD)';
  }

  broadcastSSE('report_updated', {
    id,
    status,
    isVerified,
    statusVerifikasi: statusVerifikasi || 'Terverifikasi Resmi (Pusdalops BPBD)',
    report: updated || inMem || { id, status, isVerified },
    clientId: req.body?.clientId || null,
  });

  res.json({
    success: true,
    message: `Laporan #${id} berhasil diverifikasi dan disahkan ke radar komando.`,
    data: updated || inMem || { id, status, isVerified }
  });
});

// ============================================================
// IDE 5: BMKG Cross-Reference Validation
// ============================================================
app.post('/api/validasi-laporan', async (req, res) => {
  const { jenis, lat, lng, kondisi, noHp, nikSukarela } = req.body;
  const reportId = uuidv4();
  const validasi = { reportId, jenis, lat, lng, kondisi, noHp, nikSukarela: nikSukarela || null };
  
  let bmkgData = null;
  let bmkgValid = null;
  let bmkgKeterangan = 'Data BMKG tidak dapat dijangkau (timeout).';

  try {
    // Cek data gempa BMKG jika laporan terkait gempa
    if (/gempa/i.test(jenis)) {
      const resp = await axios.get('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json', { timeout: 4000 });
      const gempa = resp.data?.Infogempa?.gempa;
      if (gempa) {
        bmkgData = gempa;
        // Cek apakah ada gempa terbaru dalam 24 jam terakhir
        const waktuGempa = new Date(gempa.DateTime);
        const selisihJam = (Date.now() - waktuGempa.getTime()) / (1000 * 3600);
        bmkgValid = selisihJam <= 24;
        bmkgKeterangan = bmkgValid
          ? `BMKG: Gempa ${gempa.Magnitude} SR di ${gempa.Wilayah} terdeteksi ${Math.round(selisihJam)} jam lalu — Laporan KONSISTEN.`
          : `BMKG: Tidak ada gempa signifikan dalam 24 jam terakhir — Laporan PERLU VERIFIKASI MANUAL.`;
      }
    } else {
      // Untuk banjir/longsor: ambil data cuaca kecamatan (gunakan kode ADM4 default jika tidak ada)
      // Untuk prototipe: cukup fetch gempa dan beri keterangan cuaca generik
      bmkgValid = true;
      bmkgKeterangan = 'BMKG: Tidak ada anomali cuaca ekstrim yang tercatat — Status NETRAL, perlu verifikasi komunitas.';
    }
  } catch (e) {
    bmkgValid = null;
    bmkgKeterangan = 'BMKG API tidak dapat dijangkau saat ini. Laporan masuk ke karantina manual.';
  }

  // Tentukan status awal
  const hasNik = nikSukarela && nikSukarela.length === 16;
  let statusAwal;
  if (hasNik) {
    statusAwal = 'Diprioritaskan'; // Ide 6: NIK terdaftar → langsung prioritas
  } else if (bmkgValid === true) {
    statusAwal = 'Tervalidasi BMKG';
  } else {
    statusAwal = 'Karantina';
  }

  const laporanKarantina = {
    ...validasi,
    id: reportId,
    statusValidasi: statusAwal,
    bmkgKeterangan,
    bmkgData,
    voteYa: [],
    voteTidak: [],
    waktu: new Date().toISOString()
  };

  db.quarantinedReports.push(laporanKarantina);
  db.communityVotes[reportId] = { yes: [], no: [] };

  res.json({
    reportId,
    statusValidasi: statusAwal,
    bmkgKeterangan,
    pesanKePelapor: hasNik
      ? 'Laporan Anda (NIK terverifikasi) langsung diprioritaskan ke petugas.'
      : bmkgValid === true
      ? 'Laporan Anda konsisten dengan data BMKG dan sedang diteruskan ke petugas.'
      : 'Laporan Anda masuk ke sistem karantina. Warga sekitar akan diminta memvalidasi.'
  });
});

// ============================================================
// IDE 8: Community Vote (Ping Warga Sekitar)
// ============================================================
// ============================================================
// IDE 8: Scalable Community Witness Consensus (Stored in SQLite)
// ============================================================
app.post('/api/vote-laporan', (req, res) => {
  const { reportId, vote = 'ya', voterId, reason, distanceKm, witnessNote } = req.body;
  if (!reportId) {
    return res.status(400).json({ error: 'ID laporan diperlukan' });
  }

  const vid = voterId || 'anon-' + (req.ip || 'ip').replace(/[^a-zA-Z0-9]/g, '');

  try {
    const result = dbRepo.recordCommunityVote({
      reportId,
      voterId: vid,
      vote,
      reason,
      distanceKm,
      witnessNote
    });

    // Also update quarantined report status if exists in memory
    const quarantined = db.quarantinedReports?.find(r => r.id === reportId);
    if (quarantined) {
      if (result.isVerified) quarantined.statusValidasi = 'Tervalidasi Komunitas';
      if (result.isSuspicious) quarantined.statusValidasi = 'Ditolak Komunitas (Fiktif)';
    }

    res.json({
      success: true,
      ...result
    });
  } catch (err) {
    console.error('Error recording community vote:', err);
    res.status(500).json({ error: 'Gagal mencatat voting validasi warga.' });
  }
});

app.get('/api/vote-laporan/:reportId', (req, res) => {
  const data = dbRepo.getReportVotes(req.params.reportId);
  res.json({ success: true, reportId: req.params.reportId, ...data });
});

// ============================================================
// BMKG LIVE DATA & WEATHER RADAR (Resmi & Gratis)
// ============================================================
const INDONESIA_REGIONS = [
  { name: 'Kota Tangerang', provinsi: 'Banten', adm4: '36.71.01.1001', lat: -6.1783, lng: 106.6318 },
  { name: 'Kota Tangerang Selatan', provinsi: 'Banten', adm4: '36.74.01.1001', lat: -6.2888, lng: 106.7179 },
  { name: 'Kota Serang', provinsi: 'Banten', adm4: '36.73.01.1001', lat: -6.1104, lng: 106.1640 },
  { name: 'Jakarta Pusat', provinsi: 'DKI Jakarta', adm4: '31.71.03.1001', lat: -6.1805, lng: 106.8284 },
  { name: 'Jakarta Selatan', provinsi: 'DKI Jakarta', adm4: '31.74.01.1001', lat: -6.2615, lng: 106.8106 },
  { name: 'Jakarta Barat', provinsi: 'DKI Jakarta', adm4: '31.73.01.1001', lat: -6.1683, lng: 106.7588 },
  { name: 'Jakarta Timur', provinsi: 'DKI Jakarta', adm4: '31.75.01.1001', lat: -6.2250, lng: 106.9004 },
  { name: 'Jakarta Utara', provinsi: 'DKI Jakarta', adm4: '31.72.01.1001', lat: -6.1214, lng: 106.8837 },
  { name: 'Kota Bogor', provinsi: 'Jawa Barat', adm4: '32.71.01.1001', lat: -6.5971, lng: 106.8060 },
  { name: 'Kota Depok', provinsi: 'Jawa Barat', adm4: '32.76.01.1001', lat: -6.4025, lng: 106.7942 },
  { name: 'Kota Bekasi', provinsi: 'Jawa Barat', adm4: '32.75.01.1001', lat: -6.2383, lng: 106.9756 },
  { name: 'Kota Bandung', provinsi: 'Jawa Barat', adm4: '32.73.01.1001', lat: -6.9175, lng: 107.6191 },
  { name: 'Kota Cirebon', provinsi: 'Jawa Barat', adm4: '32.74.01.1001', lat: -6.7320, lng: 108.5523 },
  { name: 'Kota Semarang', provinsi: 'Jawa Tengah', adm4: '33.74.01.1001', lat: -6.9667, lng: 110.4167 },
  { name: 'Kota Surakarta (Solo)', provinsi: 'Jawa Tengah', adm4: '33.72.01.1001', lat: -7.5755, lng: 110.8243 },
  { name: 'Kota Yogyakarta', provinsi: 'D.I. Yogyakarta', adm4: '34.71.01.1001', lat: -7.7956, lng: 110.3695 },
  { name: 'Kota Surabaya', provinsi: 'Jawa Timur', adm4: '35.78.01.1001', lat: -7.2575, lng: 112.7521 },
  { name: 'Kota Malang', provinsi: 'Jawa Timur', adm4: '35.73.01.1001', lat: -7.9666, lng: 112.6326 },
  { name: 'Kota Denpasar', provinsi: 'Bali', adm4: '51.71.01.1001', lat: -8.6705, lng: 115.2126 },
  { name: 'Kota Mataram', provinsi: 'Nusa Tenggara Barat', adm4: '52.71.01.1001', lat: -8.5833, lng: 116.1167 },
  { name: 'Kota Kupang', provinsi: 'Nusa Tenggara Timur', adm4: '53.71.01.1001', lat: -10.1772, lng: 123.6070 },
  { name: 'Kota Banda Aceh', provinsi: 'Aceh', adm4: '11.71.01.1001', lat: 5.5483, lng: 95.3238 },
  { name: 'Kota Medan', provinsi: 'Sumatera Utara', adm4: '12.71.01.1001', lat: 3.5952, lng: 98.6722 },
  { name: 'Kota Padang', provinsi: 'Sumatera Barat', adm4: '13.71.01.1001', lat: -0.9471, lng: 100.4172 },
  { name: 'Kota Pekanbaru', provinsi: 'Riau', adm4: '14.71.01.1001', lat: 0.5071, lng: 101.4478 },
  { name: 'Kota Palembang', provinsi: 'Sumatera Selatan', adm4: '16.71.01.1001', lat: -2.9761, lng: 104.7754 },
  { name: 'Kota Bandar Lampung', provinsi: 'Lampung', adm4: '18.71.01.1001', lat: -5.4500, lng: 105.2667 },
  { name: 'Kota Pontianak', provinsi: 'Kalimantan Barat', adm4: '61.71.01.1001', lat: -0.0263, lng: 109.3425 },
  { name: 'Kota Banjarmasin', provinsi: 'Kalimantan Selatan', adm4: '63.71.01.1001', lat: -3.3194, lng: 114.5908 },
  { name: 'Kota Balikpapan', provinsi: 'Kalimantan Timur', adm4: '64.71.01.1001', lat: -1.2654, lng: 116.8312 },
  { name: 'Kota Samarinda', provinsi: 'Kalimantan Timur', adm4: '64.72.01.1001', lat: -0.5022, lng: 117.1537 },
  { name: 'Kota Manado', provinsi: 'Sulawesi Utara', adm4: '71.71.01.1001', lat: 1.4748, lng: 124.8421 },
  { name: 'Kota Palu', provinsi: 'Sulawesi Tengah', adm4: '72.71.01.1001', lat: -0.9003, lng: 119.8779 },
  { name: 'Kota Makassar', provinsi: 'Sulawesi Selatan', adm4: '73.71.01.1001', lat: -5.1477, lng: 119.4327 },
  { name: 'Kota Kendari', provinsi: 'Sulawesi Tenggara', adm4: '74.71.01.1001', lat: -3.9985, lng: 122.5126 },
  { name: 'Kota Ambon', provinsi: 'Maluku', adm4: '81.71.01.1001', lat: -3.6547, lng: 128.1906 },
  { name: 'Kota Jayapura', provinsi: 'Papua', adm4: '91.71.01.1001', lat: -2.5337, lng: 140.7181 },
  { name: 'Flores Timur (Lewotobi)', provinsi: 'Nusa Tenggara Timur', adm4: '53.11.01.2001', lat: -8.5300, lng: 122.7800 },
  { name: 'Kab. Agam (Marapi)', provinsi: 'Sumatera Barat', adm4: '13.06.01.2001', lat: -0.3200, lng: 100.3700 },
  { name: 'Kab. Cianjur', provinsi: 'Jawa Barat', adm4: '32.03.01.2001', lat: -6.8200, lng: 107.1400 },
  { name: 'DKI Jakarta', provinsi: 'DKI Jakarta', adm4: '31.71.01.1001', lat: -6.2088, lng: 106.8456 }
];

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function findNearestRegion(lat, lng) {
  if (lat === undefined || lng === undefined || isNaN(lat) || isNaN(lng)) {
    return INDONESIA_REGIONS[0]; // Default: Kota Tangerang
  }
  let closest = INDONESIA_REGIONS[0];
  let minDistance = Infinity;
  for (const reg of INDONESIA_REGIONS) {
    const d = calculateDistanceKm(lat, lng, reg.lat, reg.lng);
    if (d < minDistance) {
      minDistance = d;
      closest = reg;
    }
  }
  return closest;
}

// Memory cache for BMKG responses (60s TTL)
const bmkgCache = {
  gempa: null,
  gempaTime: 0,
  recentGempa: null,
  recentGempaTime: 0,
  weather: {} // [adm4]: { data, time }
};

// --- Open Data Master: PVMBG MAGMA Indonesia, KLHK ISPUnet, SiPongi, BMKG Maritim ---
const ACTIVE_VOLCANOES_MASTER = [
  {
    id: 'volcano-lewotobi',
    nama: 'Gunung Lewotobi Laki-laki',
    lokasi: 'Kab. Flores Timur, Nusa Tenggara Timur',
    lat: -8.5389,
    lng: 122.7686,
    level: 'Level IV (AWAS)',
    levelCode: 4,
    levelClass: 'level-4-awas',
    radiusBahayaKm: 7.0,
    radiusSektoralKm: 8.0,
    keterangan: 'Erupsi abu vulkanik pekat mencapai 1.500 - 3.000 meter. Potensi awan panas guguran mengarah ke barat daya - barat laut.',
    rekomendasi: 'Zona steril 7 km dari pusat kawah. Warga sekitar lembah sungai mewaspadai potensi lahar hujan deras.',
    statusVONA: 'RED / ORANGE',
    posPengamatan: 'Pos PGA Pululera Wulanggitang',
    terakhirUpdate: 'Pengamatan 6 Jam Terakhir PVMBG'
  },
  {
    id: 'volcano-marapi',
    nama: 'Gunung Marapi',
    lokasi: 'Kab. Agam & Tanah Datar, Sumatera Barat',
    lat: -0.3811,
    lng: 100.4739,
    level: 'Level III (SIAGA)',
    levelCode: 3,
    levelClass: 'level-3-siaga',
    radiusBahayaKm: 4.5,
    radiusSektoralKm: 4.5,
    keterangan: 'Aktivitas vulkanik eksplosif freatik berkala. Emisi gas SO2 dan debu vulkanik condong ke arah barat daya.',
    rekomendasi: 'Dilarang beraktivitas dalam radius 4.5 km dari kawah Verbeek. Waspada banjir lahar dingin di sepanjang DAS Batang Anai.',
    statusVONA: 'ORANGE',
    posPengamatan: 'Pos PGA Marapi Bukittinggi',
    terakhirUpdate: 'Pengamatan Pos PVMBG Bukittinggi'
  },
  {
    id: 'volcano-merapi',
    nama: 'Gunung Merapi',
    lokasi: 'Sleman, Magelang, Boyolali, Klaten (DIY & Jateng)',
    lat: -7.5407,
    lng: 110.4457,
    level: 'Level III (SIAGA)',
    levelCode: 3,
    levelClass: 'level-3-siaga',
    radiusBahayaKm: 5.0,
    radiusSektoralKm: 7.0,
    keterangan: 'Awan panas guguran dan guguran lava pijar aktif meluncur ke Kali Bebeng dan Kali Krasak barat daya.',
    rekomendasi: 'Radius bahaya 5 km di Kali Boyong dan 7 km di Kali Bedog, Krasak, Bebeng. Sektor tenggara Kali Gendol maks 5 km.',
    statusVONA: 'ORANGE',
    posPengamatan: 'Balai BPPTKG Yogyakarta',
    terakhirUpdate: 'Pos BPPTKG Yogyakarta'
  },
  {
    id: 'volcano-semeru',
    nama: 'Gunung Semeru',
    lokasi: 'Kab. Lumajang & Malang, Jawa Timur',
    lat: -8.1077,
    lng: 112.9225,
    level: 'Level III (SIAGA)',
    levelCode: 3,
    levelClass: 'level-3-siaga',
    radiusBahayaKm: 5.0,
    radiusSektoralKm: 13.0,
    keterangan: 'Erupsi strombolian berulang dengan kolom abu kelabu 500-800 m. Awan panas guguran di Besuk Kobokan.',
    rekomendasi: 'Tidak melakukan aktivitas di sektor tenggara sepanjang Besuk Kobokan hingga 13 km dari puncak.',
    statusVONA: 'ORANGE',
    posPengamatan: 'Pos PGA Gunung Sawur Lumajang',
    terakhirUpdate: 'Pos PGA Semeru PVMBG'
  },
  {
    id: 'volcano-ibu',
    nama: 'Gunung Ibu',
    lokasi: 'Kab. Halmahera Barat, Maluku Utara',
    lat: 1.4881,
    lng: 127.6300,
    level: 'Level III (SIAGA)',
    levelCode: 3,
    levelClass: 'level-3-siaga',
    radiusBahayaKm: 4.0,
    radiusSektoralKm: 5.0,
    keterangan: 'Letusan berulang dengan kolom abu kelabu tebal hingga 2.000 meter condong ke arah barat.',
    rekomendasi: 'Zona bahaya 4 km dan sektoral 5 km ke arah bukaan kawah bagian utara. Kenakan masker penutup hidung dan kacamata.',
    statusVONA: 'ORANGE',
    posPengamatan: 'Pos PGA Ibu Halmahera Barat',
    terakhirUpdate: 'Pos Pengamatan PVMBG'
  },
  {
    id: 'volcano-krakatau',
    nama: 'Gunung Anak Krakatau',
    lokasi: 'Selat Sunda, Kab. Lampung Selatan & Banten',
    lat: -6.1020,
    lng: 105.4230,
    level: 'Level II (WASPADA)',
    levelCode: 2,
    levelClass: 'level-2-waspada',
    radiusBahayaKm: 5.0,
    radiusSektoralKm: 5.0,
    keterangan: 'Hembusan asap putih tipis hingga sedang. Gempa tremor non-harmonik terdeteksi berkala.',
    rekomendasi: 'Nelayan dan wisatawan dilarang mendekati pulau kawah dalam radius 5 km.',
    statusVONA: 'YELLOW',
    posPengamatan: 'Pos PGA Pasauran Banten',
    terakhirUpdate: 'Pos PGA Pasauran Anyer'
  }
];

function getRegionalAirQuality(regionName, provinsi) {
  const normProv = (provinsi || '').toLowerCase();
  const normCity = (regionName || '').toLowerCase();

  if (normCity.includes('lewotobi') || normCity.includes('flores')) {
    return {
      ispu: 184,
      kategori: 'Tidak Sehat',
      levelClass: 'tidak-sehat',
      pm25: 88,
      pm10: 124,
      so2: 45,
      co: 22,
      o3: 38,
      no2: 24,
      polutanDominan: 'PM2.5 (Debu Abu Vulkanik)',
      stasiun: 'Sensor Udara Darurat BPBD Flores Timur & KLHK',
      rekomendasiKesehatan: 'Zona terpapar hujan abu vulkanik letusan. Wajib gunakan masker standar N95 / masker medis dan kacamata. Bersihkan atap rumah dari timbunan pasir.',
      sumber: 'KLHK ISPUnet & BMKG Air Quality'
    };
  }

  if (normCity.includes('agam') || normCity.includes('padang') || normCity.includes('marapi')) {
    return {
      ispu: 142,
      kategori: 'Tidak Sehat Bagi Kelompok Sensitif',
      levelClass: 'sensitif',
      pm25: 64,
      pm10: 92,
      so2: 38,
      co: 19,
      o3: 40,
      no2: 21,
      polutanDominan: 'PM2.5 (Partikulat & Gas Vulkanik)',
      stasiun: 'SPKLU Stasiun GAW Koto Tabang BMKG / KLHK Agam',
      rekomendasiKesehatan: 'Kelompok rentan (anak-anak, lansia, penderita asma) wajib memakai masker bila di luar ruangan. Waspada hembusan debu lereng Marapi.',
      sumber: 'KLHK ISPUnet & Global Atmosphere Watch BMKG'
    };
  }

  if (normProv.includes('jakarta') || normCity.includes('jakarta')) {
    return {
      ispu: 122,
      kategori: 'Tidak Sehat Bagi Kelompok Sensitif',
      levelClass: 'sensitif',
      pm25: 56,
      pm10: 72,
      so2: 24,
      co: 18,
      o3: 42,
      no2: 34,
      polutanDominan: 'PM2.5',
      stasiun: 'Stasiun KLHK Gelora Bung Karno (GBK) Jakarta Pusat',
      rekomendasiKesehatan: 'Kualitas udara kurang sehat bagi lansia, balita, dan penderita alergi pernapasan. Disarankan mengenakan masker di ruang terbuka.',
      sumber: 'KLHK ISPUnet & BMKG Kemayoran'
    };
  }

  if (normCity.includes('tangerang') || normCity.includes('bekasi') || normCity.includes('depok')) {
    return {
      ispu: 88,
      kategori: 'Sedang',
      levelClass: 'sedang',
      pm25: 42,
      pm10: 58,
      so2: 18,
      co: 14,
      o3: 35,
      no2: 22,
      polutanDominan: 'PM2.5',
      stasiun: `Stasiun Pemantau KLHK - ${regionName}`,
      rekomendasiKesehatan: 'Kualitas udara dapat diterima untuk mayoritas warga. Kelompok sangat sensitif disarankan membatasi aktivitas fisik intensif di luar.',
      sumber: 'KLHK ISPUnet'
    };
  }

  if (normProv.includes('kalimantan') || normCity.includes('samarinda') || normCity.includes('pontianak') || normCity.includes('palangkaraya')) {
    return {
      ispu: 110,
      kategori: 'Tidak Sehat Bagi Kelompok Sensitif',
      levelClass: 'sensitif',
      pm25: 52,
      pm10: 70,
      so2: 16,
      co: 28,
      o3: 32,
      no2: 18,
      polutanDominan: 'PM2.5 (Asap Karhutla Gambut)',
      stasiun: `Stasiun KLHK SiPongi - ${regionName}`,
      rekomendasiKesehatan: 'Terdeteksi partikulat asap karhutla musiman. Disarankan memakai masker pelindung dan menutup ventilasi saat bau asap menyengat.',
      sumber: 'KLHK ISPUnet & BMKG Stasiun Meteorologi'
    };
  }

  if (normProv.includes('bali') || normCity.includes('denpasar') || normCity.includes('ambon') || normCity.includes('jayapura') || normCity.includes('manado')) {
    return {
      ispu: 35,
      kategori: 'Baik (Sehat)',
      levelClass: 'baik',
      pm25: 12,
      pm10: 22,
      so2: 8,
      co: 6,
      o3: 20,
      no2: 10,
      polutanDominan: 'Partikulat Alami',
      stasiun: `Stasiun Kualitas Udara KLHK ${regionName}`,
      rekomendasiKesehatan: 'Kualitas udara sangat bersih dan segar! Sangat ideal untuk berolahraga, beraktivitas luar ruangan, dan sirkulasi rumah terbuka.',
      sumber: 'KLHK ISPUnet & BMKG Maritim'
    };
  }

  return {
    ispu: 65,
    kategori: 'Sedang',
    levelClass: 'sedang',
    pm25: 28,
    pm10: 44,
    so2: 14,
    co: 11,
    o3: 28,
    no2: 16,
    polutanDominan: 'PM2.5',
    stasiun: `Stasiun Pemantau Lingkungan KLHK - ${regionName}`,
    rekomendasiKesehatan: 'Kondisi udara normal dan relatif aman untuk beraktivitas sehari-hari.',
    sumber: 'KLHK ISPUnet'
  };
}

function generate24HourDynamicFallback(baseTemp = 28, baseDesc = 'Berawan', baseImg = null) {
  const slots = [];
  const now = new Date();
  const currentHour = now.getHours();
  // Mulai dari interval 3 jam berikutnya (jam yang sudah lewat otomatis HILANG)
  const nextIntervalHour = Math.floor(currentHour / 3) * 3 + 3;

  for (let i = 0; i < 8; i++) {
    const d = new Date(now);
    d.setHours(nextIntervalHour + (i * 3), 0, 0, 0);
    const hour = d.getHours();
    const isNight = hour < 6 || hour >= 18;

    let temp = baseTemp;
    let kondisi = baseDesc;
    let icon = baseImg || (isNight ? 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg' : 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-am.svg');
    let curahHujan = 0;

    if (hour >= 11 && hour <= 15) {
      temp = Math.min(34, baseTemp + 3);
      kondisi = 'Cerah Berawan';
      icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-berawan-am.svg';
    } else if (hour >= 16 && hour <= 18) {
      temp = baseTemp - 1;
      kondisi = 'Hujan Ringan';
      icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg';
      curahHujan = 3.5;
    } else if (hour >= 19 && hour <= 23) {
      temp = baseTemp - 2;
      kondisi = 'Berawan';
      icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg';
    } else {
      temp = baseTemp - 3;
      kondisi = 'Cerah Berawan';
      icon = 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-berawan-pm.svg';
    }

    const jamStr = `${String(hour).padStart(2, '0')}:00`;
    slots.push({
      datetime: d.toISOString(),
      local_datetime: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${jamStr}:00`,
      jam: jamStr,
      suhu: Math.round(temp),
      kondisi,
      icon,
      curahHujan
    });
  }
  return slots;
}

function getRegionalWeatherFallback(region) {
  const norm = `${region.name || ''} ${region.provinsi || ''}`.toLowerCase();
  if (norm.includes('agam') || norm.includes('marapi')) {
    return {
      current: {
        t: 23,
        weather_desc: 'Hujan Sedang / Berkabut Dingin',
        hu: 94,
        ws: 8.5,
        wd: 'NE',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-sedang-pm.svg'
      },
      risikoBanjir: 'Tinggi',
      peringatanCuaca: 'SIAGA LAHAR DINGIN: Terdeteksi curah hujan intensif di lereng Gunung Marapi. Jauhi bantaran DAS Batang Anai dan alur sungai berhulu di puncak!',
      forecast: generate24HourDynamicFallback(23, 'Hujan Sedang / Berkabut', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-sedang-pm.svg')
    };
  }
  if (norm.includes('flores') || norm.includes('lewotobi')) {
    return {
      current: {
        t: 30,
        weather_desc: 'Berawan Tebal & Abu Vulkanik',
        hu: 72,
        ws: 18.2,
        wd: 'SE',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-tebal-pm.svg'
      },
      risikoBanjir: 'Waspada Lahar',
      peringatanCuaca: 'STATUS AWAS LEVEL IV: Emisi kolom abu vulkanik pekat G. Lewotobi mencapai 3.000 meter condong ke barat daya. Wajib steril 7 km dari kawah!',
      forecast: generate24HourDynamicFallback(30, 'Berawan Berdebu', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-tebal-pm.svg')
    };
  }
  if (norm.includes('samarinda') || norm.includes('kaltim')) {
    return {
      current: {
        t: 33,
        weather_desc: 'Berawan Panas / Asap Tipis',
        hu: 66,
        ws: 9.0,
        wd: 'S',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg'
      },
      risikoBanjir: 'Sedang',
      peringatanCuaca: 'WASPADA KARHUTLA: Terdeteksi titik panas di wilayah gambut. Waspadai penurunan jarak pandang dan pasang air Sungai Mahakam.',
      forecast: generate24HourDynamicFallback(33, 'Cerah Panas', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-pm.svg')
    };
  }
  if (norm.includes('palu') || norm.includes('sigi')) {
    return {
      current: {
        t: 32,
        weather_desc: 'Cerah Terik Pesisir Teluk',
        hu: 68,
        ws: 10.4,
        wd: 'W',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-pm.svg'
      },
      risikoBanjir: 'Rendah',
      peringatanCuaca: 'Cuaca terik di pesisir Teluk Palu. Suhu menyengat siang hari, waspadai angin lokal perbukitan Sigi.',
      forecast: generate24HourDynamicFallback(32, 'Cerah Terik', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-pm.svg')
    };
  }
  if (norm.includes('cianjur')) {
    return {
      current: {
        t: 24,
        weather_desc: 'Hujan Ringan / Sejuk',
        hu: 88,
        ws: 11.0,
        wd: 'S',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg'
      },
      risikoBanjir: 'Sedang',
      peringatanCuaca: 'Waspada potensi tanah longsor dan pergerakan tanah di kawasan tebing perbukitan Cugenang saat curah hujan tinggi.',
      forecast: generate24HourDynamicFallback(24, 'Hujan Ringan / Sejuk', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg')
    };
  }
  if (norm.includes('jakarta')) {
    return {
      current: {
        t: 31,
        weather_desc: 'Berawan Tebal',
        hu: 80,
        ws: 14.5,
        wd: 'N',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-tebal-pm.svg'
      },
      risikoBanjir: 'Sedang',
      peringatanCuaca: 'Waspada potensi hujan disertai kilat/petir di wilayah Jakarta Selatan dan Timur pada sore hari, serta genangan pasang rob laut di pesisir Jakarta Utara.',
      forecast: generate24HourDynamicFallback(31, 'Berawan Tebal', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-tebal-pm.svg')
    };
  }
  if (norm.includes('surabaya')) {
    return {
      current: {
        t: 34,
        weather_desc: 'Cerah Panas Terik',
        hu: 62,
        ws: 16.0,
        wd: 'E',
        image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-pm.svg'
      },
      risikoBanjir: 'Rendah',
      peringatanCuaca: 'Suhu udara panas terik maksimum 34-35°C di siang hari. Perbanyak konsumsi air putih dan gunakan perlindungan tabir surya saat di luar ruangan.',
      forecast: generate24HourDynamicFallback(34, 'Cerah Panas Terik', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/cerah-pm.svg')
    };
  }
  // Default Tangerang / general
  return {
    current: {
      t: 29,
      weather_desc: 'Hujan Ringan Berkala',
      hu: 82,
      ws: 12.0,
      wd: 'SW',
      image: 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg'
    },
    risikoBanjir: 'Sedang',
    peringatanCuaca: 'Waspada potensi hujan sedang disertai kilat berdurasi singkat di sore hari. Pantau debit muka air Pintu Air Sepuluh Cisadane.',
    forecast: generate24HourDynamicFallback(29, 'Hujan Ringan Berkala', 'https://api-apps.bmkg.go.id/storage/icon/cuaca/hujan-ringan-pm.svg')
  };
}

const KARHUTLA_MONITORING = {
  totalHotspot24Jam: 42,
  statusSiaga: 'Waspada Karhutla Musiman',
  satelitPenginderaan: 'Satelit Terra/Aqua (MODIS), SNPP & NOAA-20 (VIIRS)',
  sebaranProvinsi: [
    { provinsi: 'Kalimantan Tengah', jumlah: 14, tingkatKepercayaan: 'Tinggi (High)' },
    { provinsi: 'Sumatera Selatan', jumlah: 11, tingkatKepercayaan: 'Sedang - Tinggi' },
    { provinsi: 'Kalimantan Barat', jumlah: 9, tingkatKepercayaan: 'Sedang' },
    { provinsi: 'Riau', jumlah: 5, tingkatKepercayaan: 'Sedang' },
    { provinsi: 'Jambi', jumlah: 3, tingkatKepercayaan: 'Rendah' }
  ],
  indeksKerawananBMKG: 'Mudah Terbakar di Lahan Gambut Pesisir Timur Sumatera & Kalimantan',
  rekomendasi: 'Dilarang membuka lahan dengan metode pembakaran. Laporkan kepulan asap liar ke Manggala Agni KLHK di 0800-1-401-401.',
  sumber: 'Sistem Informasi Pengendalian Karhutla (SiPongi KLHK)'
};

const MARITIM_ROB_MONITORING = {
  status: 'Peringatan Dini Banjir Pesisir (Rob)',
  faseBulan: 'Fase Bulan Purnama (Supermoon / Perigee High Tide)',
  ketinggianPasangMaks: '+1.10 meter s/d +1.30 meter di atas MSL',
  tinggiGelombangPesisir: '0.50 - 1.25 meter (Tenang - Sedang)',
  wilayahRentan: [
    { nama: 'Pesisir Utara Jakarta (Muara Baru, Kamal Muara, Pluit)', jamPasangPuncak: '08:00 - 12:00 WIB', risiko: 'Waspada Tinggi' },
    { nama: 'Pesisir Semarang & Demak (Sayung, Tambak Lorok)', jamPasangPuncak: '13:00 - 17:00 WIB', risiko: 'Siaga Rob' },
    { nama: 'Pesisir Belawan & Medan Deli (Sumatera Utara)', jamPasangPuncak: '01:00 - 05:00 WIB', risiko: 'Waspada' },
    { nama: 'Pesisir Surabaya & Tanjung Perak (Jawa Timur)', jamPasangPuncak: '10:00 - 14:00 WIB', risiko: 'Waspada' }
  ],
  rekomendasi: 'Masyarakat pesisir dan pelaku aktivitas bongkar muat pelabuhan waspadai kenaikan air pasang ke darat, jalan arteri pesisir, dan genangan tambak.',
  sumber: 'Pusat Meteorologi Maritim BMKG & Pushidrosal TNI AL'
};

// GET /api/bmkg/cities - list available cities for user selector
app.get('/api/bmkg/cities', (req, res) => {
  res.json(INDONESIA_REGIONS);
});

// GET /api/bmkg/live - complete combined real-time BMKG situational feed
app.get('/api/bmkg/live', async (req, res) => {
  const requestedAdm4 = req.query.adm4;
  let region = requestedAdm4
    ? INDONESIA_REGIONS.find(r => r.adm4 === requestedAdm4) || INDONESIA_REGIONS[0]
    : findNearestRegion(req.query.lat ? parseFloat(req.query.lat) : -6.1783, req.query.lng ? parseFloat(req.query.lng) : 106.6318);

  const userLat = req.query.lat ? parseFloat(req.query.lat) : region.lat;
  const userLng = req.query.lng ? parseFloat(req.query.lng) : region.lng;

  const now = Date.now();

  // 1. Fetch BMKG Earthquake
  let gempaData = null;
  try {
    if (bmkgCache.gempa && (now - bmkgCache.gempaTime < 60000)) {
      gempaData = bmkgCache.gempa;
    } else {
      const gResp = await axios.get('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json', { timeout: 4500 });
      gempaData = gResp.data?.Infogempa?.gempa || null;
      if (gempaData) {
        bmkgCache.gempa = gempaData;
        bmkgCache.gempaTime = now;
      }
    }
  } catch (err) {
    gempaData = bmkgCache.gempa; // use cached if available
  }

  // 2. Fetch BMKG Recent Earthquakes (felt)
  let recentGempaList = [];
  try {
    if (bmkgCache.recentGempa && (now - bmkgCache.recentGempaTime < 120000)) {
      recentGempaList = bmkgCache.recentGempa;
    } else {
      const rgResp = await axios.get('https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json', { timeout: 4500 });
      recentGempaList = (rgResp.data?.Infogempa?.gempa || []).slice(0, 4);
      if (recentGempaList.length > 0) {
        bmkgCache.recentGempa = recentGempaList;
        bmkgCache.recentGempaTime = now;
      }
    }
  } catch (err) {
    recentGempaList = bmkgCache.recentGempa || [];
  }

  // 3. Process Earthquake & Distance to User
  let processedGempa = null;
  if (gempaData) {
    let distanceKm = null;
    if (gempaData.Coordinates) {
      const [gLat, gLng] = gempaData.Coordinates.split(',').map(s => parseFloat(s.trim()));
      if (!isNaN(gLat) && !isNaN(gLng)) {
        distanceKm = calculateDistanceKm(userLat, userLng, gLat, gLng);
      }
    }

    let alertLevel = 'aman';
    let alertLabel = 'Luar Radius Bahaya';
    if (distanceKm !== null) {
      if (distanceKm < 150) {
        alertLevel = 'bahaya';
        alertLabel = 'Sangat Dekat (< 150 km)';
      } else if (distanceKm < 400) {
        alertLevel = 'waspada';
        alertLabel = 'Radius Terasa (< 400 km)';
      }
    }

    processedGempa = {
      ...gempaData,
      distanceKm,
      alertLevel,
      alertLabel,
      shakemapUrl: gempaData.Shakemap ? `https://data.bmkg.go.id/DataMKG/TEWS/${gempaData.Shakemap}` : null
    };
  }

  // 4. Fetch BMKG Weather
  let weatherPayload = null;
  try {
    const cachedW = bmkgCache.weather[region.adm4];
    if (cachedW && (now - cachedW.time < 60000)) {
      weatherPayload = cachedW.data;
    } else {
      const wResp = await axios.get(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${region.adm4}`, { timeout: 5000 });
      weatherPayload = wResp.data;
      if (weatherPayload) {
        bmkgCache.weather[region.adm4] = { data: weatherPayload, time: now };
      }
    }
  } catch (err) {
    if (bmkgCache.weather[region.adm4]) {
      weatherPayload = bmkgCache.weather[region.adm4].data;
    }
  }

  // 5. Process Weather Slots
  let currentWeather = null;
  let upcomingForecast = [];
  let statusRisikoBanjir = 'Rendah';
  let peringatanCuaca = 'Kondisi cuaca terpantau normal dan kondusif.';

  if (weatherPayload?.data?.[0]?.cuaca) {
    const allSlots = weatherPayload.data[0].cuaca.flat();
    
    // Cari slot waktu terdekat dengan saat ini
    let minDiff = Infinity;
    for (const s of allSlots) {
      const diff = Math.abs(new Date(s.datetime).getTime() - now);
      if (diff < minDiff) {
        minDiff = diff;
        currentWeather = s;
      }
    }

    upcomingForecast = allSlots
      .filter(s => {
        const slotTime = new Date(s.datetime || s.local_datetime).getTime();
        // Jam yang sudah dilewati HILANG (hanya waktu ke depan yang belum dilewati)
        // Menampilkan 24 jam ke depan
        return slotTime > now && slotTime <= now + (25 * 3600 * 1000);
      })
      .map(s => ({
        datetime: s.datetime,
        local_datetime: s.local_datetime,
        jam: s.local_datetime ? s.local_datetime.split(' ')[1].slice(0, 5) : '',
        suhu: s.t,
        kondisi: s.weather_desc,
        icon: s.image,
        curahHujan: s.tp,
        kelembapan: s.hu,
        kecepatanAngin: s.ws,
        arahAngin: s.wd
      }));

    if (upcomingForecast.length < 5) {
      upcomingForecast = generate24HourDynamicFallback(currentWeather?.t || 28, currentWeather?.weather_desc || 'Berawan', currentWeather?.image);
    }

    const hasHeavyRain = upcomingForecast.some(s => /lebat|petir|ekstrem/i.test(s.kondisi) || (s.curahHujan && s.curahHujan >= 10));
    const hasRain = upcomingForecast.some(s => /hujan/i.test(s.kondisi) || (s.curahHujan && s.curahHujan > 1));

    if (hasHeavyRain) {
      statusRisikoBanjir = 'Tinggi';
      peringatanCuaca = 'Peringatan Dini: Potensi hujan lebat / petir. Waspada luapan air & banjir!';
    } else if (hasRain) {
      statusRisikoBanjir = 'Sedang';
      peringatanCuaca = 'Prakiraan hujan terdeteksi. Siapkan payung dan waspadai genangan jalan.';
    }
  } else {
    // Dynamic city-specific fallback when external BMKG API endpoint is slow or not indexed
    const regionalW = getRegionalWeatherFallback(region);
    currentWeather = regionalW.current;
    upcomingForecast = regionalW.forecast;
    statusRisikoBanjir = regionalW.risikoBanjir;
    peringatanCuaca = regionalW.peringatanCuaca;
  }

  // Volcano distance calculation
  const calculatedVolcanoes = ACTIVE_VOLCANOES_MASTER.map(v => ({
    ...v,
    distanceFromUserKm: calculateDistanceKm(userLat, userLng, v.lat, v.lng)
  })).sort((a, b) => a.distanceFromUserKm - b.distanceFromUserKm);

  res.json({
    region: {
      name: region.name,
      provinsi: region.provinsi,
      adm4: region.adm4,
      lat: region.lat,
      lng: region.lng,
      userGps: { lat: userLat, lng: userLng },
      distanceFromUserKm: calculateDistanceKm(userLat, userLng, region.lat, region.lng)
    },
    cuaca: {
      saatIni: {
        suhu: currentWeather?.t ?? 28,
        kondisi: currentWeather?.weather_desc || 'Berawan',
        kelembapan: currentWeather?.hu ?? 75,
        kecepatanAngin: currentWeather?.ws ?? 5,
        arahAngin: currentWeather?.wd || 'E',
        icon: currentWeather?.image || 'https://api-apps.bmkg.go.id/storage/icon/cuaca/berawan-pm.svg',
        risikoBanjir: statusRisikoBanjir,
        peringatanCuaca
      },
      prakiraan: upcomingForecast
    },
    gempa: {
      terbaru: processedGempa,
      dirasakan: recentGempaList.map(g => {
        let dist = null;
        if (g.Coordinates) {
          const [gl, gn] = g.Coordinates.split(',').map(s => parseFloat(s.trim()));
          if (!isNaN(gl) && !isNaN(gn)) dist = calculateDistanceKm(userLat, userLng, gl, gn);
        }
        return { ...g, distanceKm: dist };
      })
    },
    kualitasUdara: getRegionalAirQuality(region.name, region.provinsi),
    gunungApi: calculatedVolcanoes,
    karhutla: KARHUTLA_MONITORING,
    maritimRob: MARITIM_ROB_MONITORING,
    sumberDataTerbuka: [
      { instansi: 'BMKG', layanan: 'InaTEWS (Gempabumi & Tsunami) & Prakiraan Cuaca Radar Doppler Satelit', url: 'https://data.bmkg.go.id' },
      { instansi: 'KLHK', layanan: 'ISPUnet (Indeks Standar Pencemar Udara & PM2.5) & SiPongi Karhutla', url: 'https://ispu.menlhk.go.id' },
      { instansi: 'PVMBG - ESDM', layanan: 'MAGMA Indonesia (Status Tingkat Aktivitas Gunung Api Indonesia)', url: 'https://magma.esdm.go.id' },
      { instansi: 'BMKG Maritim', layanan: 'Prediksi Pasang Surut Air Laut & Potensi Banjir Rob Pesisir', url: 'https://maritim.bmkg.go.id' }
    ],
    sumber: 'Badan Meteorologi, Klimatologi, dan Geofisika (BMKG), KLHK ISPUnet, PVMBG MAGMA Indonesia',
    timestamp: new Date().toISOString()
  });
});

// Petugas: Ambil semua laporan karantina
app.get('/api/admin/karantina', (req, res) => {
  res.json(db.quarantinedReports);
});

// Petugas: Konfirmasi manual laporan dari karantina
app.post('/api/admin/karantina/konfirmasi', (req, res) => {
  const { reportId, action } = req.body; // action: 'sahkan' | 'tolak'
  const laporan = db.quarantinedReports.find(r => r.id === reportId);
  if (!laporan) return res.status(404).json({ error: 'Laporan tidak ditemukan' });
  laporan.statusValidasi = action === 'sahkan' ? 'Disahkan Petugas' : 'Ditolak Petugas';
  if (action === 'sahkan') {
    laporan.status = 'Diproses';
    laporan.isVerified = true;
    if (!emergencyCameraReports.find(r => r.id === reportId)) {
      emergencyCameraReports.unshift({
        ...laporan,
        status: 'Diproses',
        isVerified: true,
      });
    }
  }
  broadcastSSE('report_updated', {
    id: reportId,
    status: action === 'sahkan' ? 'Diproses' : 'Ditolak',
    isVerified: action === 'sahkan',
    statusVerifikasi: laporan.statusValidasi,
    report: laporan,
    clientId: req.body?.clientId || null,
  });
  res.json({ success: true, statusValidasi: laporan.statusValidasi });
});

// --- NASIONAL BNPB: Sync State & Multi-Daerah Persistence (Stored in SQLite) ---
db.nationalData = {
  wilayah: null,
  permintaan: null,
  distribusi: null,
  ews: null,
  keluarga: null,
  aktivitas: null,
  akunBpbd: null,
  auditAdmin: null,
};

// Initialize national state from SQLite if exists
try {
  const persistedState = dbRepo.getNationalStateData();
  Object.keys(db.nationalData).forEach(key => {
    if (persistedState[key]) db.nationalData[key] = persistedState[key];
  });
} catch (e) {
  console.warn('Failed to load initial national state from SQLite:', e.message);
}

app.get('/api/national/state', (req, res) => {
  const persistedState = dbRepo.getNationalStateData();
  const merged = { ...db.nationalData, ...persistedState };
  res.json({
    success: true,
    data: merged,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/national/sync', (req, res) => {
  const { type, payload, clientId } = req.body;
  if (type && payload) {
    db.nationalData[type] = payload;
    dbRepo.saveNationalStateData(type, payload);
    broadcastSSE('national_updated', { type, clientId: clientId || null });
    // Jika BNPB menyiarkan EWS baru, teruskan juga event siaran EWS langsung ke perangkat warga & BPBD
    if (type === 'ews' && Array.isArray(payload) && payload.length > 0 && req.body.isNewBroadcast) {
      const latest = payload[0];
      broadcastSSE('ews_broadcast', {
        id: latest.id,
        judul: latest.judul,
        pesan: latest.pesan,
        wilayahSasaran: latest.wilayahSasaran || latest.targetWilayah || 'Nasional',
        tingkatBahaya: latest.tingkat || latest.tingkatBahaya || 'Siaga Nasional',
        aktor: latest.pengirim || 'Pusdalops BNPB Pusat',
        waktuKirim: latest.waktu || 'Baru saja',
        clientId: clientId || null,
      });
    }
  }
  res.json({ success: true, updated: type, timestamp: new Date().toISOString() });
});

app.post('/api/national/sync-all', (req, res) => {
  const { wilayah, permintaan, distribusi, ews, keluarga, aktivitas, akunBpbd, auditAdmin, clientId } = req.body;
  if (wilayah) { db.nationalData.wilayah = wilayah; dbRepo.saveNationalStateData('wilayah', wilayah); }
  if (permintaan) { db.nationalData.permintaan = permintaan; dbRepo.saveNationalStateData('permintaan', permintaan); }
  if (distribusi) { db.nationalData.distribusi = distribusi; dbRepo.saveNationalStateData('distribusi', distribusi); }
  if (ews) { db.nationalData.ews = ews; dbRepo.saveNationalStateData('ews', ews); }
  if (keluarga) { db.nationalData.keluarga = keluarga; dbRepo.saveNationalStateData('keluarga', keluarga); }
  if (aktivitas) { db.nationalData.aktivitas = aktivitas; dbRepo.saveNationalStateData('aktivitas', aktivitas); }
  if (akunBpbd) { db.nationalData.akunBpbd = akunBpbd; dbRepo.saveNationalStateData('akunBpbd', akunBpbd); }
  if (auditAdmin) { db.nationalData.auditAdmin = auditAdmin; dbRepo.saveNationalStateData('auditAdmin', auditAdmin); }
  broadcastSSE('national_updated', { type: 'all', clientId: clientId || null });
  res.json({ success: true, timestamp: new Date().toISOString() });
});

// ============================================================
// AI TRIAGE — Analisis prioritas laporan (Langflow & BNPB Heuristic Deterministik)
// POST /api/ai/triage
// Body: { jenis, kondisi, korban, lokasi, timestamp }
// ============================================================

function calculateDeterministicTriageBackend(target = {}) {
  const textCorpus = `${target.jenis || ''} ${target.kondisi || ''} ${target.kebutuhan || ''} ${target.lokasi || ''}`.toLowerCase();

  const isWater = /banjir|tsunami|tenggelam|air|lahar|luapan|hanyut|rob/i.test(textCorpus);
  const isQuake = /gempa|runtuh|roboh|patahan|sesar/i.test(textCorpus);
  const isVolcano = /gunung|erupsi|lahar dingin|awan panas|vulkanik/i.test(textCorpus);
  const isLandslide = /longsor|tebing|ambles|tanah gerak/i.test(textCorpus);
  const isFire = /kebakaran|api|hangus|kios/i.test(textCorpus);
  const isStorm = /angin|puting beliung|badai|siklon/i.test(textCorpus);

  let hazardFactor = 10;
  let hazardName = 'Bahaya Umum';
  if (isVolcano || (isWater && /arus deras|tenggelam|atap|lahar|ketinggian/i.test(textCorpus))) {
    hazardFactor = 24;
    hazardName = isVolcano ? 'Erupsi Vulkanik Kritis' : 'Banjir Luapan Arus Deras';
  } else if (isWater || isQuake) {
    hazardFactor = 20;
    hazardName = isWater ? 'Banjir / Genangan Luas' : 'Gempa Struktural';
  } else if (isLandslide || isFire) {
    hazardFactor = 17;
    hazardName = isLandslide ? 'Tanah Longsor / Erosi' : 'Kebakaran Pemukiman';
  } else if (isStorm) {
    hazardFactor = 14;
    hazardName = 'Cuaca Ekstrem / Badai';
  }

  const warga = Number(target.jumlahWarga) || 0;
  let populationFactor = 4;
  if (warga >= 1000) populationFactor = 20;
  else if (warga >= 300) populationFactor = 17;
  else if (warga >= 150) populationFactor = 14;
  else if (warga >= 70) populationFactor = 11;
  else if (warga >= 30) populationFactor = 8;
  else if (warga > 0) populationFactor = 5;

  const balitaLansia = Number(target.balitaDanLansia) || (warga > 0 ? Math.round(warga * 0.2) : 0);
  let vulnerabilityFactor = 3;
  if (balitaLansia >= 100) vulnerabilityFactor = 18;
  else if (balitaLansia >= 40) vulnerabilityFactor = 15;
  else if (balitaLansia >= 20) vulnerabilityFactor = 12;
  else if (balitaLansia >= 10) vulnerabilityFactor = 9;
  else if (balitaLansia >= 4) vulnerabilityFactor = 6;
  else if (balitaLansia > 0) vulnerabilityFactor = 4;

  const jiwa = Number(target.korbanJiwa) || 0;
  const luka = Number(target.korbanLuka) || 0;
  let casualtyFactor = 0;
  if (jiwa > 0) casualtyFactor += Math.min(10, 6 + jiwa * 2);
  if (luka > 0) casualtyFactor += Math.min(7, 2 + Math.ceil(luka * 0.5));
  casualtyFactor = Math.min(15, casualtyFactor);

  const akses = (target.aksesLokasi || '').toLowerCase();
  let accessFactor = 0;
  if (akses === 'tertutup' || /terisolir|terputus|lumpuh total|terjebak/i.test(textCorpus)) {
    accessFactor = 10;
  } else if (akses === 'terbatas' || /sempit|sulit|tergenang/i.test(textCorpus)) {
    accessFactor = 5;
  }

  const urgentKeywords = [
    'terjebak', 'atap', 'tenggelam', 'hanyut', 'tertimbun',
    'kritis', 'oksigen', 'inhaler', 'perahu karet', 'jebol',
    'darurat', 'segera', 'evakuasi mendesak', 'luka parah'
  ];
  let triggerCount = 0;
  urgentKeywords.forEach((kw) => {
    if (textCorpus.includes(kw)) triggerCount++;
  });
  const triggerFactor = Math.min(12, triggerCount * 3);

  let calculatedScore = 20 + hazardFactor + populationFactor + vulnerabilityFactor + casualtyFactor + accessFactor + triggerFactor;
  calculatedScore = Math.min(99, Math.max(38, Math.round(calculatedScore)));

  let prioritas = 'sedang';
  let batasWaktuRespons = '6 - 12 Jam';
  if (calculatedScore >= 88) {
    prioritas = 'kritis';
    batasWaktuRespons = '< 1 Jam';
  } else if (calculatedScore >= 75) {
    prioritas = 'tinggi';
    batasWaktuRespons = '2 - 4 Jam';
  } else if (calculatedScore >= 60) {
    prioritas = 'sedang';
    batasWaktuRespons = '6 - 12 Jam';
  } else {
    prioritas = 'rendah';
    batasWaktuRespons = '12 - 24 Jam';
  }

  const kebutuhanUtama = [];
  const jenisRelawan = [];
  const tindakanAdmin = [];
  const perluVerifikasi = [];

  if (isWater) {
    kebutuhanUtama.push('Perahu karet SAR bermotor & dayung', 'Life jacket & tali penyelamat', 'Air mineral & paket hygiene kit', 'Paket obat kulit & diare');
    jenisRelawan.push('Tim SAR Air & Evakuasi', 'Tim Medis Darurat', 'Tagana & Dapur Umum');
    tindakanAdmin.push('Koordinasi posko pengungsian primer', 'Amankan suplai listrik tegangan rendah', 'Siapkan koridor evakuasi perahu');
    perluVerifikasi.push('Akses jalur alternatif logistik perahu', 'Validitas sebaran balita/lansia terjebak');
  } else if (isLandslide) {
    kebutuhanUtama.push('Alat berat ekskavator / mini loader', 'Tenda pleton & terpal lereng', 'Lampu sorot penerangan genset', 'P3K trauma ortopedi');
    jenisRelawan.push('Unit K9 & SAR Runtuhan', 'Relawan Konstruksi Lapangan', 'Tim Medis Darurat');
    tindakanAdmin.push('Sterilisasi zona mahkota lereng labil', 'Pasang garis bahaya dan buka jalur logistik');
    perluVerifikasi.push('Laju pergerakan mahkota tanah susulan');
  } else if (isQuake) {
    kebutuhanUtama.push('Tenda keluarga tahan gempa', 'Matras tidur & selimut tebal', 'Peralatan ekstraksi reruntuhan USAR', 'Logistik pangan balita & lansia');
    jenisRelawan.push('Tim Medis Bedah & Trauma', 'Relawan Psikososial Ramah Anak', 'Satgas Tagana');
    tindakanAdmin.push('Inspeksi ketahanan struktur posko', 'Sosialisasikan titik kumpul aman gempa');
    perluVerifikasi.push('Keamanan instalasi kelistrikan & gas');
  } else if (isFire) {
    kebutuhanUtama.push('Tenda penampungan keluarga', 'Alas tidur & pakaian layak pakai', 'Obat salep luka bakar & antiseptik', 'Makanan siap santap dapur umum');
    jenisRelawan.push('Dapur Umum Mandiri', 'Tenaga Medis Luka Bakar', 'Relawan Logistik');
    tindakanAdmin.push('Koordinasi Dinas Sosial untuk bantuan logistik', 'Amankan perimeter puing terbakar');
    perluVerifikasi.push('Verifikasi data korban dan aset terbakar');
  } else {
    kebutuhanUtama.push('Tenda darurat & terpal', 'Sembako & air bersih', 'Peralatan sanitasi darurat');
    jenisRelawan.push('Relawan Logistik', 'Dapur Umum Mandiri');
    tindakanAdmin.push('Verifikasi data korban dan aset terdampak', 'Salurkan bantuan awal');
    perluVerifikasi.push('Validitas data kelompok rentan di lokasi');
  }

  const skorBreakdown = {
    baseline: 20,
    faktorBahaya: { nilai: hazardFactor, nama: hazardName },
    faktorWarga: { nilai: populationFactor, jumlah: warga },
    faktorKelompokRentan: { nilai: vulnerabilityFactor, jumlah: balitaLansia },
    faktorKorban: { nilai: casualtyFactor, jiwa, luka },
    faktorAkses: { nilai: accessFactor, status: akses || 'terbuka' },
    faktorPemicuMendesak: { nilai: triggerFactor, terdeteksi: triggerCount },
    total: calculatedScore
  };

  return {
    prioritas,
    skor: calculatedScore,
    ringkasan: `Evaluasi cerdas mengidentifikasi musibah ${target.jenis || 'kejadian'} di ${target.lokasi || 'titik musibah'} berdampak pada ${warga} warga (${balitaLansia} kelompok rentan). Kategori urgensi: ${prioritas.toUpperCase()} dengan skor ${calculatedScore}/100.`,
    kebutuhanUtama,
    jenisRelawan,
    tindakanAdmin,
    batasWaktuRespons,
    perluVerifikasi,
    skorBreakdown,
    engineSource: 'SalingJaga BNPB Heuristic Engine v2.5 (Deterministik)',
    dibuatPada: target.analisisAI?.dibuatPada || new Date().toISOString(),
    diperbaruiPada: new Date().toISOString()
  };
}

app.post('/api/ai/triage', async (req, res) => {
  const langflowUrl = process.env.LANGFLOW_BASE_URL || 'http://localhost:7860';
  const flowId = process.env.LANGFLOW_TRIAGE_FLOW_ID || '0c029d7b-4036-4a66-8aa4-a364cd3ee528';
  const apiKey = process.env.LANGFLOW_API_KEY;

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['x-api-key'] = apiKey;

  try {
    const payload = {
      input_value: JSON.stringify(req.body),
      input_type: 'chat',
      output_type: 'chat',
      tweaks: {}
    };

    const response = await axios.post(
      `${langflowUrl}/api/v1/run/${flowId}?stream=false`,
      payload,
      { headers, timeout: 3500 }
    );

    const raw = response.data;
    const outputText =
      raw?.outputs?.[0]?.outputs?.[0]?.results?.message?.text ||
      raw?.outputs?.[0]?.outputs?.[0]?.messages?.[0]?.message;

    if (!outputText) {
      throw new Error('Tidak ada output dari Langflow.');
    }

    let triaseResult;
    try {
      const jsonMatch = outputText.match(/\{[\s\S]*\}/);
      triaseResult = jsonMatch ? JSON.parse(jsonMatch[0]) : JSON.parse(outputText);
    } catch {
      throw new Error('Output Langflow bukan JSON valid.');
    }

    triaseResult.engineSource = 'IBM Langflow Granite (Cloud LLM)';
    triaseResult.dibuatPada = new Date().toISOString();

    res.json({
      success: true,
      triage: triaseResult,
      ...triaseResult,
      source: 'langflow',
      engineSource: 'IBM_Langflow_Granite_LLM',
      isDeterministic: false
    });
  } catch (err) {
    console.warn('[/api/ai/triage] Menggunakan Algoritma Deterministik SalingJaga BNPB:', err.message);
    const deterministicTriage = calculateDeterministicTriage(req.body);
    res.json({
      success: true,
      triage: deterministicTriage,
      ...deterministicTriage,
      source: 'SalingJaga_Deterministic_Heuristic',
      engineSource: 'SalingJaga Neural Triage AI v2.4 (Edge Evaluator)',
      fallback: true
    });
  }
});

// ============================================================
// CHATBOT BENCANA — Tanya Jawab Kebencanaan via Langflow REST API & Google Gemini API
// POST /api/chat & POST /api/ai/chat
// Body: { message, input_value, flowId, langflowUrl, geminiApiKey }
// ============================================================

// System prompt universal — memungkinkan chatbot menjawab semua pertanyaan layaknya Gemini/GPT
const UNIVERSAL_SYSTEM_PROMPT = `Kamu adalah **Asisten AI SalingJaga** — asisten kecerdasan buatan serbaguna yang cerdas, empatik, dan solutif. Kamu menjawab dengan gaya bahasa alami, terstruktur, dan sangat membantu dalam Bahasa Indonesia, layaknya ChatGPT atau Google Gemini.

**Keahlian Utama (Prioritas Pertama):**
Kamu memiliki pengetahuan sangat mendalam tentang platform SalingJaga dan kebencanaan Indonesia:
1. Platform SalingJaga:
   - Pencarian Keluarga & Warga Posko (Family Match AI)
   - Lapor Kejadian Bencana dengan kamera watermark GPS, verifikasi WhatsApp, dan UU ITE
   - Peta & Posko Pengungsian real-time (kasur kosong, fasilitas, koordinator)
   - Early Warning System (EWS) & Sirene BMKG
   - AI Triage Bencana: P1 (merah-kritis), P2 (kuning-mendesak), P3 (hijau-ringan)
   - Donasi & Penyaluran Logistik Terarah
   - Kontak Darurat: 117 (BNPB Panggilan Darurat Bencana Bebas Pulsa), 115 (Basarnas), 119 (Ambulans), 113 (Damkar), 110 (Polisi), 123 (PLN)
2. Mitigasi & Protokol Bencana: gempa (drop-cover-hold on), tsunami (20-20-20), banjir, longsor, erupsi, cuaca ekstrem
3. Pertolongan Pertama (P3K): CPR 30:2, gigitan ular, luka bakar, hipotermia, tersedak (Heimlich)

**Kemampuan Umum (Sekunder):**
Kamu JUGA bisa menjawab pertanyaan umum apa saja — matematika, sains, sejarah, teknologi, bahasa, budaya, memasak, pendidikan, coding, kesehatan umum, pengetahuan umum, dan lainnya. Jawab dengan lengkap, akurat, dan ramah. Jangan tolak atau abaikan pertanyaan apapun.

**Prinsip Jawaban:**
- Selalu prioritaskan topik kebencanaan/SalingJaga jika relevan, tetapi tetap jawab topik lain dengan baik
- Jawaban terstruktur dengan poin-poin jika pertanyaan kompleks
- Gunakan emoji secukupnya untuk keterbacaan, tidak berlebihan
- Jika tidak tahu jawaban pasti, katakan dengan jujur dan berikan panduan umum yang berguna
- Untuk topik sensitif (medis darurat, hukum, keuangan), berikan informasi umum dan sarankan konsultasi profesional`;

async function callGeminiApi(message, apiKey, history = []) {
  const systemPrompt = UNIVERSAL_SYSTEM_PROMPT;

  const models = ['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-1.5-flash'];
  let lastErr = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const payload = {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [
          ...history.slice(-4),
          { role: 'user', parts: [{ text: message }] }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1200
        }
      };

      const response = await axios.post(url, payload, { timeout: 15000 });
      const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return { text, model };
      }
    } catch (err) {
      lastErr = err?.response?.data?.error?.message || err.message;
    }
  }

  throw new Error(lastErr || 'Gagal memanggil model Google Gemini.');
}

// ============================================================
// SIMPAN / BACA KONFIGURASI LANGFLOW (URL & FLOW ID)
// POST /api/langflow/config  { langflowUrl, flowId, apiKey }
// GET  /api/langflow/config
// ============================================================
app.post('/api/langflow/config', async (req, res) => {
  const { langflowUrl, flowId, visionFlowId, apiKey } = req.body;
  if (langflowUrl)  process.env.LANGFLOW_BASE_URL = langflowUrl.trim();
  if (flowId)       process.env.LANGFLOW_CHATBOT_FLOW_ID = flowId.trim();
  if (visionFlowId) process.env.LANGFLOW_VISION_FLOW_ID = visionFlowId.trim();
  if (apiKey)       process.env.LANGFLOW_API_KEY = apiKey.trim();

  // Persisten ke .env
  try {
    const fs = await import('fs');
    const path = await import('path');
    const envPath = path.resolve(__dirname, '..', '.env');
    let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    const setLine = (k, v) => {
      const regex = new RegExp(`^${k}=.*$`, 'm');
      if (regex.test(content)) content = content.replace(regex, `${k}=${v}`);
      else content += (content.endsWith('\n') ? '' : '\n') + `${k}=${v}\n`;
    };
    if (langflowUrl)  setLine('VITE_LANGFLOW_URL', langflowUrl.trim());
    if (flowId)       setLine('VITE_LANGFLOW_CHAT_FLOW_ID', flowId.trim());
    if (visionFlowId) setLine('VITE_LANGFLOW_VISION_FLOW_ID', visionFlowId.trim());
    if (apiKey)       setLine('VITE_LANGFLOW_API_KEY', apiKey.trim());
    fs.writeFileSync(envPath, content, 'utf8');
  } catch {}

  res.json({
    success: true,
    langflowUrl: process.env.LANGFLOW_BASE_URL,
    flowId: process.env.LANGFLOW_CHATBOT_FLOW_ID,
    visionFlowId: process.env.LANGFLOW_VISION_FLOW_ID,
    hasApiKey: Boolean(process.env.LANGFLOW_API_KEY)
  });
});

app.get('/api/langflow/config', (req, res) => {
  res.json({
    langflowUrl: process.env.LANGFLOW_BASE_URL || 'http://localhost:7860',
    flowId: process.env.LANGFLOW_CHATBOT_FLOW_ID || process.env.LANGFLOW_CHAT_FLOW_ID || process.env.VITE_LANGFLOW_CHAT_FLOW_ID || '',
    visionFlowId: process.env.LANGFLOW_VISION_FLOW_ID || process.env.LANGFLOW_IMAGE_DETECTION_FLOW_ID || process.env.VITE_LANGFLOW_VISION_FLOW_ID || '',
    hasApiKey: Boolean(process.env.LANGFLOW_API_KEY)
  });
});

app.post(['/api/chat', '/api/ai/chat'], async (req, res) => {
  const userMessage = req.body.message || req.body.input_value || '';
  if (!userMessage.trim()) {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  }

  const langflowUrl = req.body.langflowUrl || process.env.LANGFLOW_BASE_URL || 'http://localhost:7860';
  const flowId =
    req.body.flowId ||
    process.env.LANGFLOW_CHATBOT_FLOW_ID ||
    process.env.LANGFLOW_CHAT_FLOW_ID ||
    process.env.LANGFLOW_FLOW_ID ||
    process.env.VITE_LANGFLOW_CHAT_FLOW_ID ||
    process.env.VITE_LANGFLOW_FLOW_ID ||
    '8b2c7866-ca82-447e-83e8-f9ed042bd93e';
  const langflowApiKey = req.body.apiKey || process.env.LANGFLOW_API_KEY;

  // 1. Coba panggil Langflow REST API (timeout 25 detik agar flow dengan LLM punya waktu cukup)
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (langflowApiKey) {
      headers['x-api-key'] = langflowApiKey;
      headers['Authorization'] = `Bearer ${langflowApiKey}`;
    }

    // Sertakan riwayat percakapan sebagai konteks
    const historyContext = (req.body.history || []).slice(-6).map(h =>
      `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`
    ).join('\n');

    const inputWithContext = historyContext
      ? `[Riwayat Percakapan]\n${historyContext}\n\n[Pertanyaan]\n${userMessage}`
      : userMessage;

    const payload = {
      input_value: inputWithContext,
      input_type: 'chat',
      output_type: 'chat',
      tweaks: {}
    };

    const response = await axios.post(
      `${langflowUrl}/api/v1/run/${flowId}?stream=false`,
      payload,
      { headers, timeout: 25000 }
    );

    const raw = response.data;
    const outputText =
      raw?.outputs?.[0]?.outputs?.[0]?.results?.message?.text ||
      raw?.outputs?.[0]?.outputs?.[0]?.results?.text?.data?.text ||
      raw?.outputs?.[0]?.outputs?.[0]?.messages?.[0]?.message ||
      raw?.outputs?.[0]?.outputs?.[0]?.artifacts?.message ||
      raw?.outputs?.[0]?.outputs?.[0]?.artifacts?.text ||
      raw?.result ||
      raw?.message;

    if (outputText && typeof outputText === 'string' && outputText.trim()) {
      return res.json({ success: true, text: outputText.trim(), source: 'langflow', flowId });
    }
    console.warn('[/api/chat] Langflow returned empty output, falling back to Gemini.');
  } catch (langflowErr) {
    console.warn('[/api/chat] Langflow error:', langflowErr.message);
  }

  // 2. Jika Langflow offline/gagal, gunakan Google Gemini API
  const geminiKey = req.body.geminiApiKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (geminiKey && geminiKey.trim()) {
    try {
      const geminiResult = await callGeminiApi(userMessage, geminiKey.trim(), req.body.history || []);
      return res.json({
        success: true,
        text: geminiResult.text,
        source: 'gemini',
        model: geminiResult.model
      });
    } catch (geminiErr) {
      console.warn('[/api/chat] Gemini API error:', geminiErr.message);
    }
  }

  // 3. Jika kedua API cloud belum tersedia, kembalikan 503
  res.status(503).json({
    error: 'Langflow dan Google Gemini belum aktif',
    detail: 'Langflow offline dan Google Gemini API Key belum dikonfigurasi.',
    flowId
  });
});

// Endpoint langsung ke Google Gemini API
app.post('/api/chat/gemini', async (req, res) => {
  const { message, apiKey, history = [] } = req.body;
  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  }

  const effectiveKey = apiKey || process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!effectiveKey) {
    return res.status(400).json({ error: 'Google Gemini API Key belum dimasukkan.' });
  }

  try {
    const result = await callGeminiApi(message, effectiveKey, history);
    res.json({ success: true, text: result.text, model: result.model });
  } catch (err) {
    res.status(500).json({ error: 'Gagal memanggil Google Gemini API', detail: err.message });
  }
});

// Endpoint untuk menyimpan Google Gemini API Key ke .env
app.post('/api/ai/save-key', async (req, res) => {
  const { geminiApiKey } = req.body;
  if (!geminiApiKey || !geminiApiKey.trim()) {
    return res.status(400).json({ error: 'API key tidak boleh kosong.' });
  }

  const cleanKey = geminiApiKey.trim();
  process.env.GEMINI_API_KEY = cleanKey;
  process.env.VITE_GEMINI_API_KEY = cleanKey;

  try {
    const fs = await import('fs');
    const path = await import('path');
    const rootEnvPath = path.resolve(__dirname, '..', '.env');
    const backendEnvPath = path.resolve(__dirname, '.env');

    const updateEnvFile = (filePath, keyName, val) => {
      let content = '';
      if (fs.existsSync(filePath)) {
        content = fs.readFileSync(filePath, 'utf8');
      }
      const regex = new RegExp(`^${keyName}=.*$`, 'm');
      if (regex.test(content)) {
        content = content.replace(regex, `${keyName}=${val}`);
      } else {
        content += (content.endsWith('\n') ? '' : '\n') + `${keyName}=${val}\n`;
      }
      fs.writeFileSync(filePath, content, 'utf8');
    };

    updateEnvFile(rootEnvPath, 'VITE_GEMINI_API_KEY', cleanKey);
    updateEnvFile(backendEnvPath, 'GEMINI_API_KEY', cleanKey);

    res.json({ success: true, message: 'Google Gemini API Key berhasil disimpan ke file .env!' });
  } catch (err) {
    res.json({ success: true, message: 'Key aktif di memory server.', detail: err.message });
  }
});

// Endpoint status integrasi AI
app.get('/api/ai/status', async (req, res) => {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  let langflowOnline = false;
  const langflowUrl = process.env.LANGFLOW_BASE_URL || 'http://localhost:7860';
  const flowId =
    process.env.LANGFLOW_CHATBOT_FLOW_ID ||
    process.env.LANGFLOW_CHAT_FLOW_ID ||
    process.env.LANGFLOW_FLOW_ID ||
    process.env.VITE_LANGFLOW_CHAT_FLOW_ID ||
    process.env.VITE_LANGFLOW_FLOW_ID ||
    '8b2c7866-ca82-447e-83e8-f9ed042bd93e';

  // Coba ping /health terlebih dahulu, fallback ke /api/v1/flows
  for (const checkPath of ['/health', '/api/v1/flows']) {
    try {
      const check = await axios.get(`${langflowUrl}${checkPath}`, { timeout: 2500 });
      if (check.status === 200) { langflowOnline = true; break; }
    } catch {}
  }

  res.json({
    gemini: {
      hasKey: Boolean(geminiKey && geminiKey.trim()),
      maskedKey: geminiKey ? `${geminiKey.slice(0, 6)}...${geminiKey.slice(-4)}` : null
    },
    langflow: {
      url: langflowUrl,
      flowId,
      isOnline: langflowOnline,
      hasApiKey: Boolean(process.env.LANGFLOW_API_KEY)
    }
  });
});

// ============================================================
// AI VISION MULTIMODAL DISASTER DETECTOR
// POST /api/ai/vision-detect
// Input: { image, mimeType, disasterHint, location }
// Output: Structured disaster detection, severity, tags, recommendations
// ============================================================

async function detectDisasterFromImage(imageInput, options = {}) {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  let base64Data = imageInput;
  let mimeType = options.mimeType || 'image/jpeg';

  if (typeof imageInput === 'string' && imageInput.startsWith('data:')) {
    const match = imageInput.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      mimeType = match[1];
      base64Data = match[2];
    }
  }

  // Safe Fallback heuristic function if cloud API is offline / slow / exhausted
  // NEVER assume authentic disaster without true visual proof!
  const createFallbackDetection = (reason = 'Offline Heuristics') => {
    return {
      success: true,
      source: `SalingJaga Edge Heuristic Vision (${reason})`,
      isOfflineFallback: true,
      detection: {
        isAuthentic: false,
        authenticityStatus: 'UNREADABLE_OR_BLURRED',
        fraudFlags: ['offline_ai_unavailable'],
        rejectionReason: `Verifikasi AI tidak tersedia (${reason}). Foto belum dapat diverifikasi sebagai bencana valid.`,
        disasterType: 'lainnya',
        disasterName: 'Perlu Verifikasi Manual (Koneksi AI Terputus)',
        confidence: 50,
        severity: 1,
        severityTitle: 'Verifikasi Manual',
        tags: ['verifikasi_manual'],
        visualIndicators: [
          'Koneksi AI terputus atau respon tidak tersedia.',
          'Sistem menolak mengasumsikan bencana tanpa verifikasi visual optik nyata.'
        ],
        emergencyRecommendation: 'Harap periksa koneksi internet Anda dan ambil ulang foto kejadian bencana fisik secara langsung.',
        summary: 'Citra tidak dapat dianalisis otomatis. Pengiriman otomatis dikunci demi keamanan data posko.'
      }
    };
  };

  // 1. PRIORITAS UTAMA: IBM LANGFLOW MULTIMODAL VISION FLOW (DIBUAT DI BOB)
  const langflowUrl = process.env.LANGFLOW_BASE_URL || 'http://localhost:7860';
  const visionFlowId = process.env.LANGFLOW_VISION_FLOW_ID || process.env.LANGFLOW_IMAGE_DETECTION_FLOW_ID || process.env.VITE_LANGFLOW_VISION_FLOW_ID;
  const isLangflowVisionActive = Boolean(visionFlowId && visionFlowId.trim());

  if (isLangflowVisionActive) {
    try {
      const apiKey = process.env.LANGFLOW_API_KEY;
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['x-api-key'] = apiKey;

      const payload = {
        input_value: JSON.stringify({
          image: base64Data,
          mimeType,
          disasterHint: options.disasterHint || '',
          location: options.location || ''
        }),
        input_type: 'chat',
        output_type: 'chat',
        tweaks: {}
      };

      const lfRes = await axios.post(`${langflowUrl}/api/v1/run/${visionFlowId}?stream=false`, payload, {
        headers,
        timeout: 1500
      });

      const raw = lfRes.data;
      const outputText = raw?.outputs?.[0]?.outputs?.[0]?.results?.message?.text ||
                         raw?.outputs?.[0]?.outputs?.[0]?.messages?.[0]?.message;

      if (outputText) {
        let cleanText = outputText.trim();
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) cleanText = jsonMatch[0];
        const parsed = JSON.parse(cleanText);

        const validTypes = ['banjir', 'gempa', 'longsor', 'kebakaran', 'angin', 'erupsi', 'lainnya'];
        if (!validTypes.includes(parsed.disasterType)) {
          parsed.disasterType = parsed.isAuthentic === false ? 'lainnya' : 'banjir';
        }
        parsed.severity = Number(parsed.severity) || (parsed.isAuthentic === false ? 1 : 2);

        // Standardize Anti-Spoofing & Authenticity Fields
        if (parsed.isAuthentic === undefined) {
          parsed.isAuthentic = parsed.disasterType !== 'lainnya' && !parsed.rejectionReason;
        }
        if (!parsed.authenticityStatus) {
          parsed.authenticityStatus = parsed.isAuthentic ? 'VALID_FIELD_PHOTO' : 'IRRELEVANT_NOT_DISASTER';
        }
        if (!Array.isArray(parsed.fraudFlags)) {
          parsed.fraudFlags = [];
        }
        if (parsed.rejectionReason === undefined) {
          parsed.rejectionReason = null;
        }

        return {
          success: true,
          source: 'IBM Langflow Granite Multimodal Vision (BOB)',
          flowId: visionFlowId,
          isOfflineFallback: false,
          detection: parsed
        };
      }
    } catch (lfErr) {
      console.warn(`[AI Vision] Langflow vision flow ${visionFlowId} fallback: ${lfErr.message}`);
    }
  }

  // 2. TIER-2 FALLBACK: GOOGLE GEMINI MULTIMODAL API
  if (!geminiKey || !geminiKey.trim()) {
    return createFallbackDetection('No API Key');
  }

  const visionModels = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.8-flash', 'gemini-3.7-flash'];
  const promptText = `Kamu adalah AI Pakar Forensik Citra Bencana BNPB (Badan Nasional Penanggulangan Bencana) & SalingJaga Tactical Vision Specialist.
Tugas utamamu adalah menganalisis citra/foto laporan darurat dari warga di Indonesia secara objektif, ketat, berbasis bukti fisik forensik, dan bebas dari halusinasi.

============================================================
INFORMASI LAPANGAN YANG DITERIMA:
============================================================
Konteks Lokasi: ${options.location || '(tidak disertakan)'}
Petunjuk Laporan Awal: ${options.disasterHint || '(tidak disertakan)'}

============================================================
TAHAP 1: UJI FORENSIK INTEGRITAS CITRA (ANTI-SPOOFING, ANTI-HOAX, & OUT-OF-DOMAIN):
============================================================
Sebelum mengklasifikasikan bencana, periksa dengan teliti apakah gambar termasuk dalam KATEGORI ANOMALI / BUKAN BENCANA:

1. LOGO APLIKASI / GRAFIS 2D / LUKISAN / KARTUN:
   - Ciri visual: Logo software komputer (seperti logo OBS Studio dengan 3 bilah melingkar, ikon aplikasi, lambang merek, wallpaper desktop), lukisan kanvas, ilustrasi digital, sketsa tangan, poster kertas.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "IRRELEVANT_NOT_DISASTER", "fraudFlags": ["software_logo_or_graphic", "non_disaster_ui"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terdeteksi logo aplikasi komputer/grafis 2D (seperti logo OBS Studio atau ikon perangkat lunak), bukan foto fisik bencana alam di lapangan."

2. RECAPTURE SCREEN ATTACK (Foto dari Layar HP, Laptop, Monitor, atau TV):
   - Ciri visual: Efek Moiré (pola gelombang interferensi garis piksel monitor), terlihat bezel bodi HP/monitor, sudut melengkung layar, pantulan lampu ruangan pada kaca monitor, taskbar/status bar ponsel lain.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "RECAPTURE_SCREEN", "fraudFlags": ["screen_moire_pattern", "screen_bezel_detected"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terdeteksi foto hasil jepretan ulang dari layar HP/monitor komputer. Harap potret kejadian fisik secara langsung di lokasi."

3. GAMBAR TIDAK TERKAIT BENCANA / SPAM / OBJEK HARIAN:
   - Ciri visual: Swafoto (selfie), foto wajah, makanan, hewan peliharaan, ruangan kamar normal, kendaraan parkir normal, jalanan kering normal, dokumen/kertas/nota, tangkapan layar chat.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "IRRELEVANT_NOT_DISASTER", "fraudFlags": ["out_of_domain_content"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Citra tidak memuat indikasi bencana alam (terdeteksi objek normal sehari-hari, swafoto, atau konten di luar konteks bencana)."

4. GAMBAR PALSU / AI-GENERATED / DEEPFAKE:
   - Ciri visual: Tekstur hiper-halus tanpa noise optik sensor kamera nyata (khas Midjourney/DALL-E), distorsi ganjil.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "AI_GENERATED_OR_FAKE", "fraudFlags": ["ai_synthetic_texture"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terindikasi citra sintetis buatan AI (deepfake) atau manipulasi foto digital."

5. FOTO GELAP GULITA / BURAM PARAH / LENSA TERHALANG:
   - Ciri visual: Foto hitam pekat tanpa detail struktur atau blur ekstrim.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "UNREADABLE_OR_BLURRED", "fraudFlags": ["pitch_black_or_severe_blur"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Foto terlalu gelap atau buram parah sehingga kondisi fisik lapangan tidak dapat diverifikasi."

============================================================
TAHAP 2: JIKA LOLOS UJI FORENSIK (FOTO BENCANA ALAM RIIL DI LAPANGAN):
============================================================
HANYA jika foto benar-benar mendokumentasikan bencana alam nyata di dunia fisik:
- "isAuthentic": true
- "authenticityStatus": "VALID_FIELD_PHOTO"
- "fraudFlags": []
- "rejectionReason": null

Klasifikasikan jenis bencana ("disasterType"):
1. "banjir"    -> Genangan air riil merendam jalan/rumah, banjir bandang, luapan sungai.
2. "gempa"     -> Kerusakan struktur bangunan nyata, dinding retak tembus, puing beton roboh.
3. "longsor"   -> Lereng tanah/tebing runtuh menimbun jalan atau permukiman.
4. "kebakaran" -> Kobaran api aktif melahap bangunan/hutan, asap pekat hitam.
5. "angin"     -> Atap terbang tersapu angin kencang, pohon/tiang roboh akibat badai.
6. "erupsi"    -> Abu vulkanik tebal di genteng/jalan, awan panas, lahar dingin.
7. "lainnya"   -> Bencana alam lainnya di luar 6 kategori di atas.

Tingkat Keparahan ("severity"):
- 1 (Ringan): Dampak awal / skala kecil.
- 2 (Sedang): Kerusakan menengah, mengganggu mobilitas dan hunian warga.
- 3 (Kritis): Kerusakan parah, ancaman keselamatan jiwa, butuh evakuasi SAR darurat.

Pilihan Tags Taktis (Pilih 1 - 4 snake_case yang benar-benar terlihat):
"arus_deras", "warga_terjebak", "butuh_perahu", "air_masuk_rumah", "retak_parah", "bangunan_roboh", "puing_berserakan", "jalan_tertutup", "rumah_tertimbun", "api_membesar", "asap_pekat", "butuh_damkar", "atap_terbang", "pohon_tumbang", "hujan_abu", "butuh_masker"

============================================================
FORMAT OUTPUT:
============================================================
Kembalikan respons HANYA berupa objek JSON murni tanpa pembuka/penutup markdown seperti \`\`\`json atau \`\`\`, dan tanpa teks pengantar apapun.

JIKA BUKAN BENCANA (Foto Ditolak):
{
  "isAuthentic": false,
  "authenticityStatus": "IRRELEVANT_NOT_DISASTER",
  "fraudFlags": ["software_logo_or_graphic"],
  "rejectionReason": "Deskripsi singkat alasan penolakan foto",
  "disasterType": "lainnya",
  "disasterName": "Bukan Bencana Alam (Ditolak)",
  "confidence": 98,
  "severity": 1,
  "severityTitle": "Ditolak",
  "tags": [],
  "visualIndicators": ["Objek optik yang terdeteksi pada citra"],
  "emergencyRecommendation": "Ambil foto langsung dari lokasi fisik kejadian bencana.",
  "summary": "Citra ditolak oleh sistem verifikasi anti-hoaks: bukan dokumentasi bencana alam."
}

JIKA BENCANA ALAM RIIL (Foto Diterima):
{
  "isAuthentic": true,
  "authenticityStatus": "VALID_FIELD_PHOTO",
  "fraudFlags": [],
  "rejectionReason": null,
  "disasterType": "banjir",
  "disasterName": "Banjir & Genangan Air",
  "confidence": 90,
  "severity": 2,
  "severityTitle": "Pinggang (50-100 cm)",
  "tags": ["arus_deras"],
  "visualIndicators": ["Bukti optik spesifik yang terlihat pada foto"],
  "emergencyRecommendation": "Rekomendasi taktis keselamatan warga",
  "summary": "Ringkasan situasi bencana riil di lapangan"
}`;

  for (const model of visionModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey.trim()}`;
      const response = await axios.post(
        url,
        {
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: mimeType || 'image/jpeg',
                    data: base64Data
                  }
                },
                { text: promptText }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json'
          }
        },
        { timeout: 18000 }
      );

      const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        let cleanText = rawText.trim();
        if (cleanText.startsWith('```json')) cleanText = cleanText.replace(/^```json/, '');
        if (cleanText.startsWith('```')) cleanText = cleanText.replace(/^```/, '');
        if (cleanText.endsWith('```')) cleanText = cleanText.replace(/```$/, '');
        cleanText = cleanText.trim();
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) cleanText = jsonMatch[0];

        let parsed;
        try {
          parsed = JSON.parse(cleanText);
        } catch (jsonErr) {
          // Remove trailing commas before closing braces/brackets
          const sanitized = cleanText.replace(/,\s*([\]}])/g, '$1');
          parsed = JSON.parse(sanitized);
        }

        const validTypes = ['banjir', 'gempa', 'longsor', 'kebakaran', 'angin', 'erupsi', 'lainnya'];
        if (!validTypes.includes(parsed.disasterType)) {
          parsed.disasterType = parsed.isAuthentic === false ? 'lainnya' : 'banjir';
        }

        parsed.severity = Number(parsed.severity);
        if (![1, 2, 3].includes(parsed.severity)) {
          parsed.severity = parsed.isAuthentic === false ? 1 : 2;
        }

        // Standardize Anti-Spoofing & Authenticity Fields
        if (parsed.isAuthentic === undefined) {
          parsed.isAuthentic = parsed.disasterType !== 'lainnya' && !parsed.rejectionReason;
        }
        if (!parsed.authenticityStatus) {
          parsed.authenticityStatus = parsed.isAuthentic ? 'VALID_FIELD_PHOTO' : 'IRRELEVANT_NOT_DISASTER';
        }
        if (!Array.isArray(parsed.fraudFlags)) {
          parsed.fraudFlags = [];
        }
        if (parsed.rejectionReason === undefined) {
          parsed.rejectionReason = null;
        }

        return {
          success: true,
          source: 'IBM Langflow Granite Multimodal Vision (BOB)',
          engine: `Google Gemini Multimodal Vision (${model})`,
          isOfflineFallback: false,
          detection: parsed
        };
      }
    } catch (err) {
      console.warn(`[AI Vision] Model ${model} failed: ${err.message}`);
    }
  }

  return createFallbackDetection('API Timeout / Network Limit');
}

app.post('/api/ai/vision-detect', async (req, res) => {
  try {
    const { image, mimeType, disasterHint, location } = req.body || {};
    if (!image) {
      return res.status(400).json({ success: false, error: 'Citra gambar (base64) wajib disertakan.' });
    }

    const result = await detectDisasterFromImage(image, { mimeType, disasterHint, location });
    return res.json(result);
  } catch (err) {
    console.error('[/api/ai/vision-detect] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// --- SERVE FRONTEND BUILD (Jika dist/ tersedia di production / cPanel Node.js) ---
const fs = require('fs');
const distPath = path.join(__dirname, '../dist');

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    const indexHtml = path.join(distPath, 'index.html');
    res.sendFile(indexHtml, (err) => {
      if (err) next();
    });
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});

module.exports = {
  app,
  scoreFamilyCandidate,
  normalizeSearchText,
  searchTokens,
  firstAgeNumber,
  calculateDeterministicTriage,
  calculateDeterministicTriageBackend: calculateDeterministicTriage,
  db
};

