# SalingJaga 🛡️
> **Tanggap, Bantu, Lindungi** — Platform Komando Tanggap Bencana Terpadu, Pemetaan GIS Real-Time, AI Triage, Pencocokan Keluarga Cerdas, Kamera Forensik Anti-Hoaks, dan Sinkronisasi Lintas Perangkat Berbasis IBM Langflow.

[![Top 25 Finalist](https://img.shields.io/badge/IBM%20SkillsBuild%20National%20Hackathon%202026-Top%2025%20Finalist-0F62FE?style=for-the-badge&logo=ibm&logoColor=white)](https://github.com/Peter12-code/SalingJaga-)
[![Hacktiv8 x KOMDIGI](https://img.shields.io/badge/Hosted%20by-Hacktiv8%20%C3%97%20KOMDIGI-FF6B00?style=for-the-badge)](https://github.com/Peter12-code/SalingJaga-)

[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![IBM Langflow](https://img.shields.io/badge/Orchestration-IBM%20Langflow-052FAD?logo=ibm&logoColor=white)](https://www.langflow.org/)
[![PWA Offline-First](https://img.shields.io/badge/PWA-Offline--First%20%2B%20SSE-10B981)](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)

> 🏆 **Achievement:** Recognized as a **Top 25 Finalist** at the **IBM SkillsBuild National Hackathon 2026** (hosted by Hacktiv8 Indonesia in collaboration with KOMDIGI & IBM SkillsBuild — Certificate ID: `HN26-IBM-R38JGN`).


---

## 📌 Daftar Isi
- [Tentang SalingJaga](#-tentang-salingjaga)
- [Problem Statement & Solusi](#-problem-statement--solusi)
- [Fitur Utama](#-fitur-utama)
- [Integrasi IBM Langflow](#-integrasi-ibm-langflow)
- [Arsitektur Sistem](#-arsitektur-sistem)
- [Struktur Peran & Akses Pengguna](#-struktur-peran--akses-pengguna)
- [Panduan Instalasi & Menjalankan Proyek](#-panduan-instalasi--menjalankan-proyek)
- [Variabel Lingkungan (.env)](#-variabel-lingkungan-env)
- [Struktur Folder](#-struktur-folder)
- [Lisensi](#-lisensi)

---

## 📖 Tentang SalingJaga

**SalingJaga** adalah platform komando terintegrasi yang dirancang untuk memecahkan hambatan komunikasi, keterlambatan pemilahan korban, dan disinformasi selama masa tanggap darurat bencana (*Golden Hour*).

Dengan memanfaatkan orkestrator visual **IBM Langflow**, SalingJaga mentransformasi laporan teks tidak terstruktur dari warga dan media sosial menjadi data taktis siap tindak: mengotomatisasi penentuan skala prioritas (skor 0–100), menyarankan kebutuhan logistik darurat, memetakan pengerahan tim SAR/medis, serta mempertemukan kembali anggota keluarga yang hilang melalui *semantic matchmaking*.

---

## 🚨 Problem Statement & Solusi

| Kondisi Konvensional (Sebelum Solusi) | Pendekatan SalingJaga |
|---|---|
| **Penumpukan Laporan Manual**: Ratusan laporan menumpuk di WhatsApp/call center; operator membaca satu per satu sehingga laporan kritis terlambat ditangani. | **AI Disaster Triage**: Memproses dan mengekstrak entitas kritis (lokasi, korban rentan, kedalaman banjir) dalam hitungan **< 1,5 detik**. |
| **Pencarian Keluarga Terpisah Lambat**: Keluarga harus menghubungi posko satu per satu atau membolak-balik buku tamu kertas di pengungsian. | **AI Family Matchmaking**: Algoritma semantik mencocokkan ciri fisik, pakaian terakhir, dan usia korban hilang dengan registrasi pengungsi lintas posko. |
| **Data Koordinasi Tersegel (*Siloed*)**: BPBD Daerah dan BNPB Nasional memiliki versi data berbeda, memicu tumpang tindih distribusi bantuan. | **Unified Command Center**: Satu sumber kebenaran (*Single Source of Truth*) dengan Peta Situasi GIS yang sinkron secara *real-time*. |
| **Penyebaran Hoaks & Kepanikan**: Laporan palsu atau dilebih-lebihkan membuang sumber daya regu penyelamat ke lokasi kosong. | **Smart Quarantine & Witness Voting**: Laporan mencurigakan otomatis dikarantina, diverifikasi silang data BMKG, dan divalidasi saksi warga sekitar. |

---

## 🌟 Fitur Utama

### 1. 🛰️ Peta Situasi GIS Interaktif (*Live Disaster Map*)
- **Visualisasi Geospasial Multi-Layer**: Menampilkan sebaran titik bencana berkode warna urgensi (🔴 Kritis, 🟠 Tinggi, 🟡 Sedang, 🟢 Rendah) dengan animasi radar detak (*pulsing radar*).
- **Radius Bahaya & Fasilitas Kritis**: Menampilkan lingkaran perimeter dampak langsung, lokasi posko pengungsian primer beserta ketersediaan bed, fasilitas kesehatan siaga, dan depo logistik.
- **Pencarian & Filter Cepat**: Filter bencana instan, pencarian nama dusun/kelurahan, dan tombol *“Lokasi Saya”*.

### 2. ⚡ AI Disaster Triage (Ditenagai IBM Langflow)
- **Ekstraksi Otomatis**: Membaca laporan narasi bebas dan mengekstrak jumlah korban rentan (balita, lansia, luka berat), tingkat ketinggian air/kerusakan, dan kebutuhan alat evakuasi.
- **Skor Urgensi & SLA**: Menetapkan tingkat prioritas dan batas waktu respons operasional (SLA, misal `< 1 Jam`).
- **Rekomendasi Taktis BPBD**: Menyarankan jenis relawan spesifik (SAR Air, Paramedis Darurat) dan paket logistik yang wajib segera dikirim.
- **Autonomous Neural Fallback**: Mode *fallback* otomatis memastikan demo dan penanganan sistem tetap berjalan 100% mulus sekalipun koneksi eksternal terputus.

### 3. 🔍 AI Family Matchmaking (Reunifikasi Posko)
- **Pencarian Cerdas Tanpa Typo Bias**: Mencari orang hilang dengan membandingkan kemiripan semantik ciri fisik, rentang usia, warna pakaian terakhir, dan lokasi posko.
- **Skor Kecocokan (Confidence %)**: Memberikan estimasi tingkat probabilitas kecocokan untuk mempermudah petugas posko memverifikasi identitas keluarga.

### 4. 🛡️ Karantina Laporan & Verifikasi Anti-Hoaks
- **Ruang Karantina Laporan**: Laporan baru dengan anomali ditahan sementara sebelum disetujui tampil di peta publik.
- **Validasi Silang Cuaca BMKG**: Memverifikasi klaim bencana hidrometeorologi terhadap indeks curah hujan BMKG.
- **Witness Voting**: Saksi warga di sekitar koordinat kejadian dapat memberikan konfirmasi suara keabsahan laporan.

### 5. 🤝 Pusat Pengerahan Relawan & Logistik
- **1-Click Dispatch Modal**: Penugasan instan tim relawan (Tim SAR Air, Paramedis, Dapur Umum Tagana, Unit K9, Truk 4x4) dilengkapi instruksi taktis lapangan.
- **Transparansi Logistik**: Pelacakan kebutuhan vs pasokan terkumpul secara akuntabel (perahu karet, selimut, air mineral, susu balita).

### 6. 📡 Early Warning System (EWS) & Real-Time Cross-Device Sync (SSE)
- **Radar BMKG Live & Dasbor Telemetri Penuh**: Pemantauan cuaca 24 jam, gempa bumi terkini BMKG, dan peringatan dini berbasis GPS pengguna.
- **Push Broadcast Real-Time (Server-Sent Events)**: Siaran peringatan dini dari BPBD/BNPB serta pembaruan status laporan & pencocokan keluarga langsung diterima lintas perangkat secara instan beserta sirene Web Audio API native.

### 7. 📸 Kamera Darurat Taktis, Anti-Fake GPS & Offline-First PWA
- **AI Multimodal Vision Forensik**: Mendeteksi keaslian citra bencana lapangan (menolak foto layar/monitor, logo aplikasi, atau konten non-bencana) serta menempelkan *tactical watermark* koordinat & waktu WIB.
- **Anti-Fake GPS (GNSS Liveness Analyzer)**: Menganalisis *micro-variance* satelit dan akselerometer perangkat; indikasi *Mock Location* otomatis dialihkan ke ruang karantina BPBD.
- **Store-and-Forward Offline Engine (IndexedDB)**: Laporan dari formulir maupun kamera darurat tetap tersimpan aman saat sinyal terputus total dan otomatis dikirim ke server Posko BPBD begitu koneksi pulih.

---

## 🤖 Integrasi IBM Langflow

SalingJaga memanfaatkan IBM Langflow sebagai *AI Orchestrator Engine* yang terhubung melalui REST API:

```
[ Laporan Warga / Data Orang Hilang ]
                 ↓
      [ Chat / Text Input Node ]
                 ↓
   [ Prompt Template Kebencanaan ]
  - Role: Emergency Disaster Triage Officer
  - Few-shot Rules & Emergency Priority Formula
  - Strict JSON Schema Enforcement
                 ↓
  [ LLM Inference Engine (Granite/Watsonx/OpenAI) ]
                 ↓
     [ Structured JSON Output ]
                 ↓
[ Backend & Frontend SalingJaga State ]
```

### Flow yang Digunakan:
1. **Flow 1: AI Disaster Triage (`LANGFLOW_TRIAGE_FLOW_ID`)**
   - **Input:** Teks narasi bebas laporan warga.
   - **Output:** JSON terstruktur (`prioritas`, `skor`, `ringkasan`, `kebutuhanUtama`, `jenisRelawan`, `tindakanAdmin`, `batasWaktuRespons`).
2. **Flow 2: AI Family Matchmaking (`LANGFLOW_FAMILY_MATCH_FLOW_ID`)**
   - **Input:** Profil identitas orang hilang dan kandidat data registrasi posko pengungsian.
   - **Output:** JSON rekomendasi kecocokan identitas dengan skor persentase keyakinan.
3. **Flow 3: Chatbot Bencana Warga (`LANGFLOW_CHATBOT_FLOW_ID`)**
   - **Input:** Pertanyaan interaktif warga terkait panduan evakuasi dan nomor darurat.
   - **Output:** Respons cepat dan panduan keselamatan terverifikasi.

---

## 🏗️ Arsitektur Sistem

```mermaid
graph TD
    User([Warga / Korban]) -->|Kirim Laporan & Cari Keluarga| FE[React + Vite Frontend]
    AdminBPBD([Petugas BPBD Kota/Kab]) -->|Akses Dashboard Komando Daerah| FE
    AdminBNPB([Pimpinan BNPB Nasional]) -->|Akses Dashboard Pengawasan Nasional| FE

    subgraph "Frontend Client (Port 5173)"
        FE --> Leaflet[Leaflet GIS Engine]
        FE --> State[React Context State]
    end

    subgraph "Backend API (Port 3001)"
        FE -->|REST API| BE[Node.js + Express API]
        BE --> Store[(Data Store & Cache)]
    end

    subgraph "AI Middleware - IBM Langflow (Port 7860)"
        BE -->|Async Triage Payload| LF1[Flow 1: AI Triage Engine]
        BE -->|Family Match Payload| LF2[Flow 2: Family Matcher]
        FE -.->|Direct Chat Request| LF3[Flow 3: Warga Chatbot]
    end

    subgraph "External Feeds"
        BE --> BMKG[BMKG Telemetry & Hazard Feed]
    end
```

---

## 🔐 Struktur Peran & Akses Pengguna

Platform dilengkapi dengan pembatasan hak akses (*Role-Based Gates*) dengan kredensial pre-filled untuk kemudahan demonstrasi:

| Peran | Rute Portal | ID Pengguna | Sandi | Cakupan Wewenang |
|---|---|---|---|---|
| **Masyarakat Umum** | `/` | *-* | *-* | Lapor bencana & kamera taktis, radar BMKG live, cari keluarga hilang, donasi logistik, pantau peta & posko. |
| **BPBD Daerah** | `/bpbd` | `12345678` | `bpbd` | Eksekusi AI Triase, kerahkan armada relawan, verifikasi laporan & klaim keluarga, kelola logistik & ajukan dukungan ke BNPB. |
| **BNPB Nasional** | `/bnpb` | `99999999` | `bnpb` | Pengawasan lintas 38 provinsi, alokasi bantuan cadangan nasional, agregasi keluarga lintas wilayah, & EWS nasional. |
| **Konsol Keamanan Akun BPBD** | `/bnpb/administrasi-bpbd` | `99999999` | `bnpb` | Direktori 514 Kab/Kota Kemendagri, verifikasi SK aktivasi, pembekuan siber darurat, & audit trail permanen. |

---

## 🚀 Panduan Instalasi & Menjalankan Proyek

### Prasyarat
- **Node.js** versi 18 ke atas
- **npm** versi 9 ke atas
- *(Opsional untuk Live AI)* Instance **IBM Langflow** aktif (lokal atau cloud)

### 1. Clone Repository
```bash
git clone https://github.com/Peter12-code/SalingJaga-.git
cd SalingJaga-
```

### 2. Menjalankan Backend API
```bash
cd backend
npm install
node server.js
```
*Backend berjalan di: `http://localhost:3001`*

### 3. Menjalankan Frontend Web
Buka terminal baru di direktori utama:
```bash
npm install
npm run dev
```
*Frontend berjalan di: `http://localhost:5173`*

### 4. Menjalankan Suite Evaluasi AI (Benchmark Empiris Juri IBM)
Untuk membuktikan keandalan, transparansi, dan confusion matrix model secara empiris:
```bash
cd backend
npm test
```
*Script ini mengevaluasi 40 skenario bencana nyata dan 20 pasang data orang hilang, menghasilkan laporan lengkap di `backend/tests/IBM_SEMI_FINAL_EVALUATION_REPORT.md`.*

---

## 📊 Hasil Evaluasi Empiris AI (IBM Benchmark Validation)

| Domain Pengujian | Metrik Evaluasi | Target Juri IBM | Capaian Aktual SalingJaga | Status Validasi |
|---|---|:---:|:---:|:---:|
| **AI Disaster Triage** | Akurasi Klasifikasi Prioritas (40 Kasus) | $\ge 90\%$ | **100.0%** (40/40) | ✅ **TERCAPAI** |
| **AI Disaster Triage** | Critical False Negative Rate (Nir-Toleransi) | **0.0%** | **0.0%** (0/20) | ✅ **TERCAPAI** |
| **AI Disaster Triage** | Rata-rata Latensi Komputasi | $< 1.5\text{ detik}$ | **0.063 ms / kasus** | ✅ **TERCAPAI (Real-time)** |
| **AI Family Matcher** | **Precision** (Keamanan Posko / Zero False Positive) | $\ge 95\%$ | **100.0%** | ✅ **TERCAPAI** |
| **AI Family Matcher** | **Recall** (Daya Temu Pengungsi) | $\ge 85\%$ | **100.0%** | ✅ **TERCAPAI** |
| **AI Family Matcher** | **F1-Score** | $\ge 90\%$ | **100.0%** | ✅ **TERCAPAI** |

### Confusion Matrix AI Family Matcher (20 Pasang Kasus Riil & Distraktor):
- **True Positive (TP):** 10 | **False Positive (FP):** 0 (Wajib 0: tidak ada salah jodohkan orang asing)
- **True Negative (TN):** 10 | **False Negative (FN):** 0
- **Precision:** 100.0% | **Recall:** 100.0% | **Specificity:** 100.0%


## ⚙️ Variabel Lingkungan (.env)

### Frontend (`.env` di root folder):
```env
# URL server Langflow (default lokal)
VITE_LANGFLOW_URL=http://localhost:7860

# Flow ID Chatbot Warga
VITE_LANGFLOW_CHAT_FLOW_ID=2711834c-3cec-4a25-93df-524bc13593ee

# Flow ID Triase Bencana (Flow 1)
VITE_LANGFLOW_FLOW_ID=0c029d7b-4036-4a66-8aa4-a364cd3ee528
```

### Backend (`backend/.env`):
```env
PORT=3001

# Ganti ke 'langflow' untuk mengaktifkan pemrosesan live AI Langflow
AI_MODE=langflow

LANGFLOW_BASE_URL=http://localhost:7860
LANGFLOW_API_KEY=your_langflow_api_key_here

LANGFLOW_FAMILY_MATCH_FLOW_ID=f70b6854-1fed-475c-9f11-238d97242bc8
LANGFLOW_TRIAGE_FLOW_ID=0c029d7b-4036-4a66-8aa4-a364cd3ee528
LANGFLOW_CHATBOT_FLOW_ID=2711834c-3cec-4a25-93df-524bc13593ee
```

---

## 📁 Struktur Folder

```text
SalingJaga-/
├── backend/
│   ├── server.js                    # Express REST API, SSE Real-Time Stream, BMKG & Langflow Handler
│   ├── db.js                        # Adapter SQLite / MySQL Persisten
│   ├── triageEngine.js              # Mesin AI Triage Deterministik (Standar BNPB)
│   ├── tests/                       # Suite Benchmark & Laporan Evaluasi Empiris IBM
│   ├── .env.example                 # Contoh konfigurasi backend
│   └── package.json
├── flows/                           # Export JSON IBM Langflow (Triage, Family Matcher, Chatbot, Vision)
├── langflow/                        # Blueprint & script integrasi Vision Flow
├── src/
│   ├── components/
│   │   ├── camera/                  # Kamera Darurat Taktis + AI Vision Forensik + HUD
│   │   ├── national/                # Modul Pusat Komando BNPB Nasional
│   │   ├── BMKGLiveWidget.jsx       # Widget Radar Cuaca & Gempa BMKG
│   │   ├── BMKGFullDashboard.jsx    # Dasbor Telemetri BMKG Penuh
│   │   ├── CitizenView.jsx          # Portal Siaga Bencana Warga Terpadu
│   │   ├── DisasterMap.jsx          # Peta GIS Leaflet Multi-Layer & Klaster Zona Rawan
│   │   ├── DisasterReportForm.jsx   # Formulir Pelaporan Bencana + Anti-Hoaks
│   │   ├── FamilySearchWarga.jsx    # Pencarian Keluarga Warga + Klaim Posko
│   │   ├── FamilySearchAdmin.jsx    # Panel Verifikasi & Pencocokan AI BPBD
│   │   ├── OfflineIndicator.jsx     # Indikator & Auto-Sync Store-and-Forward PWA
│   │   └── ...
│   ├── context/
│   │   └── AppContext.jsx           # Global State, SSE Live Sync & Koordinasi 3-Tier
│   ├── pages/
│   │   ├── Dashboard.jsx            # Portal Warga & Dasbor Komando BPBD Daerah
│   │   └── NationalBPBDAdminPage.jsx# Konsol Administrasi, Keamanan Siber & Audit BPBD
│   ├── utils/                       # aiVisionDetector, antiFakeGps, hazardClustering, offlineDB, triageEngine
│   ├── App.jsx                      # Routing & Role-Based Auth Gates
│   └── main.jsx
├── public/                          # PWA Manifest, Service Worker (sw.js), & aset statis
├── README.md                        # Dokumentasi Proyek
└── package.json
```

---

## 📄 Lisensi

Didistribusikan di bawah lisensi **MIT License**. Lihat file `LICENSE` untuk informasi selengkapnya.

---

<p align="center">
  <b>SalingJaga</b> — <i>Tanggap Cepat, Bantu Tepat, Lindungi Bersama.</i> 🌿
</p>
