const http = require('http');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function verifyServer() {
  console.log('--- 1. Testing Database Adapter Load ---');
  const dbRepo = require('../db');
  console.log('✅ dbRepo loaded successfully.');
  console.log(`   - Engine: ${dbRepo.isMysql ? 'MySQL' : (dbRepo.isSqlite ? 'SQLite' : 'JSON Fallback')}`);

  console.log('\n--- 2. Starting Server on Port 3999 for test ---');
  process.env.PORT = '3999';
  
  // Start server
  const server = require('../server');

  // Wait 1 second
  await new Promise(r => setTimeout(r, 1000));

  function get(urlPath) {
    return new Promise((resolve, reject) => {
      http.get(`http://localhost:3999${urlPath}`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          resolve({ status: res.statusCode, body: data });
        });
      }).on('error', reject);
    });
  }

  console.log('\n--- 3. Testing API Endpoints ---');
  
  const endpoints = [
    '/',
    '/api/health',
    '/api/laporan-darurat',
    '/api/warga/missing-persons',
    '/api/warga/shelter-registrations',
    '/api/national/state',
    '/api/bmkg/cities'
  ];

  let allPass = true;
  for (const ep of endpoints) {
    try {
      const res = await get(ep);
      const isJson = res.body.startsWith('{') || res.body.startsWith('[');
      if (res.status === 200 && isJson) {
        console.log(`✅ [${res.status}] ${ep} (OK, JSON Valid)`);
      } else {
        console.warn(`⚠️ [${res.status}] ${ep}: ${res.body.substring(0, 80)}`);
        allPass = false;
      }
    } catch (err) {
      console.error(`❌ [ERR] ${ep}: ${err.message}`);
      allPass = false;
    }
  }

  console.log('\n=======================================');
  if (allPass) {
    console.log('🎉 ALL BACKEND CHECKS PASSED SUCCESSFULLY!');
  } else {
    console.log('⚠️ SOME ENDPOINTS RETURNED UNEXPECTED RESULTS.');
  }
  console.log('=======================================');

  process.exit(allPass ? 0 : 1);
}

verifyServer().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

