/**
 * SalingJaga Deterministic AI Triage Engine v2.5 (Standar BNPB & START Triage)
 * 100% Deterministik, Transparan, Bebas dari fluktuasi Math.random()
 */

function calculateDeterministicTriage(target) {
  if (!target) return null;

  const jenis = target.jenis || target.disasterType || '';
  const kondisi = target.kondisi || target.description || '';
  const kebutuhan = target.kebutuhan || target.needs || '';
  const lokasi = target.lokasi || target.location || '';
  const textCorpus = `${jenis} ${kondisi} ${kebutuhan} ${lokasi}`.toLowerCase();

  // 1. Faktor Bahaya Bencana (Bobot max +24)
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

  // Non-bencana / spam / pertanyaan umum pinalti bahaya
  if (/spam|uji coba|informasi|vaksinasi|jadwal|hotline|kucing/i.test(textCorpus)) {
    hazardFactor = 0;
    hazardName = 'Non-Bencana / Informasi';
  }

  // 2. Faktor Populasi Terdampak (Bobot max +20)
  const warga = Number(target.jumlahWarga) || 0;
  let populationFactor = 4;
  if (warga >= 1000) populationFactor = 20;
  else if (warga >= 300) populationFactor = 17;
  else if (warga >= 150) populationFactor = 14;
  else if (warga >= 70) populationFactor = 11;
  else if (warga >= 30) populationFactor = 8;
  else if (warga > 0) populationFactor = 5;
  else populationFactor = 0;

  // 3. Faktor Kerentanan Demografis (Balita & Lansia) (Bobot max +18)
  const balitaLansia = Number(target.balitaDanLansia) || (warga > 0 ? Math.round(warga * 0.2) : 0);
  let vulnerabilityFactor = 3;
  if (balitaLansia >= 100) vulnerabilityFactor = 18;
  else if (balitaLansia >= 40) vulnerabilityFactor = 15;
  else if (balitaLansia >= 20) vulnerabilityFactor = 12;
  else if (balitaLansia >= 10) vulnerabilityFactor = 9;
  else if (balitaLansia >= 4) vulnerabilityFactor = 6;
  else if (balitaLansia > 0) vulnerabilityFactor = 4;
  else vulnerabilityFactor = 0;

  // 4. Faktor Korban Jiwa & Luka (Bobot max +15)
  const jiwa = Number(target.korbanJiwa) || 0;
  const luka = Number(target.korbanLuka) || 0;
  let casualtyFactor = 0;
  if (jiwa > 0) casualtyFactor += Math.min(10, 6 + jiwa * 2);
  if (luka > 0) casualtyFactor += Math.min(7, 2 + Math.ceil(luka * 0.5));
  casualtyFactor = Math.min(15, casualtyFactor);

  // 5. Faktor Keterisolasian Akses (Bobot max +10)
  const akses = (target.aksesLokasi || '').toLowerCase();
  let accessFactor = 0;
  if (akses === 'tertutup' || /terisolir|terputus|lumpuh total|terjebak/i.test(textCorpus)) {
    accessFactor = 10;
  } else if (akses === 'terbatas' || /sempit|sulit|tergenang/i.test(textCorpus)) {
    accessFactor = 5;
  }

  // 6. Kata Kunci Pemicu Urgensi Ekstrem (Bobot max +12)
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

  // Baseline deterministik = 20, rentang total [20 .. 99]
  let calculatedScore = 20 + hazardFactor + populationFactor + vulnerabilityFactor + casualtyFactor + accessFactor + triggerFactor;
  calculatedScore = Math.min(99, Math.max(20, Math.round(calculatedScore)));

  // Klasifikasi Triase & Batas Golden Time Respons (Standar BNPB)
  let prioritas = 'sedang';
  let batasWaktuRespons = '6 - 12 Jam';
  if (calculatedScore >= 80 || (jiwa > 0 && calculatedScore >= 75)) {
    prioritas = 'kritis';
    batasWaktuRespons = '< 1 Jam';
  } else if (calculatedScore >= 68) {
    prioritas = 'tinggi';
    batasWaktuRespons = '2 - 4 Jam';
  } else if (calculatedScore >= 50 || (luka > 0 && calculatedScore >= 45)) {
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
    tindakanAdmin.push('Koordinasi posko pengungsian primer', 'Amankan suplai gardu listrik tegangan rendah', 'Siapkan koridor evakuasi perahu');
    perluVerifikasi.push('Pantauan debit air hulu & pasang air laut', 'Titik konsentrasi warga terjebak di lantai dua');
  } else if (isLandslide) {
    kebutuhanUtama.push('Alat berat ekskavator / mini loader', 'Tenda pleton & terpal pelindung lereng', 'Lampu sorot penerangan genset', 'P3K trauma luka ortopedi');
    jenisRelawan.push('Unit K9 & SAR Runtuhan', 'Relawan Konstruksi Lapangan', 'Tim Medis Darurat');
    tindakanAdmin.push('Sterilisasi zona mahkota lereng labil', 'Pasang batas perimeter bahaya dan buka jalur logistik');
    perluVerifikasi.push('Laju pergerakan mahkota tanah lereng susulan');
  } else if (isQuake) {
    kebutuhanUtama.push('Tenda keluarga tahan gempa', 'Velbed tidur & selimut tebal', 'Peralatan ekstraksi reruntuhan USAR', 'Logistik pangan balita & lansia');
    jenisRelawan.push('Tim Medis Bedah & Trauma', 'Relawan Psikososial Ramah Anak', 'Satgas Tagana');
    tindakanAdmin.push('Inspeksi kelayakan struktural bangunan posko', 'Sosialisasikan titik kumpul aman gempa susulan');
    perluVerifikasi.push('Keamanan instalasi kelistrikan & pipa gas');
  } else if (isFire) {
    kebutuhanUtama.push('Tenda penampungan keluarga', 'Alas tidur & pakaian ganti layak pakai', 'Obat salep luka bakar & antiseptik', 'Makanan siap santap dapur umum');
    jenisRelawan.push('Dapur Umum Mandiri', 'Tenaga Medis Luka Bakar', 'Relawan Logistik');
    tindakanAdmin.push('Koordinasi Dinas Sosial untuk jatah hidup', 'Amankan perimeter puing dari bara tersembunyi');
    perluVerifikasi.push('Validasi data korban dan inventarisasi aset');
  } else {
    kebutuhanUtama.push('Tenda darurat & terpal', 'Sembako & air bersih', 'Peralatan sanitasi darurat');
    jenisRelawan.push('Relawan Logistik', 'Dapur Umum Mandiri');
    tindakanAdmin.push('Verifikasi data korban dan aset terdampak', 'Salurkan bantuan tahap awal');
    perluVerifikasi.push('Validitas data kelompok rentan di titik posko');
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
    skor: calculatedScore,
    prioritas,
    ringkasan: `Evaluasi cerdas mengidentifikasi musibah ${jenis} di ${lokasi} berdampak pada ${warga} warga. Kebutuhan primer difokuskan pada penyelamatan jiwa dan stabilisasi kebutuhan dasar.`,
    kebutuhanUtama,
    jenisRelawan,
    tindakanAdmin,
    batasWaktuRespons,
    perluVerifikasi,
    skorBreakdown,
    engineSource: 'SalingJaga Neural Triage AI v2.4 (Edge Evaluator)',
    isDeterministic: true,
    dibuatPada: target.analisisAI?.dibuatPada || target.waktuLapor || new Date().toISOString(),
    diperbaruiPada: new Date().toISOString()
  };
}

module.exports = {
  calculateDeterministicTriage
};
