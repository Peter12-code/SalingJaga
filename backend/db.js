const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const uuidv4 = () => crypto.randomUUID();

// --- 1. INITIAL CURATED SEED DATA ---
const initialShelters = [
  // JAWA & BANTEN
  {
    id: uuidv4(),
    name: 'Yuni',
    nickname: 'Bu Yuni',
    ageEstimate: 'Sekitar 65 tahun',
    origin: 'Ciledug Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Pengungsian GOR Dimyati',
    wilayah: 'Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Evakuasi Ciledug Indah RW 06',
    companions: 'Sendiri',
    notes: 'Agak linglung, lansia hipertensi',
    isVerified: 1,
    poskoCoordinator: 'Bpk. Ahmad (Satgas BPBD Tangerang)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum, Pos Medis Lapangan, Tenda Lansia',
    poskoLocationDetail: 'GOR Dimyati, Jl. Dimyati No. 1 Tangerang',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Budi Santoso',
    nickname: 'Budi',
    ageEstimate: '32 tahun',
    origin: 'Periuk Jaya, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Siaga Banjir Periuk',
    wilayah: 'Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Tanggul Kali Ledug Periuk',
    companions: 'Istri dan 1 anak balita',
    notes: 'Rumah terendam 1.8m, butuh popok bayi',
    isVerified: 1,
    poskoCoordinator: 'Ibu Siti (Relawan PMI)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Utama BNPB, Ambulans Siaga, MCK Portabel',
    poskoLocationDetail: 'Halaman Kantor Camat Periuk',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Anisa',
    nickname: 'Ica',
    ageEstimate: '8 tahun',
    origin: 'Sukasari, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Evakuasi Balai Warga Ciledug',
    wilayah: 'Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Atap ruko Pasar Lama',
    companions: 'Terpisah dari orang tua',
    notes: 'Mencari ibunya (Sri Wahyuni)',
    isVerified: 0,
    poskoCoordinator: 'Ust. Fauzi (Dapur Umum)',
    poskoContact: '117',
    poskoFacilities: 'Ruang Ramah Anak, Trauma Healing, Logistik',
    poskoLocationDetail: 'Balai Warga RW 04 Ciledug',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Suparman',
    nickname: 'Pak Parman',
    ageEstimate: '70 tahun',
    origin: 'Ciledug Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Pengungsian GOR Dimyati',
    wilayah: 'Tangerang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Evakuasi Ciledug Indah',
    companions: 'Istri (Yuni)',
    notes: 'Sakit asma, butuh inhaler',
    isVerified: 1,
    poskoCoordinator: 'Bpk. Ahmad (Satgas BPBD)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum, Pos Medis Lapangan',
    poskoLocationDetail: 'GOR Dimyati, Jl. Dimyati No. 1 Tangerang',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  // SUMATERA
  {
    id: uuidv4(),
    name: 'Dewi Sartika',
    nickname: 'Dewi',
    ageEstimate: '28 tahun',
    origin: 'Koto Tuo, Kab. Agam',
    provinsi: 'Sumatera Barat',
    pulau: 'Sumatera',
    currentShelter: 'Posko Utama Erupsi Marapi Bukittinggi',
    wilayah: 'Agam',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Bantaran Sungai Batang Anai',
    companions: 'Anak (1 tahun)',
    notes: 'Penyintas banjir lahar dingin Gunung Marapi',
    isVerified: 1,
    poskoCoordinator: 'Bpk. Hendra (BPBD Kab. Agam)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum PMI, Posko Kesehatan Terpadu, Masker N95',
    poskoLocationDetail: 'Lapangan Kantin Wirabuana, Bukittinggi',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Bambang Irawan',
    nickname: 'Bambang',
    ageEstimate: '60 tahun',
    origin: 'Pantai Muaro, Kota Padang',
    provinsi: 'Sumatera Barat',
    pulau: 'Sumatera',
    currentShelter: 'Posko Komando BNPB Padang Barat',
    wilayah: 'Padang',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Pusat gempa Padang pesisir',
    companions: 'Sendiri',
    notes: 'Luka jahitan di lengan, butuh perawatan luka harian',
    isVerified: 1,
    poskoCoordinator: 'Kapten Yudi (SAR Padang)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Bedah Lapangan, Genset Darurat, Logistik Makanan',
    poskoLocationDetail: 'Pelataran GOR H. Agus Salim, Padang',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  // BALI & NUSA TENGGARA
  {
    id: uuidv4(),
    name: 'Maria Magdalena',
    nickname: 'Mama Maria',
    ageEstimate: '54 tahun',
    origin: 'Desa Dulipali, Flores Timur',
    provinsi: 'Nusa Tenggara Timur',
    pulau: 'Nusa Tenggara & Bali',
    currentShelter: 'Posko Pengungsian Konga Flores Timur',
    wilayah: 'Flores Timur',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Zona Merah 7km Erupsi Lewotobi',
    companions: '3 Cucu',
    notes: 'Mengalami ISPA akibat debu vulkanik tebal, butuh nebulizer',
    isVerified: 1,
    poskoCoordinator: 'Frater Thomas (Relawan Caritas & Tagana)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Ramah Anak, Pos Medis Dinkes NTT, Air Bersih Tangki',
    poskoLocationDetail: 'Kompleks Paroki Konga, Kec. Titehena',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    name: 'Petrus Da Silva',
    nickname: 'Piter',
    ageEstimate: '39 tahun',
    origin: 'Kecamatan Wulanggitang, Flores Timur',
    provinsi: 'Nusa Tenggara Timur',
    pulau: 'Nusa Tenggara & Bali',
    currentShelter: 'Posko Tanggap Darurat Lewolaga',
    wilayah: 'Flores Timur',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Jalan Trans Flores KM 12',
    companions: 'Istri dan Kakak',
    notes: 'Kondisi stabil, bertugas membantu distribusi air bersih',
    isVerified: 1,
    poskoCoordinator: 'Ibu Veronika (Satgas BPBD NTT)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Lapangan TNI, Tenda Keluarga BNPB',
    poskoLocationDetail: 'Lapangan Sepak Bola Lewolaga, Flores Timur',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  // KALIMANTAN
  {
    id: uuidv4(),
    name: 'Lia Lestari',
    nickname: 'Lia',
    ageEstimate: '31 tahun',
    origin: 'Sungai Kunjang, Samarinda',
    provinsi: 'Kalimantan Timur',
    pulau: 'Kalimantan',
    currentShelter: 'Posko Darurat GOR Segiri Samarinda',
    wilayah: 'Samarinda',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Kawasan Karhutla Palaran',
    companions: 'Sendiri',
    notes: 'Sesak napas karena kabut asap karhutla pekat',
    isVerified: 1,
    poskoCoordinator: 'Bpk. Ridwan (BPBD Kaltim)',
    poskoContact: '117',
    poskoFacilities: 'Tabung Oksigen Terpusat, Masker Carbon, Ruang AC Evakuasi',
    poskoLocationDetail: 'GOR Segiri, Jl. Kesuma Bangsa Samarinda',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  },
  // SULAWESI
  {
    id: uuidv4(),
    name: 'Rusli Mokodompit',
    nickname: 'Pak Rusli',
    ageEstimate: '48 tahun',
    origin: 'Kecamatan Dolo Selatan, Kab. Sigi',
    provinsi: 'Sulawesi Tengah',
    pulau: 'Sulawesi',
    currentShelter: 'Posko Siaga Bencana Dolo Sigi',
    wilayah: 'Sigi',
    arrivalTime: new Date().toISOString(),
    pickupLocation: 'Jembatan Gumbasa',
    companions: 'Istri dan 2 Anak Remaja',
    notes: 'Rumah tertimbun lumpur banjir bandang, butuh pakaian dan selimut',
    isVerified: 1,
    poskoCoordinator: 'Bpk. Arfan (Tagana Sigi)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum Kemensos, Tenda Pengungsi BNPB',
    poskoLocationDetail: 'Halaman Kantor Camat Dolo Selatan, Sigi',
    timestamp: new Date().toISOString(),
    created_at: new Date().toISOString()
  }
];

const initialMissing = [
  {
    id: uuidv4(),
    fullName: 'Sri Wahyuni',
    nickname: 'Bu Yuni',
    age: 'Sekitar 60 tahun',
    origin: 'Ciledug Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    lastKnownLocation: 'Komplek Ciledug Indah RW 06',
    lastKnownTime: 'Kemarin sore saat air naik 1.5 meter',
    lastClothing: 'Daster batik ungu motif bunga',
    notes: 'Terpisah saat perahu evakuasi merapat di tanggul Angke.',
    relationship: 'Ibu Kandung',
    reporterContact: '0812-4455-8890',
    status: 'Pencarian dibuat',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: 'user1',
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    fullName: 'Budi Santoso',
    nickname: 'Budi',
    age: '32 tahun',
    origin: 'Periuk Jaya, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    lastKnownLocation: 'Pintu Air Kali Ledug Periuk',
    lastKnownTime: 'Pagi hari saat tanggul rembes',
    lastClothing: 'Kaos hitam celana jeans pendek',
    notes: 'Membantu membendung air bersama warga.',
    relationship: 'Suami',
    reporterContact: '0898-7654-3210',
    status: 'Kecocokan terkonfirmasi',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: 'user2',
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    fullName: 'Anisa',
    nickname: 'Ica',
    age: '8 tahun',
    origin: 'Sukasari, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    lastKnownLocation: 'Ruko Pasar Lama Sukasari',
    lastKnownTime: 'Kemarin siang',
    lastClothing: 'Seragam sekolah merah putih',
    notes: 'Terpisah dari keluarga saat kebakaran ruko.',
    relationship: 'Anak',
    reporterContact: '0811-2233-4455',
    status: 'Pencarian dibuat',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: 'user3',
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    fullName: 'Dewi Sartika',
    nickname: 'Dewi',
    age: '28 tahun',
    origin: 'Koto Tuo, Kab. Agam',
    provinsi: 'Sumatera Barat',
    pulau: 'Sumatera',
    lastKnownLocation: 'Lembah Anai / Batang Anai',
    lastKnownTime: 'Sore saat banjir lahar dingin menerjang jalan raya',
    lastClothing: 'Jilbab cokelat, jaket parasut biru',
    notes: 'Sedang dalam perjalanan darat dari Padang Panjang menuju Agam.',
    relationship: 'Istri',
    reporterContact: '0813-4455-6677',
    status: 'Pencarian dibuat',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: 'user5',
    created_at: new Date().toISOString()
  },
  {
    id: uuidv4(),
    fullName: 'Yohanes Belawa',
    nickname: 'Anis',
    age: '42 tahun',
    origin: 'Desa Klatanlo, Flores Timur',
    provinsi: 'Nusa Tenggara Timur',
    pulau: 'Nusa Tenggara & Bali',
    lastKnownLocation: 'Lereng Gunung Lewotobi Laki-laki',
    lastKnownTime: 'Malam saat erupsi eksplosif terjadi',
    lastClothing: 'Kaos abu-abu dan celana kain panjang hitam',
    notes: 'Mencoba menyelamatkan ternak sapi saat hujan kerikil vulkanik.',
    relationship: 'Saudara Kandung',
    reporterContact: '0821-9988-7766',
    status: 'Pencarian dibuat',
    timestamp: new Date().toISOString(),
    version: 1,
    userId: 'user6',
    created_at: new Date().toISOString()
  }
];

// --- 2. ATTEMPT SQLITE INITIALIZATION WITH SAFE CATCH ---
let db = null;
let isSqlite = false;

try {
  const Database = require('better-sqlite3');
  const dbPath = path.join(__dirname, 'salingjaga.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  // CREATE TABLES IF NOT EXIST
  db.exec(`
    CREATE TABLE IF NOT EXISTS shelter_registrations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nickname TEXT,
      ageEstimate TEXT,
      origin TEXT,
      provinsi TEXT,
      pulau TEXT,
      currentShelter TEXT NOT NULL,
      wilayah TEXT,
      arrivalTime TEXT,
      pickupLocation TEXT,
      companions TEXT,
      notes TEXT,
      isVerified INTEGER DEFAULT 0,
      poskoCoordinator TEXT,
      poskoContact TEXT,
      poskoFacilities TEXT,
      poskoLocationDetail TEXT,
      timestamp TEXT,
      claimNotice TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS missing_persons (
      id TEXT PRIMARY KEY,
      fullName TEXT NOT NULL,
      nickname TEXT,
      age TEXT,
      origin TEXT,
      provinsi TEXT,
      pulau TEXT,
      lastKnownLocation TEXT,
      lastKnownTime TEXT,
      lastClothing TEXT,
      notes TEXT,
      relationship TEXT,
      reporterContact TEXT,
      status TEXT DEFAULT 'Pencarian dibuat',
      timestamp TEXT,
      version INTEGER DEFAULT 1,
      userId TEXT DEFAULT 'warga',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS community_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      report_id TEXT NOT NULL,
      voter_id TEXT NOT NULL,
      vote TEXT NOT NULL,
      reason TEXT,
      distance_km REAL,
      witness_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(report_id, voter_id)
    );

    CREATE TABLE IF NOT EXISTS laporan (
      id TEXT PRIMARY KEY,
      jenis TEXT,
      lokasi TEXT,
      provinsi TEXT,
      pulau TEXT,
      lat REAL,
      lng REAL,
      deskripsi TEXT,
      pelapor TEXT,
      noHp TEXT,
      foto TEXT,
      waktu TEXT,
      status TEXT DEFAULT 'Menunggu Konfirmasi',
      statusValidasi TEXT DEFAULT 'Menunggu Validasi',
      verified INTEGER DEFAULT 0,
      voteYaCount INTEGER DEFAULT 0,
      voteTidakCount INTEGER DEFAULT 0,
      witnessLogs TEXT,
      analisisAI TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS national_store (
      key TEXT PRIMARY KEY,
      data TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try {
    db.exec("ALTER TABLE shelter_registrations ADD COLUMN claimNotice TEXT;");
  } catch (err) {}

  const extraLaporanCols = [
    "ALTER TABLE laporan ADD COLUMN jumlahWarga INTEGER DEFAULT 0",
    "ALTER TABLE laporan ADD COLUMN kebutuhan TEXT",
    "ALTER TABLE laporan ADD COLUMN balitaDanLansia INTEGER DEFAULT 0",
    "ALTER TABLE laporan ADD COLUMN korbanLuka INTEGER DEFAULT 0",
    "ALTER TABLE laporan ADD COLUMN wargaMengungsi INTEGER DEFAULT 0",
    "ALTER TABLE laporan ADD COLUMN wilayah TEXT DEFAULT 'Tangerang'",
    "ALTER TABLE laporan ADD COLUMN aksesLokasi TEXT DEFAULT 'Terbuka'",
    "ALTER TABLE laporan ADD COLUMN isOfficial INTEGER DEFAULT 0",
    "ALTER TABLE laporan ADD COLUMN rawData TEXT"
  ];
  extraLaporanCols.forEach(cmd => {
    try { db.exec(cmd); } catch (e) {}
  });

  // SEED IF EMPTY
  const shelterCount = db.prepare('SELECT COUNT(*) as count FROM shelter_registrations').get().count;
  if (shelterCount === 0) {
    console.log('[SQLite] Inisialisasi awal data pengungsi lintas pulau...');
    const insertShelter = db.prepare(`
      INSERT INTO shelter_registrations (
        id, name, nickname, ageEstimate, origin, provinsi, pulau,
        currentShelter, wilayah, arrivalTime, pickupLocation, companions,
        notes, isVerified, poskoCoordinator, poskoContact, poskoFacilities,
        poskoLocationDetail, timestamp
      ) VALUES (
        @id, @name, @nickname, @ageEstimate, @origin, @provinsi, @pulau,
        @currentShelter, @wilayah, @arrivalTime, @pickupLocation, @companions,
        @notes, @isVerified, @poskoCoordinator, @poskoContact, @poskoFacilities,
        @poskoLocationDetail, @timestamp
      )
    `);
    const insertManyShelters = db.transaction((rows) => {
      for (const row of rows) insertShelter.run(row);
    });
    insertManyShelters(initialShelters);
  }

  const missingCount = db.prepare('SELECT COUNT(*) as count FROM missing_persons').get().count;
  if (missingCount === 0) {
    console.log('[SQLite] Inisialisasi awal data warga hilang lintas pulau...');
    const insertMissing = db.prepare(`
      INSERT INTO missing_persons (
        id, fullName, nickname, age, origin, provinsi, pulau,
        lastKnownLocation, lastKnownTime, lastClothing, notes,
        relationship, reporterContact, status, timestamp, version, userId
      ) VALUES (
        @id, @fullName, @nickname, @age, @origin, @provinsi, @pulau,
        @lastKnownLocation, @lastKnownTime, @lastClothing, @notes,
        @relationship, @reporterContact, @status, @timestamp, @version, @userId
      )
    `);
    const insertManyMissing = db.transaction((rows) => {
      for (const row of rows) insertMissing.run(row);
    });
    insertManyMissing(initialMissing);
  }

  isSqlite = true;
  console.log('[DB] Menggunakan SQLite database engine (better-sqlite3).');
} catch (sqliteErr) {
  console.warn('[DB] SQLite (better-sqlite3) tidak dapat dimuat di server host ini:', sqliteErr.message);
  console.log('[DB] Beralih otomatis ke Zero-Dependency File-Based JSON Persistence.');
  isSqlite = false;
  db = null;
}

// --- 3. JSON FALLBACK PERSISTENCE ENGINE ---
const jsonFilePath = path.join(__dirname, 'salingjaga_data.json');
let fallbackStore = {
  shelter_registrations: [...initialShelters],
  missing_persons: [...initialMissing],
  community_votes: [],
  laporan: [],
  national_store: {}
};

if (!isSqlite) {
  // Load existing data from file if available
  if (fs.existsSync(jsonFilePath)) {
    try {
      const content = fs.readFileSync(jsonFilePath, 'utf8');
      const loaded = JSON.parse(content);
      fallbackStore = {
        shelter_registrations: loaded.shelter_registrations || [...initialShelters],
        missing_persons: loaded.missing_persons || [...initialMissing],
        community_votes: loaded.community_votes || [],
        laporan: loaded.laporan || [],
        national_store: loaded.national_store || {}
      };
      console.log('[DB-Fallback] Memuat data persisten dari salingjaga_data.json');
    } catch (e) {
      console.warn('[DB-Fallback] Gagal membaca salingjaga_data.json, menggunakan data awal default:', e.message);
    }
  } else {
    // Write default seed data to disk
    try {
      fs.writeFileSync(jsonFilePath, JSON.stringify(fallbackStore, null, 2), 'utf8');
      console.log('[DB-Fallback] File salingjaga_data.json berhasil dibuat.');
    } catch (e) {
      console.warn('[DB-Fallback] Tidak dapat menulis file persisten:', e.message);
    }
  }
}

function persistFallbackData() {
  if (isSqlite) return;
  try {
    fs.writeFileSync(jsonFilePath, JSON.stringify(fallbackStore, null, 2), 'utf8');
  } catch (err) {
    console.error('[DB-Fallback] Gagal menyimpan ke disk:', err.message);
  }
}

// --- 3.5. REMOTE / CLOUD MYSQL ADAPTER (cPanel / AWS / Supabase / Cloud DB) ---
let mysqlPool = null;
let isMysql = false;

if (process.env.DB_HOST && (process.env.DB_NAME || process.env.DB_USER)) {
  try {
    const mysql = require('mysql2/promise');
    mysqlPool = mysql.createPool({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'salingjaga',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 8000
    });
    isMysql = true;
    console.log(`[DB-Remote] Mengaktifkan koneksi ke Remote MySQL: ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`);
  } catch (err) {
    console.warn('[DB-Remote] Inisialisasi pool MySQL gagal:', err.message);
  }
}

function asyncMysqlWrite(sql, params = []) {
  if (!mysqlPool) return;
  mysqlPool.query(sql, params).catch(err => {
    console.warn('[DB-Remote Write Warning]:', err.message);
  });
}

// Hydrate on startup jika MySQL terhubung
if (mysqlPool) {
  (async () => {
    try {
      const [shelters] = await mysqlPool.query('SELECT * FROM shelter_registrations LIMIT 500');
      if (shelters && shelters.length > 0) {
        console.log(`[DB-Remote] Berhasil mensinkronkan ${shelters.length} data pengungsi dari MySQL Cloud.`);
        if (isSqlite && db) {
          const insertStmt = db.prepare(`
            INSERT OR REPLACE INTO shelter_registrations (
              id, name, nickname, ageEstimate, origin, provinsi, pulau,
              currentShelter, wilayah, arrivalTime, pickupLocation, companions,
              notes, isVerified, poskoCoordinator, poskoContact, poskoFacilities,
              poskoLocationDetail, timestamp, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);
          const syncMany = db.transaction((rows) => {
            for (const r of rows) {
              insertStmt.run(
                r.id, r.name, r.nickname, r.ageEstimate, r.origin, r.provinsi, r.pulau,
                r.currentShelter, r.wilayah, r.arrivalTime, r.pickupLocation, r.companions,
                r.notes, r.isVerified ? 1 : 0, r.poskoCoordinator, r.poskoContact, r.poskoFacilities,
                r.poskoLocationDetail, r.timestamp, r.created_at || new Date().toISOString()
              );
            }
          });
          syncMany(shelters);
        }
      }
    } catch (err) {
      console.warn('[DB-Remote] Gagal hidrasi awal dari MySQL:', err.message);
    }
  })();
}

