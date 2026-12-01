#!/usr/bin/env node
/**
 * SalingJaga — Auto Push Vision Flow ke Langflow
 * ================================================
 * Script ini membuat flow AI Forensik BNPB Vision secara otomatis
 * ke instance Langflow yang sedang berjalan, via REST API.
 *
 * CARA PAKAI:
 *   1. Pastikan Langflow sudah berjalan (biasanya http://localhost:7860)
 *   2. Jalankan: node langflow/push_flow.js
 *   3. Salin Flow ID yang tampil, isi ke backend/.env:
 *      LANGFLOW_VISION_FLOW_ID=<flow-id>
 *
 * OPSI ENV (opsional, default sudah diset):
 *   LANGFLOW_BASE_URL  = URL Langflow (default: http://localhost:7860)
 *   LANGFLOW_API_KEY   = API key jika Langflow pakai auth (opsional)
 */

import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LANGFLOW_BASE_URL = (process.env.LANGFLOW_BASE_URL || 'http://localhost:7860').replace(/\/$/, '');
const LANGFLOW_API_KEY = process.env.LANGFLOW_API_KEY || '';

// ─── Baca flow JSON ─────────────────────────────────────────────────────────
const flowFile = path.join(__dirname, 'salingjaga_vision_flow.json');
if (!fs.existsSync(flowFile)) {
  console.error('❌  File tidak ditemukan:', flowFile);
  process.exit(1);
}
const flowJson = JSON.parse(fs.readFileSync(flowFile, 'utf8'));

// Langflow /api/v1/flows mengharapkan { name, description, data }
const payload = JSON.stringify({
  name: flowJson.name,
  description: flowJson.description,
  data: flowJson.data,
});

