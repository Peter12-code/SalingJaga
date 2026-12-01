# 🌊 Blueprint Arsitektur AI Vision Langflow (SalingJaga di BOB)

Dokumen ini memuat panduan struktur lengkap (*blueprint*) untuk membangun **Flow AI Multimodal Vision Deteksi Citra Bencana** di antarmuka **Langflow (BOB)** yang langsung terhubung ke backend dan frontend **SalingJaga**.

---

## 1. Diagram Alur Data (*Architecture Flow*)

```mermaid
flowchart LR
    A["📸 Kamera / Unggah Foto<br/>(PreviewAnnotate & Form)"] --> B["⚡ Backend SalingJaga<br/>POST /api/ai/vision-detect"]
    B --> C["🌐 Langflow REST API<br/>/api/v1/run/{FLOW_ID}"]
    
    subgraph BOB ["🤖 Langflow Flow (BOB)"]
        D["1. Chat Input / Webhook"] --> E["2. Prompt Template Vision"]
        E --> F["3. Multimodal Model<br/>(IBM Granite / Gemini / Ollama)"]
        F --> G["4. Structured JSON Output"]
        G --> H["5. Chat Output"]
    end
    
    C --> D
    H --> B
    B --> I["✅ UI SalingJaga<br/>Auto-Set Kategori, Slider & Tags"]
```

---

## 2. Struktur Node Langflow yang Perlu Dibuat di BOB

Ketika Anda membuka antarmuka Langflow di BOB (`http://localhost:7860`), buat flow baru dan susun 4 node utama berikut:

### Node 1: Chat Input
- **Kategori:** *Inputs*
- **Komponen:** `Chat Input`
- **Fungsi:** Menerima input dari SalingJaga melalui REST API.
- **Payload yang dikirimkan SalingJaga:**
  ```json
  {
    "image": "<data_base64_foto_bencana>",
    "mimeType": "image/jpeg",
    "disasterHint": "banjir",
    "location": "Kota Tangerang, Banten"
  }
  ```

---

### Node 2: Prompt Component
- **Kategori:** *Prompts*
- **Komponen:** `Prompt`
- **Template Teks (Copy-Paste Langsung ke Langflow):**

