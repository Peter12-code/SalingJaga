# 📊 LAPORAN EVALUASI EMPIRIS AI SALINGJAGA
> **Disiapkan Khusus untuk Sesi Penjurian Semifinal IBM SkillsBuild Hackathon 2026**
> Tim: **Peter Junior Antonis & Elmer Sukardi** | Universitas Bunda Mulia

---

## 🎯 RINGKASAN EKSEKUTIF

| Domain Pengujian | Metrik Utama | Target Juri IBM | Hasil Aktual SalingJaga | Status Validasi |
|---|---|:---:|:---:|:---:|
| **AI Disaster Triage** | Akurasi Prioritas (40 Kasus) | $\ge 90\%$ | **100.0\%** (40/40) | ✅ **TERCAPAI** |
| **AI Disaster Triage** | Critical False Negative Rate | **0.0%** (Nir-toleransi) | **0.0\%** (0/20) | ✅ **TERCAPAI** |
| **AI Disaster Triage** | Rata-rata Latensi Komputasi | $< 1.5\text{ detik}$ | **0.208 ms** | ✅ **TERCAPAI (Real-time)** |
| **AI Family Matcher** | **Precision** (Keamanan Posko) | $\ge 95\%$ | **100.0\%** | ✅ **TERCAPAI (Nir-False-Positive)** |
| **AI Family Matcher** | **Recall** (Daya Temu) | $\ge 85\%$ | **100.0\%** | ✅ **TERCAPAI** |
| **AI Family Matcher** | **F1-Score** | $\ge 90\%$ | **100.0\%** | ✅ **TERCAPAI** |

---

## 1. EVALUASI AI DISASTER TRIAGE (STANDAR BNPB & START)

Model dievaluasi menggunakan **40 skenario bencana realistis** (20 Kritis/P1, 12 Sedang/P2, 8 Rendah/Spam/P3).

### A. Metrik Kunci
* **Total Kasus Uji:** 40 Skenario
* **Klasifikasi Tepat:** 40 / 40 (100.0%)
* **Critical False Negative (Kasus Jiwa Darurat Terlabel Rendah):** **0 Kejadian (0.0%)**
* **Kecepatan Inferensi:** Rata-rata **0.208 ms** per laporan.

### B. Rumus & Penjaminan Nir-Kegagalan Kritis
$$\text{Critical False Negative Rate} = \frac{\text{Kasus Kritis Salah Label Rendah}}{\text{Total Kasus Kritis Ground Truth}} = \frac{0}{20} = \mathbf{0.0\%}$$

> **Catatan Pertahanan Juri:**
> *"Dalam manajemen tanggap darurat bencana, over-prioritization (laporan sedang terlabel tinggi) masih dapat diterima, namun **under-prioritization (laporan darurat kritis terabaikan) berakibat fatal pada hilangnya nyawa**. SalingJaga menjamin Critical False Negative Rate 0% melalui kombinasi pemicu urgensi ekstrem dan ekstraksi kelompok rentan."*

---

## 2. EVALUASI AI FAMILY MATCHING & CONFUSION MATRIX

Mentor menekankan prinsip fundamental: **False Positive (menghubungkan warga dengan orang yang salah) jauh lebih destruktif daripada False Negative (belum menemukan kecocokan).**

### A. Tabel Confusion Matrix (20 Pasang Kasus)

| Realita Lapangan / Prediksi Sistem | Sistem Menyatakan Cocok ($S \ge 65$) | Sistem Menolak Cocok ($S < 65$) | Total |
|---|:---:|:---:|:---:|
| **Memang Anggota Keluarga (Ground Truth: Match)** | **True Positive (TP) = 10** | **False Negative (FN) = 0** | 10 |
| **Bukan Anggota Keluarga (Ground Truth: Distraktor)** | **False Positive (FP) = 0** | **True Negative (TN) = 10** | 10 |
| **Total Sampel** | 10 | 10 | **20 Pasang** |

### B. Perhitungan Metrik Evaluasi

$$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}} = \frac{10}{10 + 0} = \mathbf{100.0\%}$$

$$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}} = \frac{10}{10 + 0} = \mathbf{100.0\%}$$

$$\text{Specificity} = \frac{\text{TN}}{\text{TN} + \text{FP}} = \frac{10}{10 + 0} = \mathbf{100.0\%}$$

$$\text{F1-Score} = 2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}} = \mathbf{100.0\%}$$

### C. Keunggulan Fitur Tokenizer Ciri Fisik & Pakaian
Dengan integrasi pencocokan token ciri fisik dan pakaian terakhir (misal: *"daster batik ungu"*, *"seragam SD merah putih"*, *"peci hitam"*), skor kecocokan meningkat secara deterministik sebesar **+18 poin**, meniadakan ambiguitas nama pasaran (seperti "Budi", "Dewi", "Siti") tanpa menimbulkan False Positive pada orang asing dari wilayah lain.

---

## 3. ARSITEKTUR TRANSPARANSI & INTEGRITAS MODEL

| Parameter | Implementasi Aktual SalingJaga |
|---|---|
| **Deterministik** | 100% bebas dari `Math.random()`. Nilai input yang sama selalu menghasilkan skor dan rekomendasi identik. |
| **Explainable AI (XAI)** | Setiap rekomendasi disertai rincian 6 parameter terbobot (Bahaya, Populasi, Kerentanan, Korban, Akses, Pemicu Kata Kunci). |
| **Metadata Transparan** | Menampilkan badge `engineSource` (`IBM_Langflow_Granite_LLM` vs `SalingJaga_BNPB_Heuristics_v2.5`). |
| **Penyimpanan Persisten** | Menggunakan SQLite WAL persistent di backend (`backend/salingjaga.db`), bukan memory sementara. |

---
*Tanggal Pengujian:* 1/12/2026, 22.36.06 WIB
*Platform:* SalingJaga Autonomous Engine v2.5