// ─── HTTP helper ─────────────────────────────────────────────────────────────
function request(method, urlStr, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const lib = url.protocol === 'https:' ? https : http;
    const opts = {
      method,
      hostname: url.hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body || ''),
        ...headers,
      },
    };
    const req = lib.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  let authHeaders = LANGFLOW_API_KEY ? { 'x-api-key': LANGFLOW_API_KEY } : {};

  // 1. Cek Langflow aktif
  console.log(`\n🔍  Memeriksa koneksi ke Langflow: ${LANGFLOW_BASE_URL}`);
  try {
    const health = await request('GET', `${LANGFLOW_BASE_URL}/health`, '', {});
    if (health.status === 200) {
      console.log('✅  Langflow aktif.');
    } else {
      console.warn(`⚠️   Health check status: ${health.status} — lanjut mencoba push...`);
    }
  } catch (e) {
    console.error(`❌  Langflow tidak dapat dijangkau di ${LANGFLOW_BASE_URL}`);
    console.error('    Pastikan Langflow sedang berjalan (langflow run).');
    console.error('    Error:', e.message);
    process.exit(1);
  }

  // 1b. Jika tidak ada API key, coba auto_login (Langflow tanpa auth)
  if (!LANGFLOW_API_KEY) {
    try {
      const autoRes = await request('GET', `${LANGFLOW_BASE_URL}/api/v1/auto_login`, '', {});
      if (autoRes.status === 200) {
        const { access_token } = JSON.parse(autoRes.body);
        if (access_token) {
          authHeaders = { Authorization: `Bearer ${access_token}` };
          console.log('🔑  Auto-login berhasil (token diperoleh).');
        }
      }
    } catch (e) {
      console.warn('⚠️   Auto-login gagal, lanjut tanpa auth...');
    }
  } else {
    // Jika API key ada tapi invalid, fallback ke auto_login
    const testRes = await request('GET', `${LANGFLOW_BASE_URL}/api/v1/flows/`, '', authHeaders);
    if (testRes.status === 403 || testRes.status === 401) {
      console.warn('⚠️   API key tidak valid, mencoba auto_login...');
      try {
        const autoRes = await request('GET', `${LANGFLOW_BASE_URL}/api/v1/auto_login`, '', {});
        if (autoRes.status === 200) {
          const { access_token } = JSON.parse(autoRes.body);
          if (access_token) {
            authHeaders = { Authorization: `Bearer ${access_token}` };
            console.log('🔑  Auto-login berhasil (token diperoleh).');
          }
        }
      } catch (e) {
        console.warn('⚠️   Auto-login gagal, lanjut tanpa auth...');
      }
    }
  }

  // 2. Cek apakah flow dengan nama sama sudah ada
  console.log('\n📋  Memeriksa flow yang sudah ada...');
  let existingFlowId = null;
  try {
    const listRes = await request('GET', `${LANGFLOW_BASE_URL}/api/v1/flows/`, '', authHeaders);
    if (listRes.status === 200) {
      const flows = JSON.parse(listRes.body);
      const existing = (Array.isArray(flows) ? flows : flows.flows || [])
        .find(f => f.name === flowJson.name);
      if (existing) {
        existingFlowId = existing.id;
        console.log(`⚠️   Flow dengan nama "${flowJson.name}" sudah ada (ID: ${existingFlowId})`);
        console.log('    Akan di-UPDATE (patch) dengan versi terbaru...');
      } else {
        console.log('    Belum ada flow dengan nama ini — akan dibuat baru.');
      }
    }
  } catch (e) {
    console.warn('    Tidak bisa membaca daftar flow, lanjut ke create...', e.message);
  }

  // 3. Push flow (CREATE atau UPDATE)
  let result;
  if (existingFlowId) {
    // UPDATE existing flow
    console.log(`\n📤  Mengupdate flow ${existingFlowId}...`);
    result = await request(
      'PATCH',
      `${LANGFLOW_BASE_URL}/api/v1/flows/${existingFlowId}/`,
      payload,
      authHeaders
    );
  } else {
    // CREATE new flow
    console.log('\n📤  Membuat flow baru di Langflow...');
    result = await request(
      'POST',
      `${LANGFLOW_BASE_URL}/api/v1/flows/`,
      payload,
      authHeaders
    );
  }

  if (result.status === 200 || result.status === 201) {
    let created;
    try {
      created = JSON.parse(result.body);
    } catch {
      console.error('❌  Response bukan JSON valid:', result.body.slice(0, 200));
      process.exit(1);
    }

    const flowId = created.id || created.flow_id;
    const flowName = created.name || flowJson.name;

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║  ✅  FLOW BERHASIL DIBUAT / DIUPDATE!                    ║');
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log(`║  Nama  : ${(flowName + ' '.repeat(50)).slice(0, 48)} ║`);
    console.log(`║  ID    : ${(flowId   + ' '.repeat(50)).slice(0, 48)} ║`);
    console.log(`║  URL   : ${(LANGFLOW_BASE_URL + '/flow/' + flowId + ' '.repeat(50)).slice(0, 48)} ║`);
    console.log('╚══════════════════════════════════════════════════════════╝');

    console.log('\n📝  Langkah selanjutnya:');
    console.log('    1. Buka Langflow di browser, sambungkan satu model ke Chat Output:');
    console.log('       - Gemini: isi Google API Key di node "🤖 Opsi A: Google Gemini Vision"');
    console.log('       - Ollama: jalankan `ollama pull llava`, pakai node "🦙 Opsi B: Ollama LLaVA"');
    console.log('    2. Isi file backend/.env:');
    console.log('');
    console.log(`       LANGFLOW_BASE_URL=${LANGFLOW_BASE_URL}`);
    console.log(`       LANGFLOW_VISION_FLOW_ID=${flowId}`);
    console.log('');
    console.log('    3. Restart backend SalingJaga — flow ini langsung aktif!');

    // Auto-tulis ke backend/.env jika ada
    const envPaths = [
      path.join(__dirname, '..', 'backend', '.env'),
      path.join(__dirname, '..', '.env'),
    ];
    for (const envPath of envPaths) {
      if (fs.existsSync(envPath)) {
        let envContent = fs.readFileSync(envPath, 'utf8');
        const updateEnv = (content, key, value) => {
          const regex = new RegExp(`^#?\\s*${key}=.*$`, 'm');
          if (regex.test(content)) {
            return content.replace(regex, `${key}=${value}`);
          }
          return content + `\n${key}=${value}\n`;
        };
        envContent = updateEnv(envContent, 'LANGFLOW_BASE_URL', LANGFLOW_BASE_URL);
        envContent = updateEnv(envContent, 'LANGFLOW_VISION_FLOW_ID', flowId);
        fs.writeFileSync(envPath, envContent, 'utf8');
        console.log(`    ✅  Auto-wrote ke ${envPath}`);
      }
    }

  } else {
    console.error(`\n❌  Gagal push flow. Status: ${result.status}`);
    console.error('    Response:', result.body.slice(0, 500));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error('\n❌  Error tidak terduga:', e.message);
  process.exit(1);
});
