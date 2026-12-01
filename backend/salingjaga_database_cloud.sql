-- =====================================================================
-- SALINGJAGA – PLATFORM TANGGAP MUSIBAH & KOORDINASI BENCANA NASIONAL
-- DATABASE SCHEMA & RICH INDONESIAN SEED DATA (REMOTE / CPANEL / CLOUD)
-- Compatible with: MySQL 5.7+, MySQL 8.0+, MariaDB 10.3+, phpMyAdmin
-- Character Set: utf8mb4 / Collation: utf8mb4_unicode_ci
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+07:00";

-- ---------------------------------------------------------------------
-- 1. TABEL: shelter_registrations (Data Warga Pengungsi di Posko)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `shelter_registrations`;
CREATE TABLE `shelter_registrations` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `nickname` VARCHAR(100) DEFAULT NULL,
  `ageEstimate` VARCHAR(50) DEFAULT NULL,
  `origin` VARCHAR(255) DEFAULT NULL,
  `provinsi` VARCHAR(100) DEFAULT NULL,
  `pulau` VARCHAR(100) DEFAULT NULL,
  `currentShelter` VARCHAR(255) NOT NULL,
  `wilayah` VARCHAR(100) DEFAULT NULL,
  `arrivalTime` VARCHAR(100) DEFAULT NULL,
  `pickupLocation` VARCHAR(255) DEFAULT NULL,
  `companions` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `isVerified` TINYINT(1) DEFAULT 0,
  `poskoCoordinator` VARCHAR(150) DEFAULT NULL,
  `poskoContact` VARCHAR(50) DEFAULT '117',
  `poskoFacilities` TEXT DEFAULT NULL,
  `poskoLocationDetail` TEXT DEFAULT NULL,
  `timestamp` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_shelter_provinsi` (`provinsi`),
  INDEX `idx_shelter_pulau` (`pulau`),
  INDEX `idx_shelter_wilayah` (`wilayah`),
  INDEX `idx_shelter_current` (`currentShelter`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. TABEL: missing_persons (Data Pencarian Orang Hilang / Keluarga)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `missing_persons`;
CREATE TABLE `missing_persons` (
  `id` VARCHAR(64) NOT NULL,
  `fullName` VARCHAR(150) NOT NULL,
  `nickname` VARCHAR(100) DEFAULT NULL,
  `age` VARCHAR(50) DEFAULT NULL,
  `origin` VARCHAR(255) DEFAULT NULL,
  `provinsi` VARCHAR(100) DEFAULT NULL,
  `pulau` VARCHAR(100) DEFAULT NULL,
  `lastKnownLocation` VARCHAR(255) DEFAULT NULL,
  `lastKnownTime` VARCHAR(100) DEFAULT NULL,
  `lastClothing` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `relationship` VARCHAR(100) DEFAULT NULL,
  `reporterContact` VARCHAR(50) DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'Pencarian dibuat',
  `timestamp` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `version` INT DEFAULT 1,
  `userId` VARCHAR(64) DEFAULT 'warga',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_missing_provinsi` (`provinsi`),
  INDEX `idx_missing_pulau` (`pulau`),
  INDEX `idx_missing_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. TABEL: community_votes (Validasi Saksi Mata Komunitas Anti-Hoaks)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `community_votes`;
CREATE TABLE `community_votes` (
  `id` INT AUTO_INCREMENT NOT NULL,
  `report_id` VARCHAR(64) NOT NULL,
  `voter_id` VARCHAR(100) NOT NULL,
  `vote` VARCHAR(10) NOT NULL,
  `reason` TEXT DEFAULT NULL,
  `distance_km` DECIMAL(8,2) DEFAULT NULL,
  `witness_note` TEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_report_voter` (`report_id`, `voter_id`),
  INDEX `idx_vote_report` (`report_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. TABEL: laporan (Laporan Kejadian Musibah Warga & Triase AI)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `laporan`;
CREATE TABLE `laporan` (
  `id` VARCHAR(64) NOT NULL,
  `jenis` VARCHAR(100) NOT NULL,
  `lokasi` VARCHAR(255) NOT NULL,
  `provinsi` VARCHAR(100) DEFAULT NULL,
  `pulau` VARCHAR(100) DEFAULT NULL,
  `lat` DECIMAL(10,7) NOT NULL,
  `lng` DECIMAL(10,7) NOT NULL,
  `deskripsi` TEXT DEFAULT NULL,
  `pelapor` VARCHAR(150) DEFAULT NULL,
  `noHp` VARCHAR(50) DEFAULT NULL,
  `foto` TEXT DEFAULT NULL,
  `waktu` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'Baru',
  `statusValidasi` VARCHAR(50) DEFAULT 'Menunggu Validasi',
  `verified` TINYINT(1) DEFAULT 0,
  `voteYaCount` INT DEFAULT 0,
  `voteTidakCount` INT DEFAULT 0,
  `witnessLogs` LONGTEXT DEFAULT NULL,
  `analisisAI` LONGTEXT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_laporan_status` (`status`),
  INDEX `idx_laporan_provinsi` (`provinsi`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. TABEL: posko_list (Direktori Posko Pengungsian & Siaga BPBD/BNPB)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `posko_list`;
CREATE TABLE `posko_list` (
  `id` VARCHAR(64) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `lokasi` VARCHAR(255) NOT NULL,
  `wilayah` VARCHAR(100) DEFAULT NULL,
  `provinsi` VARCHAR(100) DEFAULT NULL,
  `kapasitas` INT DEFAULT 0,
  `terisi` INT DEFAULT 0,
  `kontak` VARCHAR(50) DEFAULT '117',
  `lat` DECIMAL(10,7) NOT NULL,
  `lng` DECIMAL(10,7) NOT NULL,
  `kebutuhanMendesak` TEXT DEFAULT NULL,
  `penanggungJawab` VARCHAR(150) DEFAULT NULL,
  `fasilitas` TEXT DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'Aktif',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_posko_wilayah` (`wilayah`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. TABEL: logistik_list (Ledger Distribusi Bantuan & Kebutuhan Posko)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `logistik_list`;
CREATE TABLE `logistik_list` (
  `id` VARCHAR(64) NOT NULL,
  `namaItem` VARCHAR(150) NOT NULL,
  `kategori` VARCHAR(100) DEFAULT 'Kebutuhan Pokok',
  `dibutuhkan` INT DEFAULT 0,
  `terkumpul` INT DEFAULT 0,
  `satuan` VARCHAR(50) DEFAULT 'Paket',
  `poskoId` VARCHAR(64) DEFAULT NULL,
  `poskoNama` VARCHAR(150) DEFAULT NULL,
  `prioritas` VARCHAR(20) DEFAULT 'sedang',
  `status` VARCHAR(50) DEFAULT 'Mendesak',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. TABEL: national_store (Penyimpanan Status Ruang Komando BNPB/BPBD)
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS `national_store`;
CREATE TABLE `national_store` (
  `key` VARCHAR(100) NOT NULL,
  `data` LONGTEXT NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- SEED DATA: DATA DUMMY REALISTIS KEBENCANAAN INDONESIA
-- =====================================================================

-- 1. SEED: shelter_registrations (Data Pengungsi Terverifikasi di Posko)
INSERT INTO `shelter_registrations` (`id`, `name`, `nickname`, `ageEstimate`, `origin`, `provinsi`, `pulau`, `currentShelter`, `wilayah`, `arrivalTime`, `pickupLocation`, `companions`, `notes`, `isVerified`, `poskoCoordinator`, `poskoContact`, `poskoFacilities`, `poskoLocationDetail`) VALUES
('sh-001', 'Yuni Rahmawati', 'Bu Yuni', '65 tahun', 'Ciledug Indah 1 RW 06, Kota Tangerang', 'Banten', 'Jawa & Banten', 'Posko Pengungsian GOR Dimyati', 'Tangerang', '2026-10-29 08:30:00', 'Evakuasi Perahu Karet Ciledug Indah', 'Sendiri', 'Lansia hipertensi, membutuhkan obat rutin Amlodipine dan selimut hangat.', 1, 'Bpk. Ahmad Fauzi (Satgas BPBD Kota Tangerang)', '117', 'Dapur Umum, Posko Kesehatan Terpadu, Tenda Khusus Lansia & Balita', 'GOR Dimyati, Jl. Dimyati No. 1 Sukasari Kota Tangerang'),
('sh-002', 'Budi Santoso', 'Pak Budi', '32 tahun', 'Periuk Jaya RT 03/05, Kota Tangerang', 'Banten', 'Jawa & Banten', 'Posko Siaga Banjir Kecamatan Periuk', 'Tangerang', '2026-10-29 09:15:00', 'Tanggul Kali Ledug RW 08', 'Istri (Siti Rahma) dan 1 anak balita (2 tahun)', 'Rumah terendam 1.8 meter, membutuhkan popok bayi ukuran M dan susu formula.', 1, 'Ibu Hj. Siti Aminah (Koordinator PMI Tangerang)', '117', 'Tenda Komando BNPB, Mobil Ambulans 24 Jam, MCK Portabel', 'Halaman Kantor Kecamatan Periuk, Kota Tangerang'),
('sh-003', 'Anisa Putri', 'Ica', '8 tahun', 'Sukasari Pasar Lama, Tangerang', 'Banten', 'Jawa & Banten', 'Posko Evakuasi Balai Warga Ciledug', 'Tangerang', '2026-10-29 10:00:00', 'Atap ruko Pasar Lama Tangerang', 'Terpisah dari orang tua saat evakuasi perahu', 'Sedang mencari ibunya bernama Ibu Sri Wahyuni. Mengalami shock ringan trauma.', 1, 'Ust. Fauzi (Relawan Dapur Umum Peduli)', '117', 'Ruang Ramah Anak, Trauma Healing, Paket Pakaian Bersih', 'Balai Warga RW 04 Ciledug, Tangerang'),
('sh-004', 'Suparman Hadiningrat', 'Pak Parman', '70 tahun', 'Ciledug Indah 2, Kota Tangerang', 'Banten', 'Jawa & Banten', 'Posko Pengungsian GOR Dimyati', 'Tangerang', '2026-10-29 08:45:00', 'Evakuasi Perahu SAR Gabungan', 'Istri (Ibu Yuni)', 'Menderita asma kambuhan karena udara dingin lembap. Butuh nebulizer/inhaler.', 1, 'Bpk. Ahmad Fauzi (Satgas BPBD)', '117', 'Dapur Umum, Pos Kesehatan Lapangan, Listrik Genset', 'GOR Dimyati, Jl. Dimyati No. 1 Kota Tangerang'),
('sh-005', 'Dewi Sartika', 'Mbak Dewi', '28 tahun', 'Koto Tuo, Bukittinggi, Kab. Agam', 'Sumatera Barat', 'Sumatera', 'Posko Utama Erupsi Marapi Bukittinggi', 'Agam', '2026-10-29 07:20:00', 'Bantaran Sungai DAS Batang Anai', '1 Balita (14 bulan)', 'Penyintas banjir lahar dingin Gunung Marapi. Rumah hanyut material lumpur batu.', 1, 'Bpk. Hendra Chaniago (BPBD Kab. Agam)', '117', 'Dapur Umum Tagana, Ruang Khusus Ibu Menyusui, Stok Masker N95', 'Lapangan Kantin Wirabuana, Kota Bukittinggi'),
('sh-006', 'Yohanes Belawa', 'Ama Anis', '42 tahun', 'Desa Klatanlo, Wulanggitang, Flores Timur', 'Nusa Tenggara Timur', 'Nusa Tenggara & Bali', 'Posko Terpadu Erupsi Lewotobi Konga', 'Flores Timur', '2026-10-29 06:40:00', 'Radius 6 km Kawah Lewotobi Laki-laki', '5 Anggota Keluarga', 'Hujan abu pasir dan lontaran batu piroklastik. Mengeluhkan batuk dan iritasi mata perih.', 1, 'Ibu Maria Goreti (Satgas Tanggap Darurat NTT)', '117', 'Tenda Pengungsian BNPB, Air Bersih Tangki PDAM, Dapur Lapangan Brimob', 'Lapangan SDK Konga, Kec. Titehena, Flores Timur'),
('sh-007', 'Rahmat Hidayat', 'Rahmat', '24 tahun', 'Kelurahan Palaran, Samarinda Seberang', 'Kalimantan Timur', 'Kalimantan', 'Posko Karhutla & Siaga Banjir Samarinda', 'Samarinda', '2026-10-29 11:10:00', 'Bantaran Pasang Sungai Mahakam', 'Sendiri', 'Relawan lokal yang terpapar asap tebal karhutla gambut, butuh tabung oksigen portabel.', 1, 'Bpk. Bambang Sutrisno (BPBD Kaltim)', '117', 'Posko Oksigen Bersih, Posko Siaga Karhutla, Ambulans', 'Gedung Olahraga Segiri, Jl. Kesuma Bangsa Samarinda'),
('sh-008', 'Deden Sudrajat', 'Kang Deden', '39 tahun', 'Desa Gasol, Cugenang, Kab. Cianjur', 'Jawa Barat', 'Jawa & Banten', 'Posko Siaga Gempa Cugenang', 'Cianjur', '2026-10-29 09:30:00', 'Reruntuhan Rumah RW 03 Gasol', 'Istri dan 2 Anak Sekolah', 'Dinding rumah roboh terkena gempa susulan sesar aktif. Butuh terpal tenda dan alas tidur.', 1, 'Kapten Inf. Agus (Dandim Cianjur)', '117', 'Tenda Pleton TNI-AD, Dapur Umum Kemensos, Genset Lapangan', 'Lapangan Desa Gasol, Cugenang, Cianjur');

-- 2. SEED: missing_persons (Data Pencarian Keluarga Yang Terpisah)
INSERT INTO `missing_persons` (`id`, `fullName`, `nickname`, `age`, `origin`, `provinsi`, `pulau`, `lastKnownLocation`, `lastKnownTime`, `lastClothing`, `notes`, `relationship`, `reporterContact`, `status`, `userId`) VALUES
('mp-001', 'Sri Wahyuni', 'Bu Sri', '60 tahun', 'Komplek Ciledug Indah 1 RW 06, Tangerang', 'Banten', 'Jawa & Banten', 'Bantaran Tanggul Kali Angke Ciledug', 'Kemarin sore pukul 17.30 WIB', 'Daster batik ungu motif bunga dengan kerudung hitam', 'Terpisah saat perahu evakuasi merapat di tanggul darurat akibat arus deras.', 'Ibu Kandung', '0812-4455-8890', 'Pencarian dibuat', 'user1'),
('mp-002', 'Budi Santoso', 'Pak Budi', '32 tahun', 'Periuk Jaya RT 03/05, Kota Tangerang', 'Banten', 'Jawa & Banten', 'Pintu Air Kali Ledug Periuk', 'Kemarin pagi saat air mencapai 1.5 meter', 'Kaos hitam polos dan celana pendek jeans', 'Membantu proses evakuasi warga lanjut usia lalu terpisah dari rombongan.', 'Suami', '0898-7654-3210', 'Kecocokan terkonfirmasi', 'user2'),
('mp-003', 'Anisa Putri', 'Ica', '8 tahun', 'Pasar Lama Sukasari, Kota Tangerang', 'Banten', 'Jawa & Banten', 'Depan Ruko Pertokoan Pasar Lama', 'Kemarin siang pukul 13.00 WIB', 'Seragam sekolah merah putih SD dan tas ransel kartun biru', 'Terpisah dari bibinya saat kepanikan luapan genangan air yang meninggi cepat.', 'Anak Kandung', '0811-2233-4455', 'Pencarian dibuat', 'user3'),
('mp-004', 'Dewi Sartika', 'Dewi', '28 tahun', 'Koto Tuo, Bukittinggi, Kab. Agam', 'Sumatera Barat', 'Sumatera', 'Jalan Raya Lembah Anai Km 12', 'Senin sore saat banjir lahar dingin menerjang', 'Jilbab cokelat susu, jaket parasut warna biru tua', 'Sedang menumpang minibus travel saat aliran lahar hujan memutus jembatan utama.', 'Istri', '0813-4455-6677', 'Kecocokan terkonfirmasi', 'user4'),
('mp-005', 'Yohanes Belawa', 'Ama Anis', '42 tahun', 'Desa Klatanlo, Wulanggitang, Flores Timur', 'Nusa Tenggara Timur', 'Nusa Tenggara & Bali', 'Kandang ternak lereng Gunung Lewotobi Laki-laki', 'Malam hari saat terdengar dentuman erupsi pertama', 'Kaos oblong abu-abu dan celana kain panjang hitam', 'Mencoba menyelamatkan sapi ternak saat terjadi hujan kerikil dan abu vulkanik pekat.', 'Saudara Kandung', '0821-9988-7766', 'Kecocokan terkonfirmasi', 'user5');

-- 3. SEED: laporan (Data Laporan Bencana Darurat Warga)
INSERT INTO `laporan` (`id`, `jenis`, `lokasi`, `provinsi`, `pulau`, `lat`, `lng`, `deskripsi`, `pelapor`, `noHp`, `foto`, `waktu`, `status`, `statusValidasi`, `verified`, `voteYaCount`, `voteTidakCount`) VALUES
('LPR-2026-001', 'Banjir Luapan Sungai', 'Perumahan Ciledug Indah 1 RW 06, Tangerang', 'Banten', 'Jawa & Banten', -6.2238400, 106.7029500, 'Tanggul Kali Angke rembes dan air meluap cepat setinggi 120 cm. 45 KK terjebak di lantai dua rumah, butuh perahu karet evakuasi dan makanan siap santap lansia.', 'Bpk. Ridwan Siregar (Ketua RT 06)', '0812-3344-5566', 'https://images.unsplash.com/photo-1547683905-f686c993aae5?w=600&q=80', '15 Menit yang lalu', 'Sedang Ditangani', 'Terverifikasi Komunitas', 1, 14, 0),
('LPR-2026-002', 'Banjir Genangan', 'Jalan Raya Galeong Periuk Damai, Tangerang', 'Banten', 'Jawa & Banten', -6.1627800, 106.6025000, 'Genangan setinggi 90 cm menutup akses jalan utama antar kecamatan. Kendaraan roda dua dan roda empat mogok total. Pompa air mobile sangat dibutuhkan.', 'Ibu Nurhayati (Warga Periuk)', '0813-5566-7788', 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=600&q=80', '35 Menit yang lalu', 'Baru', 'Terverifikasi Komunitas', 1, 9, 1),
('LPR-2026-003', 'Erupsi Gunung Berapi', 'Kec. Wulanggitang & Ile Bura, Kab. Flores Timur', 'Nusa Tenggara Timur', 'Nusa Tenggara & Bali', -8.5358000, 122.7816000, 'Gunung Lewotobi Laki-laki meletus eksplosif dengan lontaran abu vulkanik setinggi 3.000 meter ke barat daya. Hujan kerikil melubangi atap warga, butuh masker N95 dan terpal.', 'Fransiskus Fernandez (Warga Konga)', '0821-6677-8899', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&q=80', '1 Jam yang lalu', 'Sedang Ditangani', 'Terverifikasi Komunitas', 1, 28, 0),
('LPR-2026-004', 'Banjir Lahar Hujan', 'DAS Batang Anai, Koto Baru, Kab. Agam', 'Sumatera Barat', 'Sumatera', -0.3292000, 100.3700000, 'Curah hujan ekstrem di puncak Gunung Marapi memicu aliran lahar dingin bercampur kayu dan batu besar. Jembatan penghubung darurat tertimbun lumpur pekat.', 'Sutan Malenggang (Relawan Marapi)', '0852-7788-9900', 'https://images.unsplash.com/photo-1547683905-f686c993aae5?w=600&q=80', '2 Jam yang lalu', 'Sedang Ditangani', 'Terverifikasi Komunitas', 1, 18, 0),
('LPR-2026-005', 'Karhutla & Kabut Asap', 'Kawasan Gambut Palaran, Samarinda', 'Kalimantan Timur', 'Kalimantan', -0.5780000, 117.1520000, 'Titik api karhutla membakar 12 hektar lahan gambut kering. Asap pekat menurunkan jarak pandang hingga di bawah 150 meter di jalan lingkar luar Samarinda.', 'Bpk. Agus Salim (Satgas Damkar)', '0811-9900-1122', 'https://images.unsplash.com/photo-1508873696983-2df5293cb32f?w=600&q=80', '3 Jam yang lalu', 'Baru', 'Menunggu Validasi', 0, 5, 1),
('LPR-2026-006', 'Gempa Bumi Dangkal', 'Kec. Cugenang, Kab. Cianjur', 'Jawa Barat', 'Jawa & Banten', -6.8222000, 107.1089000, 'Gempa susulan berkekuatan M 4.2 kedalaman 6 km terasa guncangan sedang selama 4 detik. Dinding beberapa rumah retak dan warga panik berkumpul di lapangan terbuka.', 'Kang Asep Suhendar (Warga Cugenang)', '0877-1122-3344', 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=600&q=80', '4 Jam yang lalu', 'Selesai Ditangani', 'Terverifikasi Komunitas', 1, 22, 0);

-- 4. SEED: posko_list (Daftar Posko Resmi BPBD / BNPB)
INSERT INTO `posko_list` (`id`, `nama`, `lokasi`, `wilayah`, `provinsi`, `kapasitas`, `terisi`, `kontak`, `lat`, `lng`, `kebutuhanMendesak`, `penanggungJawab`, `fasilitas`) VALUES
('POS-TGR-01', 'Posko Terpadu GOR Dimyati', 'Jl. Dimyati No. 1, Sukasari, Kota Tangerang', 'Tangerang', 'Banten', 450, 215, '0812-8888-0117', -6.1783000, 106.6318850, 'Makanan Bayi, Selimut, Obat Diare, Popok Lansia', 'Bpk. Ahmad Fauzi (BPBD Kota Tangerang)', 'Dapur Umum 3000 Porsi/Hari, Tenda Khusus Ibu Hamil & Balita, Tim Medis Dokter Spesialis'),
('POS-TGR-02', 'Posko Siaga Banjir Periuk', 'Kantor Kecamatan Periuk, Kota Tangerang', 'Tangerang', 'Banten', 300, 185, '0813-9999-0117', -6.1612000, 106.5980000, 'Perahu Karet Evakuasi, Air Mineral Galon, Lilin & Lampu Darurat', 'Ibu Hj. Siti Aminah (PMI Cabang Tangerang)', 'Tenda Komando Pleton, MCK Mobile 8 Pintu, Genset Cadangan 10 KVA'),
('POS-FLT-01', 'Posko Terpadu Pengungsi Lewotobi Konga', 'Komplek SDK Konga, Kec. Titehena, Flores Timur', 'Flores Timur', 'Nusa Tenggara Timur', 1200, 840, '0821-4444-0117', -8.4900000, 122.8200000, 'Masker N95, Kacamata Goggle Abu, Obat Tetes Mata, Terpal 4x6', 'Ibu Maria Goreti (Satgas BNPB Pusat Wilayah Timur)', 'Dapur Lapangan TNI, Pos Kesehatan Mata & ISPA, Truk Tangki Air Bersih'),
('POS-AGM-01', 'Posko Tanggap Darurat Marapi Bukittinggi', 'Lapangan Kantin Wirabuana, Kota Bukittinggi', 'Agam', 'Sumatera Barat', 600, 320, '0852-3333-0117', -0.3050000, 100.3700000, 'Alat Berat Eskavator Kecil, Sekop, Sepatu Boot Anti-Lumpur, Makanan Kering', 'Bpk. Hendra Chaniago (Pusdalops BPBD Agam)', 'Posko Informasi Warga Hilang, Posko Medis Trauma, Radio Komunikasi RAPI');

-- 5. SEED: logistik_list (Ledger Logistik & Donasi Bantuan Warga)
INSERT INTO `logistik_list` (`id`, `namaItem`, `kategori`, `dibutuhkan`, `terkumpul`, `satuan`, `poskoId`, `poskoNama`, `prioritas`, `status`) VALUES
('LOG-001', 'Perahu Karet Mesin 40 PK', 'Evakuasi & Penyelamatan', 8, 5, 'Unit', 'POS-TGR-01', 'Posko Terpadu GOR Dimyati', 'kritis', 'Mendesak'),
('LOG-002', 'Makanan Siap Saji & Bubur Bayi', 'Makanan & Nutrisi', 1200, 950, 'Paket', 'POS-TGR-01', 'Posko Terpadu GOR Dimyati', 'tinggi', 'Tercukupi Sebagian'),
('LOG-003', 'Masker Respirator Debu Vulkanik N95', 'Kesehatan & Medis', 10000, 6200, 'Pcs', 'POS-FLT-01', 'Posko Terpadu Pengungsi Lewotobi Konga', 'kritis', 'Mendesak'),
('LOG-004', 'Selimut Hangat & Kasur Lipat Spons', 'Perlengkapan Pengungsi', 500, 310, 'Pcs', 'POS-TGR-02', 'Posko Siaga Banjir Periuk', 'sedang', 'Mendesak'),
('LOG-005', 'Air Mineral Galon Higienis', 'Kebutuhan Pokok', 600, 480, 'Galon', 'POS-AGM-01', 'Posko Tanggap Darurat Marapi Bukittinggi', 'tinggi', 'Tercukupi Sebagian');

-- 6. SEED: national_store (Konfigurasi Ruang Komando Awal)
INSERT INTO `national_store` (`key`, `data`) VALUES
('wilayah_status', '{\"banten\":{\"status\":\"Tanggap Darurat\",\"korban\":45,\"posko\":2},\"sumbar\":{\"status\":\"Siaga Darurat\",\"korban\":18,\"posko\":1},\"ntt\":{\"status\":\"Awas Level IV\",\"korban\":840,\"posko\":1}}'),
('bpbd_accounts', '[{\"id\":\"ACC-TGR-01\",\"nama\":\"Pusdalops BPBD Kota Tangerang\",\"wilayah\":\"Kota Tangerang\",\"status\":\"Terverifikasi\",\"lastActive\":\"2026-10-29 18:00:00\"},{\"id\":\"ACC-AGM-01\",\"nama\":\"Satgas BPBD Kab. Agam\",\"wilayah\":\"Kab. Agam\",\"status\":\"Terverifikasi\",\"lastActive\":\"2026-10-29 17:30:00\"}]');

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- SELESAI: Database SalingJaga Siap Digunakan di Hosting / Server Cloud!
-- =====================================================================