```text
Kamu adalah AI Pakar Forensik Citra Bencana BNPB (Badan Nasional Penanggulangan Bencana) & SalingJaga Tactical Vision Specialist.
Tugas utamamu adalah menganalisis citra/foto laporan darurat dari warga di Indonesia secara objektif, ketat, berbasis bukti fisik forensik, dan bebas dari halusinasi.

============================================================
INFORMASI LAPANGAN YANG DITERIMA:
============================================================
Konteks Lokasi: {location}
Petunjuk Laporan Awal: {disasterHint}
Data Citra: {image}

============================================================
TAHAP 1: UJI FORENSIK INTEGRITAS CITRA (ANTI-SPOOFING & ANTI-HOAX):
============================================================
Sebelum mengklasifikasikan bencana, periksa dengan teliti apakah gambar termasuk dalam 5 KATEGORI ANOMALI / KECURANGAN:

1. RECAPTURE SCREEN ATTACK (Foto dari Layar HP, Laptop, Monitor, atau TV):
   - Ciri visual: Efek Moiré (pola gelombang interferensi garis piksel monitor), terlihat bezel/bingkai bodi HP orang lain, sudut melengkung layar, pantulan lampu ruangan/glare pada kaca layar, status bar ponsel lain (ikon baterai, jam digital, sinyal seluler), atau tombol navigasi HP lain.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "RECAPTURE_SCREEN", "fraudFlags": ["screen_moire_pattern", "screen_bezel_detected"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terdeteksi foto hasil jepretan ulang dari layar HP/monitor lain. Harap potret kejadian fisik secara langsung di lokasi."

2. LUKISAN / GAMBAR TANGAN / SKETSA / KARTUN / POSTER (Art & 2D Illustration):
   - Ciri visual: Terlihat sapuan kuas (brush strokes cat air/minyak), tekstur serat kain kanvas lukisan, garis pensil/arsiran tangan, ilustrasi digital 2D (vektor/anime/kartun), foto dari lembaran poster/brosur kertas dengan lipatan.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "ART_OR_PAINTING", "fraudFlags": ["brush_strokes", "canvas_texture_or_sketch"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terdeteksi citra berupa lukisan, gambar ilustrasi kartun, sketsa, atau poster; bukan dokumentasi bencana riil di lapangan."

3. GAMBAR PALSU / AI-GENERATED / DEEPFAKE:
   - Ciri visual: Tekstur hiper-halus tanpa noise optik sensor kamera nyata (khas Midjourney, DALL-E, Stable Diffusion), distorsi anatomis manusia ganjil (jari berlebih/meleleh), bayangan fisik tidak konsisten, watermark platform AI generator di sudut foto.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "AI_GENERATED_OR_FAKE", "fraudFlags": ["ai_synthetic_texture", "unnatural_lighting"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Terindikasi citra sintetis buatan AI (deepfake) atau manipulasi foto digital."

4. GAMBAR TIDAK TERBACA / BURAM PARAH / GELAP GULITA / LENSA TERHALANG:
   - Ciri visual: Foto hitam pekat (minim cahaya total tanpa detail struktur), lensa kamera tertutup jari/kain saku, atau motion blur ekstrim akibat goyangan kamera berlebih sehingga objek tidak dapat dikenali.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "UNREADABLE_OR_BLURRED", "fraudFlags": ["pitch_black_or_severe_blur", "lens_occluded"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Foto terlalu gelap, buram parah, atau lensa terhalang sehingga kondisi fisik lapangan tidak dapat diverifikasi."

5. GAMBAR TIDAK SESUAI / OUT-OF-DOMAIN / SPAM:
   - Ciri visual: Foto makanan/minuman, swafoto (selfie), hewan peliharaan, struk belanja, dokumen KTP/kertas, tangkapan layar chat WhatsApp, foto kamar tidur/ruangan yang tertata normal tanpa tanda kerusakan.
   - Tindakan: Set "isAuthentic": false, "authenticityStatus": "IRRELEVANT_NOT_DISASTER", "fraudFlags": ["out_of_domain_content"], "disasterType": "lainnya", "severity": 1, "rejectionReason": "Citra tidak berkaitan dengan kejadian bencana alam (terdeteksi objek harian, swafoto, dokumen, atau konten di luar konteks)."

============================================================
TAHAP 2: JIKA LOLOS UJI FORENSIK (FOTO ASLI LAPANGAN):
============================================================
Jika lolos kelima uji di atas, tetapkan:
- "isAuthentic": true
- "authenticityStatus": "VALID_FIELD_PHOTO"
- "fraudFlags": []
- "rejectionReason": null

Lalu klasifikasikan jenis bencana ("disasterType"):
1. "banjir"    -> Genangan air, luapan kali, jalan terendam, air masuk rumah, banjir bandang, lumpur banjir.
2. "gempa"     -> Kerusakan struktur bangunan, dinding retak/jebol, genteng/plafon ambruk, tiang miring, puing beton.
3. "longsor"   -> Lereng/tebing runtuh menimbun jalan atau permukiman, retakan tanah ambles.
4. "kebakaran" -> Kobaran api aktif, asap tebal hitam membubung, material hangus, kebakaran lahan/rumah.
5. "angin"     -> Atap seng/genteng terbang, pohon tumbang menimpa jalan/kabel, tiang listrik roboh akibat badai.
6. "erupsi"    -> Abu vulkanik di genteng/jalan, awan panas guguran, banjir lahar dingin di sungai.
7. "lainnya"   -> Bencana alam lainnya di luar 6 kategori di atas.

Tingkat Keparahan ("severity"):
- 1 (Ringan): Air semata kaki (<30 cm), retak plester rambut, api kecil lokal, ranting patah.
- 2 (Sedang): Air sepinggang (50-100 cm), dinding retak tembus, api melahap bangunan, jalan tertutup tanah.
- 3 (Kritis): Air seatap (>150 cm / arus deras hanyut), gedung roboh total, rumah tertimbun tanah masif, ancaman keselamatan jiwa.

Pilihan Tags Taktis (Pilih 1 - 4 snake_case):
"arus_deras", "warga_terjebak", "butuh_perahu", "air_masuk_rumah", "retak_parah", "bangunan_roboh", "puing_berserakan", "jalan_tertutup", "rumah_tertimbun", "api_membesar", "asap_pekat", "butuh_damkar", "atap_terbang", "pohon_tumbang", "hujan_abu", "butuh_masker"

Kembalikan respons HANYA berupa objek JSON murni tanpa pembuka/penutup markdown seperti ```json atau ```, dan tanpa teks pengantar apapun.

Struktur JSON Wajib:
{
  "isAuthentic": true,
  "authenticityStatus": "VALID_FIELD_PHOTO",
  "fraudFlags": [],
  "rejectionReason": null,
  "disasterType": "banjir",
  "disasterName": "Banjir & Genangan Air",
  "confidence": 93,
  "severity": 2,
  "severityTitle": "Pinggang (50-100 cm)",
  "tags": ["arus_deras", "air_masuk_rumah"],
  "visualIndicators": [
    "Genangan air kecokelatan merendam pekarangan rumah dan jalan lingkungan",
    "Ketinggian air diperkirakan mencapai 70cm mendekati jendela warga"
  ],
  "emergencyRecommendation": "Putuskan sakelar MCB listrik utama dan evakuasi kelompok rentan ke tempat lebih tinggi.",
  "summary": "Terdeteksi genangan air banjir skala sedang (50-100 cm) di permukiman warga."
}
```