// --- 4. EXPORT UNIFIED REPOSITORY INTERFACE ---
module.exports = {
  db,
  isSqlite,

  // Shelter Registrations
  getShelterRegistrations: ({ query = '', shelter = '', wilayah = '', pulau = '', provinsi = '' } = {}) => {
    if (isSqlite) {
      let sql = 'SELECT * FROM shelter_registrations WHERE 1=1';
      const params = [];

      if (pulau && pulau !== 'Semua Pulau' && pulau !== 'Semua Wilayah') {
        sql += ' AND pulau = ?';
        params.push(pulau);
      }
      if (provinsi && provinsi !== 'Semua Provinsi') {
        sql += ' AND provinsi = ?';
        params.push(provinsi);
      }
      if (wilayah) {
        sql += ' AND (LOWER(wilayah) = LOWER(?) OR LOWER(currentShelter) LIKE LOWER(?))';
        params.push(wilayah, `%${wilayah}%`);
      }
      if (shelter && shelter !== 'Semua Posko') {
        sql += ' AND currentShelter = ?';
        params.push(shelter);
      }
      if (query) {
        sql += ' AND (LOWER(name) LIKE LOWER(?) OR LOWER(nickname) LIKE LOWER(?) OR LOWER(origin) LIKE LOWER(?))';
        const q = `%${query}%`;
        params.push(q, q, q);
      }

      sql += ' ORDER BY created_at DESC';
      return db.prepare(sql).all(...params).map(r => {
        let parsedNotice = null;
        if (r.claimNotice) {
          try {
            parsedNotice = typeof r.claimNotice === 'string' ? JSON.parse(r.claimNotice) : r.claimNotice;
          } catch {
            parsedNotice = null;
          }
        }
        return {
          ...r,
          isVerified: Boolean(r.isVerified),
          claimNotice: parsedNotice
        };
      });
    }

    // JSON Fallback
    let list = fallbackStore.shelter_registrations || [];
    if (pulau && pulau !== 'Semua Pulau' && pulau !== 'Semua Wilayah') {
      list = list.filter(r => (r.pulau || '').toLowerCase() === pulau.toLowerCase());
    }
    if (provinsi && provinsi !== 'Semua Provinsi') {
      list = list.filter(r => (r.provinsi || '').toLowerCase() === provinsi.toLowerCase());
    }
    if (wilayah) {
      const w = wilayah.toLowerCase();
      list = list.filter(r => (r.wilayah || '').toLowerCase() === w || (r.currentShelter || '').toLowerCase().includes(w));
    }
    if (shelter && shelter !== 'Semua Posko') {
      list = list.filter(r => (r.currentShelter || '') === shelter);
    }
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(r =>
        (r.name || '').toLowerCase().includes(q) ||
        (r.nickname || '').toLowerCase().includes(q) ||
        (r.origin || '').toLowerCase().includes(q)
      );
    }

    return list.slice().sort((a, b) => new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0)).map(r => ({
      ...r,
      isVerified: Boolean(r.isVerified)
    }));
  },

  createShelterRegistration: (data) => {
    const id = data.id || uuidv4();
    if (isSqlite) {
      const stmt = db.prepare(`
        INSERT INTO shelter_registrations (
          id, name, nickname, ageEstimate, origin, provinsi, pulau,
          currentShelter, wilayah, arrivalTime, pickupLocation, companions,
          notes, isVerified, poskoCoordinator, poskoContact, poskoFacilities,
          poskoLocationDetail, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        id,
        data.name,
        data.nickname || '',
        data.ageEstimate || '',
        data.origin || '',
        data.provinsi || 'Nasional',
        data.pulau || 'Indonesia',
        data.currentShelter,
        data.wilayah || 'Tangerang',
        data.arrivalTime || new Date().toISOString(),
        data.pickupLocation || '',
        data.companions || '',
        data.notes || '',
        data.isVerified ? 1 : 0,
        data.poskoCoordinator || 'Satgas Posko',
        data.poskoContact || '117',
        data.poskoFacilities || 'Tenda Pengungsi, Dapur Umum',
        data.poskoLocationDetail || '',
        data.timestamp || new Date().toISOString()
      );

      asyncMysqlWrite(`
        INSERT INTO shelter_registrations (
          id, name, nickname, ageEstimate, origin, provinsi, pulau,
          currentShelter, wilayah, arrivalTime, pickupLocation, companions,
          notes, isVerified, poskoCoordinator, poskoContact, poskoFacilities,
          poskoLocationDetail, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE name=VALUES(name), currentShelter=VALUES(currentShelter), notes=VALUES(notes)
      `, [
        id, data.name, data.nickname || '', data.ageEstimate || '', data.origin || '',
        data.provinsi || 'Nasional', data.pulau || 'Indonesia', data.currentShelter,
        data.wilayah || 'Tangerang', data.arrivalTime || new Date().toISOString(),
        data.pickupLocation || '', data.companions || '', data.notes || '',
        data.isVerified ? 1 : 0, data.poskoCoordinator || 'Satgas Posko',
        data.poskoContact || '117', data.poskoFacilities || 'Tenda Pengungsi, Dapur Umum',
        data.poskoLocationDetail || '', data.timestamp || new Date().toISOString()
      ]);

      return db.prepare('SELECT * FROM shelter_registrations WHERE id = ?').get(id);
    }

    // JSON Fallback
    const item = {
      id,
      name: data.name,
      nickname: data.nickname || '',
      ageEstimate: data.ageEstimate || '',
      origin: data.origin || '',
      provinsi: data.provinsi || 'Nasional',
      pulau: data.pulau || 'Indonesia',
      currentShelter: data.currentShelter,
      wilayah: data.wilayah || 'Tangerang',
      arrivalTime: data.arrivalTime || new Date().toISOString(),
      pickupLocation: data.pickupLocation || '',
      companions: data.companions || '',
      notes: data.notes || '',
      isVerified: data.isVerified ? 1 : 0,
      poskoCoordinator: data.poskoCoordinator || 'Satgas Posko',
      poskoContact: data.poskoContact || '117',
      poskoFacilities: data.poskoFacilities || 'Tenda Pengungsi, Dapur Umum',
      poskoLocationDetail: data.poskoLocationDetail || '',
      timestamp: data.timestamp || new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    fallbackStore.shelter_registrations.unshift(item);
    persistFallbackData();
    return { ...item, isVerified: Boolean(item.isVerified) };
  },

  verifyShelterRegistration: ({ id, isVerified = true, adminId = 'satgas-posko' }) => {
    const verifiedInt = isVerified ? 1 : 0;
    if (isSqlite) {
      db.prepare('UPDATE shelter_registrations SET isVerified = ? WHERE id = ?').run(verifiedInt, id);
      const updated = db.prepare('SELECT * FROM shelter_registrations WHERE id = ?').get(id);
      return { success: true, refugee: updated ? { ...updated, isVerified: Boolean(updated.isVerified) } : null };
    }
    const idx = (fallbackStore.shelter_registrations || []).findIndex(r => r.id === id);
    if (idx !== -1) {
      fallbackStore.shelter_registrations[idx].isVerified = verifiedInt;
      persistFallbackData();
      return { success: true, refugee: { ...fallbackStore.shelter_registrations[idx], isVerified: Boolean(verifiedInt) } };
    }
    return { success: false, error: 'Pengungsi tidak ditemukan.' };
  },

  // Claim & Hubungkan Keluarga (Warga -> BPBD)
  claimShelterCandidate: ({ candidateId, candidateName, candidateNickname, currentShelter, wilayah, reporterName, reporterPhone, relation, reportId }) => {
    let candidate = null;
    if (isSqlite) {
      if (candidateId) {
        candidate = db.prepare('SELECT * FROM shelter_registrations WHERE id = ?').get(candidateId);
      }
      if (!candidate && (candidateName || candidateId)) {
        const searchName = candidateName || candidateId;
        candidate = db.prepare('SELECT * FROM shelter_registrations WHERE LOWER(name) = LOWER(?) OR LOWER(nickname) = LOWER(?)').get(searchName, searchName);
      }
      if (!candidate && candidateId) {
        const all = db.prepare('SELECT * FROM shelter_registrations').all();
        candidate = all.find(c => candidateId.includes(c.id) || (c.name && candidateId.toLowerCase().includes(c.name.toLowerCase())));
      }
    } else {
      candidate = (fallbackStore.shelter_registrations || []).find(c => c.id === candidateId || (candidateName && c.name.toLowerCase() === candidateName.toLowerCase()));
    }

    const cName = candidate ? candidate.name : (candidateName || 'Pengungsi Posko');
    const cNick = candidate ? (candidate.nickname || '') : (candidateNickname || '');
    const cShelter = candidate ? candidate.currentShelter : (currentShelter || 'Posko Pengungsian GOR Dimyati');
    const cWil = candidate ? (candidate.wilayah || 'Tangerang') : (wilayah || 'Tangerang');

    const claimNotice = {
      id: 'claim-' + Date.now(),
      candidateId: candidate ? candidate.id : (candidateId || 'cand-' + Date.now()),
      candidateName: cName,
      candidateNickname: cNick,
      currentShelter: cShelter,
      wilayah: cWil,
      reporterName: reporterName || 'Warga Pelapor',
      reporterPhone: reporterPhone || '-',
      relation: relation || 'Keluarga',
      reportId: reportId || null,
      claimedAt: new Date().toISOString(),
      status: 'pending'
    };

    if (isSqlite) {
      if (candidate) {
        db.prepare('UPDATE shelter_registrations SET claimNotice = ? WHERE id = ?').run(JSON.stringify(claimNotice), candidate.id);
      } else {
        const newId = candidateId || ('reg-' + Date.now());
        db.prepare(`
          INSERT INTO shelter_registrations (id, name, nickname, currentShelter, wilayah, claimNotice, timestamp, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `).run(newId, cName, cNick, cShelter, cWil, JSON.stringify(claimNotice), new Date().toISOString());
      }
      if (reportId) {
        try {
          db.prepare("UPDATE missing_persons SET status = 'Kecocokan terkonfirmasi' WHERE id = ?").run(reportId);
        } catch (e) {}
      }
    }

    if (fallbackStore.shelter_registrations) {
      const idx = fallbackStore.shelter_registrations.findIndex(c => c.id === (candidate ? candidate.id : candidateId));
      if (idx !== -1) {
        fallbackStore.shelter_registrations[idx].claimNotice = claimNotice;
      } else {
        fallbackStore.shelter_registrations.push({
          id: candidateId || ('reg-' + Date.now()),
          name: cName,
          nickname: cNick,
          currentShelter: cShelter,
          wilayah: cWil,
          claimNotice
        });
      }
      persistFallbackData();
    }

    return {
      success: true,
      claim: claimNotice,
      candidate: candidate ? { ...candidate, claimNotice } : { id: candidateId, name: cName, currentShelter: cShelter, wilayah: cWil, claimNotice }
    };
  },

  getFamilyClaims: ({ wilayah = '' } = {}) => {
    let list = [];
    if (isSqlite) {
      const rows = db.prepare("SELECT * FROM shelter_registrations WHERE claimNotice IS NOT NULL AND claimNotice != ''").all();
      list = rows.map(r => {
        let parsed = null;
        try {
          parsed = typeof r.claimNotice === 'string' ? JSON.parse(r.claimNotice) : r.claimNotice;
        } catch (e) {}
        if (!parsed) return null;
        return {
          ...parsed,
          candidateId: parsed.candidateId || r.id,
          candidateName: parsed.candidateName || r.name,
          currentShelter: parsed.currentShelter || r.currentShelter,
          wilayah: parsed.wilayah || r.wilayah || 'Tangerang',
          candidate: { ...r, isVerified: Boolean(r.isVerified) }
        };
      }).filter(Boolean);
    } else {
      list = (fallbackStore.shelter_registrations || [])
        .filter(r => r.claimNotice)
        .map(r => ({ ...r.claimNotice, candidate: r }));
    }

    if (wilayah && wilayah !== 'semua' && wilayah !== 'Nasional' && wilayah !== 'all') {
      const cleanW = wilayah.replace(/^(bpbd\s+)?(kota|kabupaten)\s+/i, '').trim().toLowerCase();
      list = list.filter(c => {
        const cWil = (c.wilayah || '').toLowerCase();
        const cShelter = (c.currentShelter || '').toLowerCase();
        return cWil === cleanW || cWil.includes(cleanW) || cleanW.includes(cWil) ||
          cShelter.includes(cleanW) ||
          (cleanW.includes('tangerang') && /dimyati|ciledug|periuk|tangerang|balai warga|karawaci|sukasari|cisadane/i.test(cShelter));
      });
    }

    return list.sort((a, b) => new Date(b.claimedAt) - new Date(a.claimedAt));
  },

  verifyFamilyClaim: ({ candidateId, action, notes, adminId }) => {
    let candidate = null;
    if (isSqlite) {
      candidate = db.prepare('SELECT * FROM shelter_registrations WHERE id = ?').get(candidateId);
      if (!candidate) {
        candidate = db.prepare('SELECT * FROM shelter_registrations WHERE LOWER(name) = LOWER(?)').get(candidateId);
      }
    } else {
      candidate = (fallbackStore.shelter_registrations || []).find(c => c.id === candidateId);
    }

    if (!candidate) return { success: false, error: 'Pengungsi tidak ditemukan.' };

    let parsedClaim = null;
    if (candidate.claimNotice) {
      try {
        parsedClaim = typeof candidate.claimNotice === 'string' ? JSON.parse(candidate.claimNotice) : candidate.claimNotice;
      } catch (e) {}
    }

    if (action === 'verify') {
      const updatedClaim = parsedClaim ? {
        ...parsedClaim,
        status: 'verified',
        verifiedAt: new Date().toISOString(),
        verifiedBy: adminId || 'Satgas Posko BPBD',
        notes: notes || 'Terkonfirmasi keluarga sah oleh petugas posko'
      } : {
        status: 'verified',
        verifiedAt: new Date().toISOString(),
        verifiedBy: adminId || 'Satgas Posko BPBD',
        notes: notes || 'Terkonfirmasi keluarga sah oleh petugas posko'
      };

      if (isSqlite) {
        db.prepare('UPDATE shelter_registrations SET isVerified = 1, claimNotice = ? WHERE id = ?')
          .run(JSON.stringify(updatedClaim), candidate.id);
        if (parsedClaim && parsedClaim.reportId) {
          try {
            db.prepare("UPDATE missing_persons SET status = 'Keluarga berhasil dihubungkan' WHERE id = ?").run(parsedClaim.reportId);
          } catch (e) {}
        }
      }

      if (fallbackStore.shelter_registrations) {
        const idx = fallbackStore.shelter_registrations.findIndex(c => c.id === candidate.id);
        if (idx !== -1) {
          fallbackStore.shelter_registrations[idx].isVerified = 1;
          fallbackStore.shelter_registrations[idx].claimNotice = updatedClaim;
          persistFallbackData();
        }
      }

      return { success: true, action: 'verified', claim: updatedClaim };
    } else if (action === 'reject') {
      if (isSqlite) {
        db.prepare('UPDATE shelter_registrations SET claimNotice = NULL WHERE id = ?').run(candidate.id);
      }
      if (fallbackStore.shelter_registrations) {
        const idx = fallbackStore.shelter_registrations.findIndex(c => c.id === candidate.id);
        if (idx !== -1) {
          delete fallbackStore.shelter_registrations[idx].claimNotice;
          persistFallbackData();
        }
      }
      return { success: true, action: 'rejected' };
    }

    return { success: false, error: 'Aksi verifikasi tidak valid.' };
  },

  // Missing Persons
  getMissingPersons: ({ query = '', userId = '', pulau = '', provinsi = '' } = {}) => {
    if (isSqlite) {
      let sql = 'SELECT * FROM missing_persons WHERE 1=1';
      const params = [];

      if (userId) {
        sql += ' AND userId = ?';
        params.push(userId);
      }
      if (pulau && pulau !== 'Semua Pulau' && pulau !== 'Semua Wilayah') {
        sql += ' AND pulau = ?';
        params.push(pulau);
      }
      if (provinsi && provinsi !== 'Semua Provinsi') {
        sql += ' AND provinsi = ?';
        params.push(provinsi);
      }
      if (query) {
        sql += ' AND (LOWER(fullName) LIKE LOWER(?) OR LOWER(nickname) LIKE LOWER(?) OR LOWER(origin) LIKE LOWER(?))';
        const q = `%${query}%`;
        params.push(q, q, q);
      }

      sql += ' ORDER BY created_at DESC';
      const rows = db.prepare(sql).all(...params);
      return rows.map(r => ({
        ...r,
        wilayah: r.wilayah || (r.provinsi === 'Banten' ? 'Tangerang' : 'Nasional')
      }));
    }

    // JSON Fallback
    let list = fallbackStore.missing_persons || [];
    if (userId) {
      list = list.filter(r => r.userId === userId);
    }
    if (pulau && pulau !== 'Semua Pulau' && pulau !== 'Semua Wilayah') {
      list = list.filter(r => (r.pulau || '').toLowerCase() === pulau.toLowerCase());
    }
    if (provinsi && provinsi !== 'Semua Provinsi') {
      list = list.filter(r => (r.provinsi || '').toLowerCase() === provinsi.toLowerCase());
    }
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(r =>
        (r.fullName || '').toLowerCase().includes(q) ||
        (r.nickname || '').toLowerCase().includes(q) ||
        (r.origin || '').toLowerCase().includes(q)
      );
    }

    return list.slice().sort((a, b) => new Date(b.created_at || b.timestamp || 0) - new Date(a.created_at || a.timestamp || 0));
  },

  createMissingPerson: (data) => {
    const id = data.id || uuidv4();
    if (isSqlite) {
      const stmt = db.prepare(`
        INSERT INTO missing_persons (
          id, fullName, nickname, age, origin, provinsi, pulau,
          lastKnownLocation, lastKnownTime, lastClothing, notes,
          relationship, reporterContact, status, timestamp, version, userId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        id,
        data.fullName,
        data.nickname || '',
        data.age || '',
        data.origin || '',
        data.provinsi || 'Nasional',
        data.pulau || 'Indonesia',
        data.lastKnownLocation || '',
        data.lastKnownTime || '',
        data.lastClothing || '',
        data.notes || '',
        data.relationship || 'Keluarga',
        data.reporterContact || '',
        data.status || 'Pencarian dibuat',
        data.timestamp || new Date().toISOString(),
        data.version || 1,
        data.userId || 'warga'
      );

      asyncMysqlWrite(`
        INSERT INTO missing_persons (
          id, fullName, nickname, age, origin, provinsi, pulau,
          lastKnownLocation, lastKnownTime, lastClothing, notes,
          relationship, reporterContact, status, timestamp, version, userId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE fullName=VALUES(fullName), status=VALUES(status), notes=VALUES(notes)
      `, [
        id, data.fullName, data.nickname || '', data.age || '', data.origin || '',
        data.provinsi || 'Nasional', data.pulau || 'Indonesia', data.lastKnownLocation || '',
        data.lastKnownTime || '', data.lastClothing || '', data.notes || '',
        data.relationship || 'Keluarga', data.reporterContact || '', data.status || 'Pencarian dibuat',
        data.timestamp || new Date().toISOString(), data.version || 1, data.userId || 'warga'
      ]);

      return db.prepare('SELECT * FROM missing_persons WHERE id = ?').get(id);
    }

    // JSON Fallback
    const item = {
      id,
      fullName: data.fullName,
      nickname: data.nickname || '',
      age: data.age || '',
      origin: data.origin || '',
      provinsi: data.provinsi || 'Nasional',
      pulau: data.pulau || 'Indonesia',
      lastKnownLocation: data.lastKnownLocation || '',
      lastKnownTime: data.lastKnownTime || '',
      lastClothing: data.lastClothing || '',
      notes: data.notes || '',
      relationship: data.relationship || 'Keluarga',
      reporterContact: data.reporterContact || '',
      status: data.status || 'Pencarian dibuat',
      timestamp: data.timestamp || new Date().toISOString(),
      version: data.version || 1,
      userId: data.userId || 'warga',
      created_at: new Date().toISOString()
    };
    fallbackStore.missing_persons.unshift(item);
    persistFallbackData();
    return item;
  },

  updateMissingPerson: (id, data) => {
    if (isSqlite) {
      const current = db.prepare('SELECT * FROM missing_persons WHERE id = ?').get(id);
      if (!current) return null;

      const stmt = db.prepare(`
        UPDATE missing_persons SET
          fullName = ?,
          nickname = ?,
          age = ?,
          origin = ?,
          provinsi = ?,
          pulau = ?,
          lastKnownLocation = ?,
          lastKnownTime = ?,
          lastClothing = ?,
          notes = ?,
          relationship = ?,
          reporterContact = ?,
          status = ?,
          version = version + 1,
          timestamp = ?
        WHERE id = ?
      `);

      stmt.run(
        data.fullName || current.fullName,
        data.nickname !== undefined ? data.nickname : current.nickname,
        data.age || current.age,
        data.origin || current.origin,
        data.provinsi || current.provinsi,
        data.pulau || current.pulau,
        data.lastKnownLocation || current.lastKnownLocation,
        data.lastKnownTime || current.lastKnownTime,
        data.lastClothing || current.lastClothing,
        data.notes || current.notes,
        data.relationship || current.relationship,
        data.reporterContact || current.reporterContact,
        data.status || current.status,
        new Date().toISOString(),
        id
      );

      asyncMysqlWrite(`
        INSERT INTO missing_persons (
          id, fullName, nickname, age, origin, provinsi, pulau,
          lastKnownLocation, lastKnownTime, lastClothing, notes,
          relationship, reporterContact, status, timestamp, version, userId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE fullName=VALUES(fullName), status=VALUES(status), notes=VALUES(notes)
      `, [
        id, data.fullName, data.nickname || '', data.age || '', data.origin || '',
        data.provinsi || 'Nasional', data.pulau || 'Indonesia', data.lastKnownLocation || '',
        data.lastKnownTime || '', data.lastClothing || '', data.notes || '',
        data.relationship || 'Keluarga', data.reporterContact || '', data.status || 'Pencarian dibuat',
        data.timestamp || new Date().toISOString(), data.version || 1, data.userId || 'warga'
      ]);

      return db.prepare('SELECT * FROM missing_persons WHERE id = ?').get(id);
    }

    // JSON Fallback
    const idx = (fallbackStore.missing_persons || []).findIndex(r => r.id === id);
    if (idx === -1) return null;
    const current = fallbackStore.missing_persons[idx];
    const updated = {
      ...current,
      fullName: data.fullName || current.fullName,
      nickname: data.nickname !== undefined ? data.nickname : current.nickname,
      age: data.age || current.age,
      origin: data.origin || current.origin,
      provinsi: data.provinsi || current.provinsi,
      pulau: data.pulau || current.pulau,
      lastKnownLocation: data.lastKnownLocation || current.lastKnownLocation,
      lastKnownTime: data.lastKnownTime || current.lastKnownTime,
      lastClothing: data.lastClothing || current.lastClothing,
      notes: data.notes || current.notes,
      relationship: data.relationship || current.relationship,
      reporterContact: data.reporterContact || current.reporterContact,
      status: data.status || current.status,
      version: (current.version || 1) + 1,
      timestamp: new Date().toISOString()
    };
    fallbackStore.missing_persons[idx] = updated;
    persistFallbackData();
    return updated;
  },

  // Community Crowdsourced Validation & Voting
  recordCommunityVote: ({ reportId, voterId, vote, reason, distanceKm, witnessNote }) => {
    const vid = voterId || 'anon-' + Math.random().toString(36).substring(2, 8);
    const voteType = vote === 'tidak' || vote === 'fiktif' ? 'tidak' : 'ya';
    const dist = distanceKm ? parseFloat(distanceKm) : null;

    if (isSqlite) {
      const insertVote = db.prepare(`
        INSERT OR REPLACE INTO community_votes (report_id, voter_id, vote, reason, distance_km, witness_note)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertVote.run(reportId, vid, voteType, reason || '', dist, witnessNote || '');

      const stats = db.prepare(`
        SELECT 
          SUM(CASE WHEN vote = 'ya' THEN 1 ELSE 0 END) as voteYaCount,
          SUM(CASE WHEN vote = 'tidak' THEN 1 ELSE 0 END) as voteTidakCount,
          COUNT(*) as totalVotes
        FROM community_votes
        WHERE report_id = ?
      `).get(reportId);

      const voteYa = stats.voteYaCount || 0;
      const voteTidak = stats.voteTidakCount || 0;
      const total = stats.totalVotes || 0;

      let consensusStatus = 'Menunggu Konfirmasi Warga';
      let isVerified = false;
      let isSuspicious = false;

      if (voteYa >= 3 && voteYa / total >= 0.75) {
        consensusStatus = 'Terverifikasi Warga (Konsensus Komunitas)';
        isVerified = true;
      } else if (voteTidak >= 3 && voteTidak / total >= 0.5) {
        consensusStatus = 'Terindikasi Fiktif/Hoaks (Dalam Investigasi)';
        isSuspicious = true;
      } else if (total > 0) {
        consensusStatus = `Sedang Divalidasi (${voteYa} Saksi Membenarkan, ${voteTidak} Menyatakan Hoaks)`;
      }

      db.prepare(`
        UPDATE laporan 
        SET voteYaCount = ?, voteTidakCount = ?, statusValidasi = ?, verified = ?
        WHERE id = ?
      `).run(voteYa, voteTidak, consensusStatus, isVerified ? 1 : 0, reportId);

      const witnessLogs = db.prepare(`
        SELECT voter_id as voterId, vote, reason, distance_km as distanceKm, witness_note as witnessNote, created_at as timestamp
        FROM community_votes
        WHERE report_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `).all(reportId);

      return {
        reportId,
        voteYaCount: voteYa,
        voteTidakCount: voteTidak,
        totalVotes: total,
        consensusStatus,
        statusValidasi: consensusStatus,
        isVerified,
        isSuspicious,
        witnessLogs
      };
    }

    // JSON Fallback
    if (!fallbackStore.community_votes) fallbackStore.community_votes = [];
    const existingIdx = fallbackStore.community_votes.findIndex(v => v.report_id === reportId && v.voter_id === vid);
    const voteRecord = {
      id: existingIdx >= 0 ? fallbackStore.community_votes[existingIdx].id : (fallbackStore.community_votes.length + 1),
      report_id: reportId,
      voter_id: vid,
      vote: voteType,
      reason: reason || '',
      distance_km: dist,
      witness_note: witnessNote || '',
      created_at: new Date().toISOString()
    };
    if (existingIdx >= 0) {
      fallbackStore.community_votes[existingIdx] = voteRecord;
    } else {
      fallbackStore.community_votes.push(voteRecord);
    }

    const votes = fallbackStore.community_votes.filter(v => v.report_id === reportId);
    const voteYa = votes.filter(v => v.vote === 'ya').length;
    const voteTidak = votes.filter(v => v.vote === 'tidak').length;
    const total = votes.length;

    let consensusStatus = 'Menunggu Konfirmasi Warga';
    let isVerified = false;
    let isSuspicious = false;

    if (voteYa >= 3 && voteYa / total >= 0.75) {
      consensusStatus = 'Terverifikasi Warga (Konsensus Komunitas)';
      isVerified = true;
    } else if (voteTidak >= 3 && voteTidak / total >= 0.5) {
      consensusStatus = 'Terindikasi Fiktif/Hoaks (Dalam Investigasi)';
      isSuspicious = true;
    } else if (total > 0) {
      consensusStatus = `Sedang Divalidasi (${voteYa} Saksi Membenarkan, ${voteTidak} Menyatakan Hoaks)`;
    }

    if (fallbackStore.laporan) {
      const rep = fallbackStore.laporan.find(l => l.id === reportId);
      if (rep) {
        rep.voteYaCount = voteYa;
        rep.voteTidakCount = voteTidak;
        rep.statusValidasi = consensusStatus;
        rep.verified = isVerified ? 1 : 0;
      }
    }

    persistFallbackData();

    const witnessLogs = votes.slice().reverse().slice(0, 10).map(v => ({
      voterId: v.voter_id,
      vote: v.vote,
      reason: v.reason,
      distanceKm: v.distance_km,
      witnessNote: v.witness_note,
      timestamp: v.created_at
    }));

    return {
      reportId,
      voteYaCount: voteYa,
      voteTidakCount: voteTidak,
      totalVotes: total,
      consensusStatus,
      statusValidasi: consensusStatus,
      isVerified,
      isSuspicious,
      witnessLogs
    };
  },

  getReportVotes: (reportId) => {
    if (isSqlite) {
      const stats = db.prepare(`
        SELECT 
          SUM(CASE WHEN vote = 'ya' THEN 1 ELSE 0 END) as voteYaCount,
          SUM(CASE WHEN vote = 'tidak' THEN 1 ELSE 0 END) as voteTidakCount,
          COUNT(*) as totalVotes
        FROM community_votes
        WHERE report_id = ?
      `).get(reportId) || { voteYaCount: 0, voteTidakCount: 0, totalVotes: 0 };

      const witnessLogs = db.prepare(`
        SELECT voter_id as voterId, vote, reason, distance_km as distanceKm, witness_note as witnessNote, created_at as timestamp
        FROM community_votes
        WHERE report_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `).all(reportId);

      return {
        voteYaCount: stats.voteYaCount || 0,
        voteTidakCount: stats.voteTidakCount || 0,
        totalVotes: stats.totalVotes || 0,
        witnessLogs
      };
    }

    // JSON Fallback
    const votes = (fallbackStore.community_votes || []).filter(v => v.report_id === reportId);
    const voteYa = votes.filter(v => v.vote === 'ya').length;
    const voteTidak = votes.filter(v => v.vote === 'tidak').length;
    const total = votes.length;

    const witnessLogs = votes.slice().reverse().slice(0, 10).map(v => ({
      voterId: v.voter_id,
      vote: v.vote,
      reason: v.reason,
      distanceKm: v.distance_km,
      witnessNote: v.witness_note,
      timestamp: v.created_at
    }));

    return {
      voteYaCount: voteYa,
      voteTidakCount: voteTidak,
      totalVotes: total,
      witnessLogs
    };
  },

  // National State Sync Store
  getNationalStateData: () => {
    if (isSqlite) {
      const rows = db.prepare('SELECT key, data FROM national_store').all();
      const result = {};
      for (const row of rows) {
        try {
          result[row.key] = JSON.parse(row.data);
        } catch (e) {
          result[row.key] = null;
        }
      }
      return result;
    }

    return fallbackStore.national_store || {};
  },

  saveNationalStateData: (key, data) => {
    asyncMysqlWrite(`
      INSERT INTO national_store (\`key\`, \`data\`, \`updated_at\`)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON DUPLICATE KEY UPDATE \`data\`=VALUES(\`data\`), \`updated_at\`=CURRENT_TIMESTAMP
    `, [key, JSON.stringify(data)]);

    if (isSqlite) {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO national_store (key, data, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
      `);
      stmt.run(key, JSON.stringify(data));
      return;
    }

    if (!fallbackStore.national_store) fallbackStore.national_store = {};
    fallbackStore.national_store[key] = data;
    persistFallbackData();
  },

  // Disaster Reports (Laporan Musibah)
  saveDisasterReport: (report) => {
    if (!report || !report.id) return null;
    const rawData = JSON.stringify(report);
    const id = report.id;
    const jenis = report.jenis || report.kategori || 'Bencana';
    const lokasi = report.lokasi || '';
    const provinsi = report.provinsi || 'Banten';
    const pulau = report.pulau || 'Jawa & Banten';
    const lat = Number(report.lat) || -6.2088;
    const lng = Number(report.lng) || 106.8456;
    const deskripsi = report.kondisi || report.deskripsi || '';
    const pelapor = report.pelapor || 'Warga Pelapor';
    const noHp = report.noHp || '';
    const foto = report.foto || report.fotoUrl || '';
    const waktu = report.waktuLapor || report.waktu || report.timestamp || new Date().toISOString();
    const status = report.status || 'Baru';
    const statusValidasi = report.statusVerifikasi || report.statusValidasi || 'Menunggu Verifikasi Petugas BPBD';
    const verified = report.isVerified ? 1 : 0;
    const voteYaCount = report.voteYa?.length || report.voteYaCount || 0;
    const voteTidakCount = report.voteTidak?.length || report.voteTidakCount || 0;
    const witnessLogs = JSON.stringify(report.witnessLogs || []);
    const analisisAI = JSON.stringify(report.analisisAI || null);
    const jumlahWarga = Number(report.jumlahWarga) || 0;
    const kebutuhan = report.kebutuhan || '';
    const balitaDanLansia = Number(report.balitaDanLansia) || 0;
    const korbanLuka = Number(report.korbanLuka) || 0;
    const wargaMengungsi = Number(report.wargaMengungsi) || 0;
    const wilayah = report.wilayah || 'Tangerang';
    const aksesLokasi = report.aksesLokasi || 'Terbuka';
    const isOfficial = report.isOfficial ? 1 : 0;

    if (isSqlite) {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO laporan (
          id, jenis, lokasi, provinsi, pulau, lat, lng, deskripsi, pelapor, noHp, foto,
          waktu, status, statusValidasi, verified, voteYaCount, voteTidakCount, witnessLogs,
          analisisAI, jumlahWarga, kebutuhan, balitaDanLansia, korbanLuka, wargaMengungsi,
          wilayah, aksesLokasi, isOfficial, rawData, created_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, datetime('now')
        )
      `);
      stmt.run(
        id, jenis, lokasi, provinsi, pulau, lat, lng, deskripsi, pelapor, noHp, foto,
        waktu, status, statusValidasi, verified, voteYaCount, voteTidakCount, witnessLogs,
        analisisAI, jumlahWarga, kebutuhan, balitaDanLansia, korbanLuka, wargaMengungsi,
        wilayah, aksesLokasi, isOfficial, rawData
      );

      return report;
    }

    if (!fallbackStore.laporan) fallbackStore.laporan = [];
    const idx = fallbackStore.laporan.findIndex(l => l.id === id);
    if (idx !== -1) {
      fallbackStore.laporan[idx] = report;
    } else {
      fallbackStore.laporan.unshift(report);
    }
    persistFallbackData();
    return report;
  },

  getDisasterReports: ({ wilayah = '', query = '', status = '' } = {}) => {
    let list = [];
    if (isSqlite) {
      const rows = db.prepare('SELECT * FROM laporan ORDER BY created_at DESC').all();
      list = rows.map(r => {
        let parsed = null;
        if (r.rawData) {
          try { parsed = JSON.parse(r.rawData); } catch (_) {}
        }
        return {
          id: r.id,
          jenis: r.jenis,
          lokasi: r.lokasi,
          provinsi: r.provinsi,
          pulau: r.pulau,
          lat: r.lat,
          lng: r.lng,
          kondisi: r.deskripsi,
          deskripsi: r.deskripsi,
          pelapor: r.pelapor,
          noHp: r.noHp,
          foto: r.foto,
          waktuLapor: r.waktu,
          status: r.status,
          statusVerifikasi: r.statusValidasi,
          isVerified: Boolean(r.verified),
          jumlahWarga: r.jumlahWarga,
          kebutuhan: r.kebutuhan,
          balitaDanLansia: r.balitaDanLansia,
          korbanLuka: r.korbanLuka,
          wargaMengungsi: r.wargaMengungsi,
          wilayah: r.wilayah,
          aksesLokasi: r.aksesLokasi,
          isOfficial: Boolean(r.isOfficial),
          ...(parsed || {})
        };
      });
    } else {
      list = fallbackStore.laporan || [];
    }

    if (query) {
      const q = query.toLowerCase();
      list = list.filter(l =>
        (l.jenis || '').toLowerCase().includes(q) ||
        (l.lokasi || '').toLowerCase().includes(q) ||
        (l.id || '').toLowerCase().includes(q) ||
        (l.pelapor || '').toLowerCase().includes(q)
      );
    }

    if (status && status !== 'semua' && status !== 'Semua') {
      list = list.filter(l => (l.status || '').toLowerCase() === status.toLowerCase());
    }

    return list;
  },

  updateDisasterReport: (id, updates = {}) => {
    if (!id) return { success: false, error: 'ID laporan wajib ada' };
    let existing = null;
    if (isSqlite) {
      existing = db.prepare('SELECT * FROM laporan WHERE id = ?').get(id);
    } else {
      existing = (fallbackStore.laporan || []).find(l => l.id === id);
    }

    if (!existing) return { success: false, error: 'Laporan tidak ditemukan' };

    let currentParsed = {};
    if (existing.rawData) {
      try { currentParsed = JSON.parse(existing.rawData); } catch (_) {}
    }

    const merged = { ...existing, ...currentParsed, ...updates };

    if (isSqlite) {
      const newStatus = updates.status || existing.status;
      const newVerified = updates.isVerified !== undefined ? (updates.isVerified ? 1 : 0) : existing.verified;
      const newStatusVerifikasi = updates.statusVerifikasi || updates.statusValidasi || existing.statusValidasi;
      const newRaw = JSON.stringify(merged);

      db.prepare(`
        UPDATE laporan
        SET status = ?, verified = ?, statusValidasi = ?, rawData = ?
        WHERE id = ?
      `).run(newStatus, newVerified, newStatusVerifikasi, newRaw, id);

      return { success: true, report: merged };
    }

    if (fallbackStore.laporan) {
      const idx = fallbackStore.laporan.findIndex(l => l.id === id);
      if (idx !== -1) {
        fallbackStore.laporan[idx] = merged;
        persistFallbackData();
      }
    }
    return { success: true, report: merged };
  }
};
