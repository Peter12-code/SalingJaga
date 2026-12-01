/**
 * SalingJaga – Remote Database Setup & Seeder Script
 * Skrip ini menguji koneksi ke database non-lokal (MySQL / cPanel / Cloud DB)
 * dan mengimpor tabel serta data dummy secara otomatis.
 *
 * Cara Menjalankan:
 * 1. Buka file backend/.env dan isi konfigurasi DB_HOST, DB_USER, DB_PASSWORD, DB_NAME
 * 2. Jalankan perintah di terminal:
 *    node backend/setup_remote_db.js
 */

require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function setupRemoteDatabase() {
  console.log('\n=============================================================');
  console.log('🚀 SALINGJAGA – INISIALISASI DATABASE NON-LOKAL / CLOUD');
  console.log('=============================================================\n');

  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'salingjaga',
    multipleStatements: true,
    connectTimeout: 15000,
  };

  console.log(`📡 Mencoba menghubungkan ke Server Database:`);
  console.log(`   - Host     : ${config.host}`);
  console.log(`   - Port     : ${config.port}`);
  console.log(`   - User     : ${config.user}`);
  console.log(`   - Database : ${config.database}`);

  let connection;
  try {
    // 1. Coba koneksi ke server database
    connection = await mysql.createConnection(config);
    console.log('\n✅ [BERHASIL] Terhubung ke server database non-lokal!');

    // 2. Baca file SQL schema dan seed data
    const sqlFilePath = path.join(__dirname, 'salingjaga_database_cloud.sql');
    if (!fs.existsSync(sqlFilePath)) {
      throw new Error(`File ${sqlFilePath} tidak ditemukan.`);
    }

    console.log('📖 Membaca berkas skema & data dummy: salingjaga_database_cloud.sql...');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    // 3. Eksekusi seluruh skrip SQL
    console.log('⚡ Mengeksekusi pembuatan tabel dan penyuntikan data dummy...');
    await connection.query(sqlContent);

    // 4. Verifikasi jumlah data yang berhasil diisi
    const [shelters] = await connection.query('SELECT COUNT(*) as cnt FROM shelter_registrations');
    const [missing] = await connection.query('SELECT COUNT(*) as cnt FROM missing_persons');
    const [reports] = await connection.query('SELECT COUNT(*) as cnt FROM laporan');
    const [posko] = await connection.query('SELECT COUNT(*) as cnt FROM posko_list');
    const [logistik] = await connection.query('SELECT COUNT(*) as cnt FROM logistik_list');

    console.log('\n🎉 [SUKSES TOTAL] Skema dan data dummy berhasil dipersiapkan:');
    console.log(`   - Data Pengungsi Posko      : ${shelters[0].cnt} Warga`);
    console.log(`   - Data Warga Hilang         : ${missing[0].cnt} Laporan`);
    console.log(`   - Laporan Musibah Warga     : ${reports[0].cnt} Titik Musibah`);
    console.log(`   - Direktori Posko Terpadu   : ${posko[0].cnt} Posko BPBD/BNPB`);
    console.log(`   - Ledger Bantuan Logistik   : ${logistik[0].cnt} Kategori Logistik`);

    console.log('\n💡 Database non-lokal siap digunakan oleh backend SalingJaga.');
    console.log('=============================================================\n');
  } catch (error) {
    console.error('\n❌ [GAGAL KONEKSI]:', error.message);
    console.log('\n📌 PANDUAN PEMECAHAN MASALAH:');
    console.log('1. Pastikan database sudah dibuat di cPanel (menu "MySQL Databases").');
    console.log('2. Beri hak akses (Privileges: ALL) kepada user database tersebut.');
    console.log('3. Jika menggunakan phpMyAdmin, Anda juga dapat mengimpor file:');
    console.log('   backend/salingjaga_database_cloud.sql langsung lewat menu Import di phpMyAdmin.');
    console.log('4. Pastikan file backend/.env sudah diisi kredensial DB_HOST, DB_USER, DB_PASSWORD, DB_NAME.\n');
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  setupRemoteDatabase();
}

module.exports = setupRemoteDatabase;