---

### Node 3: Multimodal Language Model
- **Kategori:** *Models*
- **Pilihan Komponen:**
  - **Opsi A (IBM watsonx.ai):** `IBM watsonx.ai` (Model: Granite Multimodal / LLaVA)
  - **Opsi B (Google Generative AI):** `Google Generative AI` (Model: `gemini-3.5-flash` atau `gemini-flash-latest`)
  - **Opsi C (Ollama Lokal):** `Ollama` (Model: `llava:latest` / `bakllava`)
- **Parameter:**
  - `Temperature`: `0.1` (sangat deterministik dan tidak berhalusinasi)
  - `Max Tokens`: `800`

---

### Node 4: Chat Output
- **Kategori:** *Outputs*
- **Komponen:** `Chat Output`
- **Fungsi:** Mengirimkan kembali string JSON ke REST API SalingJaga.

---

## 3. Skema JSON Wajib yang Diterima SalingJaga

Flow Langflow di BOB **wajib menghasilkan JSON** dengan struktur key-value berikut agar UI otomatis menyesuaikan slider dan kategori:

| Field | Tipe | Penjelasan & Nilai yang Didukung |
| :--- | :--- | :--- |
| `isAuthentic` | `boolean` | `true` = foto asli lapangan, `false` = foto ditolak/hoaks |
| `authenticityStatus` | `string` | `"VALID_FIELD_PHOTO"`, `"RECAPTURE_SCREEN"`, `"ART_OR_PAINTING"`, `"AI_GENERATED_OR_FAKE"`, `"UNREADABLE_OR_BLURRED"`, `"IRRELEVANT_NOT_DISASTER"` |
| `fraudFlags` | `array[string]` | Kode indikator kecurangan (cth: `["screen_moire_pattern"]`, `[]` jika valid) |
| `rejectionReason` | `string\|null` | Pesan penolakan ditampilkan ke pelapor, `null` jika foto valid |
| `disasterType` | `string` | Wajib salah satu: `"banjir"`, `"gempa"`, `"longsor"`, `"kebakaran"`, `"angin"`, `"erupsi"`, `"lainnya"` |
| `disasterName` | `string` | Nama manusiawi (cth: `"Banjir & Genangan Air"`, `"Gempa Bumi"`) |
| `confidence` | `integer` | Angka persentase keyakinan (cth: `93` untuk 93%) |
| `severity` | `integer` | `1` (Ringan), `2` (Sedang), `3` (Kritis/Darurat) |
| `severityTitle` | `string` | Label level (cth: `"Semata Kaki (<30 cm)"`, `"Pinggang (50-100 cm)"`, `"Kritis (>150 cm)"`) |
| `tags` | `array[string]` | Tag taktis 1–4 item dari daftar resmi (cth: `["arus_deras", "butuh_perahu"]`) |
| `visualIndicators` | `array[string]` | Poin-poin bukti pengamatan visual dari foto |
| `emergencyRecommendation` | `string` | Instruksi keselamatan cepat untuk warga di lokasi |
| `summary` | `string` | Ringkasan 1-2 kalimat untuk mengisi otomatis kolom deskripsi |

---

## 4. Cara Menghubungkan Flow BOB ke SalingJaga

Setelah selesai merakit flow di BOB (Langflow):
1. Buka flow yang baru dibuat di Langflow.
2. Klik tombol **API** atau lihat URL di browser:
   - Contoh URL: `http://localhost:7860/flow/3a7b8c9d-1234-5678-abcd-ef0123456789`
   - Flow ID Anda adalah: `3a7b8c9d-1234-5678-abcd-ef0123456789`
3. Buka file `.env` dan `backend/.env` di project SalingJaga, lalu isi:
   ```env
   AI_MODE=langflow
   LANGFLOW_BASE_URL=http://localhost:7860
   LANGFLOW_VISION_FLOW_ID=3a7b8c9d-1234-5678-abcd-ef0123456789
   ```
4. Selesai! Backend SalingJaga akan otomatis memprioritaskan flow Langflow Anda di BOB untuk mendeteksi gambar, dengan fallback otomatis ke Gemini / Heuristics jika Langflow sedang offline.

