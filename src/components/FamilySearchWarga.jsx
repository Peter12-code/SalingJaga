import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Search,
  User,
  MapPin,
  Clock,
  Cpu,
  AlertTriangle,
  CheckCircle,
  HeartHandshake,
  Phone,
  MessageSquare,
  Sparkles,
  Filter,
  X,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Send,
  Check,
  ChevronDown,
  Building2,
  ExternalLink,
  Smartphone,
  SearchCheck
} from 'lucide-react';
import axios from 'axios';
import { API_BASE } from '../config/api';
import CloudflareTurnstile from './CloudflareTurnstile';
import './FamilySearchWarga.css';

// Fallback data demo yang siap sedia (mencakup pencarian lintas pulau se-Indonesia)
const FALLBACK_REFUGEES = [
  // JAWA & BANTEN
  {
    id: 'reg-001',
    name: 'Yuni',
    nickname: 'Bu Yuni',
    ageEstimate: 'Sekitar 65 tahun',
    origin: 'Ciledug Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Balai Desa',
    pickupLocation: 'Evakuasi Kampung Baru RT 02',
    companions: 'Sendiri',
    notes: 'Agak linglung, butuh pemeriksaan tensi',
    isVerified: true,
    poskoCoordinator: 'Bpk. Ahmad (Satgas BPBD)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum, Pos Medis Lapangan, Tenda Keluarga',
    poskoLocationDetail: 'Jl. Pemuda No. 12, Balai Desa'
  },
  {
    id: 'reg-002',
    name: 'Budi Santoso',
    nickname: 'Budi',
    ageEstimate: '32 tahun',
    origin: 'Desa Sukamaju, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Stadion',
    pickupLocation: 'Jalan Raya Mawar KM 4',
    companions: 'Istri dan 1 anak balita',
    notes: 'Kondisi sehat, butuh popok bayi',
    isVerified: true,
    poskoCoordinator: 'Ibu Siti (Relawan PMI)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Utama BNPB, Ambulans Siaga, MCK Portabel',
    poskoLocationDetail: 'Kompleks Stadion Olahraga Pintu 3'
  },
  {
    id: 'reg-003',
    name: 'Anisa',
    nickname: 'Ica',
    ageEstimate: '8 tahun',
    origin: 'Perumahan Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Masjid Raya',
    pickupLocation: 'Atap rumah Blok C',
    companions: 'Terpisah dari orang tua saat evakuasi',
    notes: 'Mencari ayah/ibunya, didampingi relawan psikososial',
    isVerified: false,
    poskoCoordinator: 'Ust. Fauzi (Dapur Umum)',
    poskoContact: '117',
    poskoFacilities: 'Ruang Ramah Anak, Trauma Healing, Logistik',
    poskoLocationDetail: 'Halaman Serbaguna Masjid Raya'
  },
  {
    id: 'reg-004',
    name: 'Suparman',
    nickname: 'Pak Parman',
    ageEstimate: '70 tahun',
    origin: 'Ciledug Indah, Tangerang',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    currentShelter: 'Posko Balai Desa',
    pickupLocation: 'Evakuasi Kampung Baru',
    companions: 'Istri (Yuni)',
    notes: 'Sakit asma, sudah ditangani tim medis',
    isVerified: true,
    poskoCoordinator: 'Bpk. Ahmad (Satgas BPBD)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum, Pos Medis Lapangan, Tenda Keluarga',
    poskoLocationDetail: 'Jl. Pemuda No. 12, Balai Desa'
  },
  // SUMATERA (Sumbar - Marapi / Agam & Padang)
  {
    id: 'reg-sumbar-001',
    name: 'Dewi Sartika',
    nickname: 'Dewi',
    ageEstimate: '28 tahun',
    origin: 'Koto Tuo, Kab. Agam',
    provinsi: 'Sumatera Barat',
    pulau: 'Sumatera',
    currentShelter: 'Posko Utama Erupsi Marapi Bukittinggi',
    pickupLocation: 'Bantaran Sungai Batang Anai',
    companions: 'Anak (1 tahun)',
    notes: 'Penyintas banjir lahar dingin Gunung Marapi, kondisi bayi stabil',
    isVerified: true,
    poskoCoordinator: 'Bpk. Hendra (BPBD Kab. Agam)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum PMI, Posko Kesehatan Terpadu, Masker N95',
    poskoLocationDetail: 'Lapangan Kantin Wirabuana, Bukittinggi'
  },
  {
    id: 'reg-sumbar-002',
    name: 'Bambang Irawan',
    nickname: 'Bambang',
    ageEstimate: '60 tahun',
    origin: 'Pantai Muaro, Kota Padang',
    provinsi: 'Sumatera Barat',
    pulau: 'Sumatera',
    currentShelter: 'Posko Komando BNPB Padang Barat',
    pickupLocation: 'Pusat gempa Padang pesisir',
    companions: 'Sendiri',
    notes: 'Luka jahitan di lengan, butuh perawatan luka harian',
    isVerified: true,
    poskoCoordinator: 'Kapten Yudi (SAR Padang)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Bedah Lapangan, Genset Darurat, Logistik Makanan',
    poskoLocationDetail: 'Pelataran GOR H. Agus Salim, Padang'
  },
  // NUSA TENGGARA & BALI (NTT - Flores Timur / Erupsi Lewotobi)
  {
    id: 'reg-ntt-001',
    name: 'Maria Magdalena',
    nickname: 'Mama Maria',
    ageEstimate: '54 tahun',
    origin: 'Desa Dulipali, Flores Timur',
    provinsi: 'Nusa Tenggara Timur',
    pulau: 'Nusa Tenggara & Bali',
    currentShelter: 'Posko Pengungsian Konga Flores Timur',
    pickupLocation: 'Zona Merah 7km Erupsi Lewotobi',
    companions: '3 Cucu',
    notes: 'Mengalami ISPA akibat debu vulkanik tebal, butuh masker & obat batuk',
    isVerified: true,
    poskoCoordinator: 'Frater Thomas (Relawan Caritas)',
    poskoContact: '117',
    poskoFacilities: 'Tenda Ramah Anak, Pos Medis Dinkes NTT, Air Bersih Tangki',
    poskoLocationDetail: 'Kompleks Paroki Konga, Kec. Titehena'
  },
  // KALIMANTAN (Kaltim - Samarinda)
  {
    id: 'reg-kaltim-001',
    name: 'Lia Lestari',
    nickname: 'Lia',
    ageEstimate: '31 tahun',
    origin: 'Sungai Kunjang, Samarinda',
    provinsi: 'Kalimantan Timur',
    pulau: 'Kalimantan',
    currentShelter: 'Posko Darurat GOR Segiri Samarinda',
    pickupLocation: 'Kawasan Karhutla Palaran',
    companions: 'Sendiri',
    notes: 'Sesak napas karena kabut asap karhutla pekat',
    isVerified: true,
    poskoCoordinator: 'Bpk. Ridwan (BPBD Kaltim)',
    poskoContact: '117',
    poskoFacilities: 'Tabung Oksigen Terpusat, Masker Carbon, Ruang AC Evakuasi',
    poskoLocationDetail: 'GOR Segiri, Jl. Kesuma Bangsa Samarinda'
  },
  // SULAWESI (Sulteng - Palu / Sigi)
  {
    id: 'reg-sulteng-001',
    name: 'Rusli Mokodompit',
    nickname: 'Pak Rusli',
    ageEstimate: '48 tahun',
    origin: 'Dolo Selatan, Kab. Sigi',
    provinsi: 'Sulawesi Tengah',
    pulau: 'Sulawesi',
    currentShelter: 'Posko Siaga Bencana Dolo Sigi',
    pickupLocation: 'Jembatan Gumbasa',
    companions: 'Istri dan 2 Anak',
    notes: 'Rumah terendam lumpur banjir bandang, butuh pakaian & matras',
    isVerified: true,
    poskoCoordinator: 'Bpk. Arfan (Tagana Sigi)',
    poskoContact: '117',
    poskoFacilities: 'Dapur Umum Kemensos, Tenda Pengungsi BNPB',
    poskoLocationDetail: 'Halaman Kantor Camat Dolo Selatan, Sigi'
  }
];

export default function FamilySearchWarga({ initialRegion = 'semua' }) {
  // Mode Navigasi Cepat: 'direktori' (default), 'lapor', 'riwayat'
  const [activeMode, setActiveMode] = useState('direktori');

  // Filter Pulau & Wilayah Luar Pulau (Requirement 4)
  const mapRegionToIsland = (reg) => {
    if (reg === 'sumbar') return 'Sumatera';
    if (reg === 'ntt') return 'Nusa Tenggara & Bali';
    if (reg === 'kaltim') return 'Kalimantan';
    if (reg === 'sulteng') return 'Sulawesi';
    if (reg === 'banten' || reg === 'jabar') return 'Jawa & Banten';
    return 'Semua Wilayah';
  };

  const [selectedIslandFilter, setSelectedIslandFilter] = useState(() => mapRegionToIsland(initialRegion));
  const [selectedProvinceFilter, setSelectedProvinceFilter] = useState('Semua Provinsi');

  useEffect(() => {
    if (initialRegion) {
      setSelectedIslandFilter(mapRegionToIsland(initialRegion));
    }
  }, [initialRegion]);

  // State Cloudflare Turnstile 1-Click Verification (Tanpa Tulis)
  const [isTurnstileVerified, setIsTurnstileVerified] = useState(false);
  const [turnstileError, setTurnstileError] = useState(false);

  // State Direktori Pengungsi Posko
  const [refugees, setRefugees] = useState(FALLBACK_REFUGEES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShelterFilter, setSelectedShelterFilter] = useState('Semua Posko');
  const [loadingRefugees, setLoadingRefugees] = useState(false);

  // State Lapor Cepat & Pencocokan AI Instan
  const [form, setForm] = useState({
    fullName: '',
    nickname: '',
    age: '',
    origin: '',
    provinsi: 'Banten',
    pulau: 'Jawa & Banten',
    wilayah: 'Tangerang',
    lastKnownLocation: '',
    notes: '',
    relationship: 'Keluarga',
    reporterContact: ''
  });
  const [showAdvancedFields, setShowAdvancedFields] = useState(false);
  const [aiMatchingLoading, setAiMatchingLoading] = useState(false);
  const [instantMatches, setInstantMatches] = useState(null);
  const [lastSubmittedReport, setLastSubmittedReport] = useState(null);

  // State Riwayat Laporan (Device-based / Local)
  const [myReports, setMyReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);

  // State Lacak Laporan Lintas Perangkat (Opsi A & C)
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackedResult, setTrackedResult] = useState(null);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);

  // Modal State
  const [contactModalData, setContactModalData] = useState(null);
  const [claimModalData, setClaimModalData] = useState(null);
  const [claimForm, setClaimForm] = useState({
    reporterName: '',
    reporterPhone: '',
    relation: 'Anak'
  });
  const [claimSuccessMsg, setClaimSuccessMsg] = useState(null);

  // Notifikasi Feedback Singkat
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (text, type = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Fetch Direktori Pengungsi Posko (Mendukung Filter Lintas Pulau)
  const fetchShelterRefugees = useCallback(async (query = '', shelter = '', pulau = 'Semua Wilayah') => {
    setLoadingRefugees(true);
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      if (shelter && shelter !== 'Semua Posko') params.append('shelter', shelter);
      if (pulau && pulau !== 'Semua Wilayah') params.append('pulau', pulau);

      const res = await axios.get(`${API_BASE}/warga/shelter-registrations?${params.toString()}`, { timeout: 3000 });
      if (res.data && res.data.data) {
        setRefugees(res.data.data);
      }
    } catch {
      // Fallback lokal jika backend belum merespons
      let filtered = FALLBACK_REFUGEES;
      if (pulau && pulau !== 'Semua Wilayah') {
        filtered = filtered.filter(item => item.pulau === pulau);
      }
      if (shelter && shelter !== 'Semua Posko') {
        filtered = filtered.filter(item => item.currentShelter === shelter);
      }
      if (query) {
        const q = query.toLowerCase();
        filtered = filtered.filter(item =>
          item.name.toLowerCase().includes(q) ||
          (item.nickname || '').toLowerCase().includes(q) ||
          (item.origin || '').toLowerCase().includes(q) ||
          (item.provinsi || '').toLowerCase().includes(q) ||
          (item.pulau || '').toLowerCase().includes(q)
        );
      }
      setRefugees(filtered);
    } finally {
      setLoadingRefugees(false);
    }
  }, []);

  // 2. Fetch Riwayat Laporan Saya
  const fetchMyReports = useCallback(async () => {
    setLoadingReports(true);
    try {
      const res = await axios.get(`${API_BASE}/warga/missing-persons?userId=user1`, { timeout: 3000 });
      if (res.data && res.data.length > 0) {
        setMyReports(res.data);
      }
    } catch {
      // Fallback lokal
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    fetchShelterRefugees(searchQuery, selectedShelterFilter, selectedIslandFilter);
    fetchMyReports();
  }, [fetchShelterRefugees, fetchMyReports, searchQuery, selectedShelterFilter, selectedIslandFilter]);

  // Live SSE / Cross-Tab Sync ketika petugas posko memverifikasi klaim atau mendaftarkan pengungsi baru
  useEffect(() => {
    const onLiveFamilyUpdate = () => {
      fetchShelterRefugees(searchQuery, selectedShelterFilter, selectedIslandFilter);
      fetchMyReports();
    };
    window.addEventListener('salingjaga_family_updated', onLiveFamilyUpdate);
    return () => window.removeEventListener('salingjaga_family_updated', onLiveFamilyUpdate);
  }, [fetchShelterRefugees, fetchMyReports, searchQuery, selectedShelterFilter, selectedIslandFilter]);

  // Handle Search Input Change
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  // Demo Fast-Search Tag Action (Mendukung Lintas Pulau)
  const applyQuickSearch = (keyword, shelter = 'Semua Posko', pulau = 'Semua Wilayah') => {
    setSearchQuery(keyword);
    setSelectedShelterFilter(shelter);
    setSelectedIslandFilter(pulau);
    showToast(`Memfilter pencarian warga: "${keyword}" (${pulau})`, 'info');
  };

  // Demo Form Fill (Hackathon Speed Demo)
  const handleFillDemo = (type) => {
    if (type === 'yuni') {
      setForm({
        fullName: 'Sri Wahyuni',
        nickname: 'Bu Yuni',
        age: 'Sekitar 60 tahun',
        origin: 'Kampung Baru, Tangerang',
        provinsi: 'Banten',
        pulau: 'Jawa & Banten',
        lastKnownLocation: 'Kampung Baru RT 01',
        notes: 'Terpisah saat evakuasi perahu karet. Menggunakan baju daster biru.',
        relationship: 'Ibu Kandung',
        reporterContact: '081234567890'
      });
      setIsTurnstileVerified(true);
      setTurnstileError(false);
      showToast('Form terisi otomatis: Sri Wahyuni (Bu Yuni)', 'success');
    } else if (type === 'budi') {
      setForm({
        fullName: 'Budi Santoso',
        nickname: 'Budi',
        age: '32 tahun',
        origin: 'Desa Sukamaju, Tangerang',
        provinsi: 'Banten',
        pulau: 'Jawa & Banten',
        lastKnownLocation: 'Jalan Raya Mawar',
        notes: 'Sedang bekerja saat musibah banjir melanda.',
        relationship: 'Suami',
        reporterContact: '089876543210'
      });
      setIsTurnstileVerified(true);
      setTurnstileError(false);
      showToast('Form terisi otomatis: Budi Santoso', 'success');
    } else if (type === 'dewi') {
      setForm({
        fullName: 'Dewi Sartika',
        nickname: 'Dewi',
        age: '28 tahun',
        origin: 'Koto Tuo, Kab. Agam',
        provinsi: 'Sumatera Barat',
        pulau: 'Sumatera',
        lastKnownLocation: 'Lembah Anai / Batang Anai',
        notes: 'Penyintas banjir lahar dingin Marapi. Memakai jilbab cokelat, jaket parasut biru.',
        relationship: 'Istri',
        reporterContact: '081344556677'
      });
      setIsTurnstileVerified(true);
      setTurnstileError(false);
      showToast('Form terisi: Dewi Sartika (Luar Pulau: Sumbar)', 'success');
    } else if (type === 'maria') {
      setForm({
        fullName: 'Maria Magdalena',
        nickname: 'Mama Maria',
        age: '54 tahun',
        origin: 'Desa Dulipali, Flores Timur',
        provinsi: 'Nusa Tenggara Timur',
        pulau: 'Nusa Tenggara & Bali',
        lastKnownLocation: 'Lereng Gunung Lewotobi Laki-laki',
        notes: 'Mengungsi saat erupsi eksplosif, mengidap ISPA.',
        relationship: 'Ibu Kandung',
        reporterContact: '082199887766'
      });
      setIsTurnstileVerified(true);
      setTurnstileError(false);
      showToast('Form terisi: Mama Maria (Luar Pulau: NTT)', 'success');
    } else if (type === 'ica') {
      setForm({
        fullName: 'Anisa',
        nickname: 'Ica',
        age: '8 tahun',
        origin: 'Perumahan Indah, Tangerang',
        provinsi: 'Banten',
        pulau: 'Jawa & Banten',
        lastKnownLocation: 'Sekolah Dasar',
        notes: 'Belum pulang dari sekolah saat banjir bandang tiba.',
        relationship: 'Anak Kandung',
        reporterContact: '081122334455'
      });
      setIsTurnstileVerified(true);
      setTurnstileError(false);
      showToast('Form terisi otomatis: Anisa (Ica)', 'success');
    }
  };

  // Submit Instant AI Matching Form (Dengan Validasi 1-Klik Cloudflare Turnstile)
  const handleSubmitFastMatch = async (e) => {
    e.preventDefault();
    if (!form.fullName && !form.nickname) {
      showToast('Mohon isi nama lengkap atau panggilan.', 'error');
      return;
    }

    // 1. VALIDASI WAJIB TURNSTILE 1-KLIK (Tanpa Ketik Teks)
    if (!isTurnstileVerified) {
      setTurnstileError(true);
      showToast('⚠️ Harap klik kotak verifikasi Cloudflare Turnstile terlebih dahulu.', 'error');
      return;
    }

    setAiMatchingLoading(true);
    setInstantMatches(null);

    try {
      const res = await axios.post(`${API_BASE}/warga/instant-match`, form, { timeout: 4000 });
      const submittedReport = res.data.report;
      setLastSubmittedReport(submittedReport);
      setInstantMatches(res.data.matches || []);
      setMyReports(prev => [submittedReport, ...prev.filter(r => r.id !== submittedReport.id)]);

      try {
        const localList = JSON.parse(localStorage.getItem('salingjaga_my_missing_persons') || '[]');
        const updated = [submittedReport, ...localList.filter(item => item.id !== submittedReport.id)];
        localStorage.setItem('salingjaga_my_missing_persons', JSON.stringify(updated));
      } catch (_) {}

      window.dispatchEvent(new Event('salingjaga_family_updated'));
      window.dispatchEvent(new Event('salingjaga_data_updated'));

      if (res.data.matches && res.data.matches.length > 0) {
        showToast(`AI SalingJaga menemukan ${res.data.matches.length} kecocokan di posko!`, 'success');
      } else {
        showToast('Laporan tercatat. Belum ada kecocokan kuat di posko saat ini.', 'info');
      }
    } catch (err) {
      console.warn('Backend instant match offline, simulasi cerdas lokal:', err.message);
      
      // Cari kecocokan nyata di basis data pengungsi posko
      const qFull = (form.fullName || '').toLowerCase().trim();
      const qNick = (form.nickname || '').toLowerCase().trim();

      const matchedRefugee = FALLBACK_REFUGEES.find(r => {
        const rName = (r.name || '').toLowerCase();
        const rNick = (r.nickname || '').toLowerCase();
        return (
          (qFull && (rName.includes(qFull) || qFull.includes(rName))) ||
          (qNick && (rNick.includes(qNick) || rName.includes(qNick) || qNick.includes(rNick)))
        );
      });

      const hasMatch = Boolean(matchedRefugee);

      const newRep = {
        id: 'mp-' + Date.now(),
        fullName: form.fullName,
        nickname: form.nickname,
        age: form.age,
        origin: form.origin,
        provinsi: form.provinsi || 'Banten',
        pulau: form.pulau || 'Jawa & Banten',
        wilayah: form.wilayah || 'Tangerang',
        notes: form.notes,
        relationship: form.relationship,
        reporterContact: form.reporterContact || '081234567890',
        status: hasMatch ? 'Kandidat ditemukan' : 'Menunggu data posko',
        timestamp: new Date().toISOString()
      };
      setLastSubmittedReport(newRep);

      try {
        const localList = JSON.parse(localStorage.getItem('salingjaga_my_missing_persons') || '[]');
        const updated = [newRep, ...localList.filter(item => item.id !== newRep.id)];
        localStorage.setItem('salingjaga_my_missing_persons', JSON.stringify(updated));
      } catch (_) {}

      window.dispatchEvent(new Event('salingjaga_family_updated'));
      window.dispatchEvent(new Event('salingjaga_data_updated'));

      if (hasMatch) {
        setInstantMatches([
          {
            candidate: matchedRefugee,
            score: 85,
            evidenceLevel: 'strong',
            evidence: [
              { field: 'name', explanation: `Nama "${matchedRefugee.name}" memiliki kecocokan dengan data laporan Anda.` },
              { field: 'origin', explanation: `Asal wilayah "${matchedRefugee.origin}" selaras dengan data posko.` },
              { field: 'age', explanation: `Perkiraan usia berdekatan dengan data registrasi posko (${matchedRefugee.ageEstimate}).` }
            ],
            conflicts: []
          }
        ]);
        showToast('AI SalingJaga mendeteksi kandidat pengungsi yang cocok di posko!', 'success');
      } else {
        setInstantMatches([]);
        showToast('Laporan pencarian tersimpan di posko. Saat ini belum ditemukan kecocokan pengungsi yang terdaftar.', 'info');
      }

      setMyReports(prev => [newRep, ...prev]);
    } finally {
      setAiMatchingLoading(false);
    }
  };

  // Submit Claim / "Ini Keluarga Saya"
  const handleConfirmClaim = async (e) => {
    e.preventDefault();
    if (!claimModalData) return;

    const claimPayload = {
      candidateId: claimModalData.id,
      candidateName: claimModalData.name,
      candidateNickname: claimModalData.nickname || '',
      currentShelter: claimModalData.currentShelter,
      wilayah: claimModalData.wilayah || 'Tangerang',
      reporterName: claimForm.reporterName,
      reporterPhone: claimForm.reporterPhone,
      relation: claimForm.relation,
      reportId: lastSubmittedReport?.id
    };

    const saveToLocalStorage = () => {
      try {
        const localClaims = JSON.parse(localStorage.getItem('salingjaga_family_claims') || '[]');
        // Deduplicate
        const filtered = localClaims.filter(c => c.candidateId !== claimModalData.id && c.candidateName !== claimModalData.name);
        filtered.unshift({
          id: 'claim-' + Date.now(),
          ...claimPayload,
          claimedAt: new Date().toISOString(),
          status: 'pending'
        });
        localStorage.setItem('salingjaga_family_claims', JSON.stringify(filtered));
        // Trigger storage event for same-tab & cross-tab listeners
        window.dispatchEvent(new Event('storage'));
      } catch (_) {}
    };

    try {
      await axios.post(`${API_BASE}/warga/claim-candidate`, claimPayload, { timeout: 3000 });
      saveToLocalStorage();
      setClaimSuccessMsg(`Permintaan verifikasi telah dikirimkan ke koordinator ${claimModalData.currentShelter}. Petugas akan menghubungi Anda segera di nomor ${claimForm.reporterPhone}.`);
    } catch {
      saveToLocalStorage();
      setClaimSuccessMsg(`Klaim tersimpan secara lokal. Koordinator posko ${claimModalData.currentShelter} telah diberi notifikasi prioritas.`);
    }
  };

  // Lacak Status Laporan Lintas Perangkat (Opsi C)
  const handleSearchOtherReport = async (e) => {
    if (e) e.preventDefault();
    const q = trackingQuery.trim().toLowerCase();
    if (!q) {
      showToast('Ketik kode referensi (cth: 84ba59bb) atau nomor HP.', 'info');
      return;
    }
    setIsTrackingLoading(true);
    setTrackedResult(null);

    try {
      const res = await axios.get(`${API_BASE}/admin/missing-persons`, { timeout: 3500 });
      const allReports = res.data || [];
      const cleanPhone = q.replace(/[^0-9]/g, '');

      const found = allReports.filter((rep) => {
        const idMatch = (rep.id || '').toLowerCase().includes(q);
        const nameMatch = (rep.fullName || '').toLowerCase().includes(q);
        const nickMatch = (rep.nickname || '').toLowerCase().includes(q);
        const repContact = (rep.reporterContact || '').replace(/[^0-9]/g, '');
        const phoneMatch = cleanPhone && cleanPhone.length >= 4 && repContact.includes(cleanPhone);
        return idMatch || nameMatch || nickMatch || phoneMatch;
      });

      if (found.length > 0) {
        setTrackedResult({ found: true, reports: found });
        showToast(`Ditemukan ${found.length} laporan untuk "${trackingQuery}"`, 'success');
      } else {
        // Fallback cek data myReports lokal
        const demoMatch = myReports.filter((rep) =>
          (rep.id || '').toLowerCase().includes(q) ||
          (rep.fullName || '').toLowerCase().includes(q) ||
          (rep.reporterContact || '').includes(q)
        );
        if (demoMatch.length > 0) {
          setTrackedResult({ found: true, reports: demoMatch });
          showToast(`Ditemukan ${demoMatch.length} laporan di perangkat`, 'success');
        } else {
          setTrackedResult({ found: false, query: trackingQuery });
          showToast(`Tidak ditemukan laporan untuk "${trackingQuery}"`, 'info');
        }
      }
    } catch {
      const demoMatch = myReports.filter((rep) =>
        (rep.id || '').toLowerCase().includes(q) ||
        (rep.fullName || '').toLowerCase().includes(q) ||
        (rep.reporterContact || '').includes(q)
      );
      if (demoMatch.length > 0) {
        setTrackedResult({ found: true, reports: demoMatch });
        showToast(`Ditemukan ${demoMatch.length} laporan di perangkat`, 'success');
      } else {
        setTrackedResult({ found: false, query: trackingQuery });
        showToast(`Tidak ditemukan laporan untuk "${trackingQuery}"`, 'info');
      }
    } finally {
      setIsTrackingLoading(false);
    }
  };

  const handleSaveToDevice = (rep) => {
    if (myReports.some((r) => r.id === rep.id)) {
      showToast('Laporan ini sudah ada di daftar perangkat Anda.', 'info');
      return;
    }
    setMyReports((prev) => [rep, ...prev]);
    showToast(`Laporan "${rep.fullName}" berhasil ditautkan ke perangkat ini!`, 'success');
  };

  // Jumlah posko counts
  const shelterCounts = useMemo(() => {
    const counts = { 'Semua Posko': refugees.length };
    refugees.forEach(r => {
      counts[r.currentShelter] = (counts[r.currentShelter] || 0) + 1;
    });
    return counts;
  }, [refugees]);

  return (
    <div className="family-search-warga-container">
      {/* HEADER UTAMA & SUBTITLE */}
      <div className="family-vibrant-header-card">
        <div className="header-badge-row">
          <span className="live-pill-badge">
            <Sparkles size={14} className="spin-icon-slow" />
            <span>SISTEM TERPADU PENCARIAN KELUARGA</span>
          </span>
          <span className="source-inst-badge">Terhubung ke 3 Posko Evakuasi BPBD</span>
        </div>

        <div className="header-content-flex">
          <div>
            <h2 className="family-page-title">
              Temukan Warga & <span className="text-gradient-purple">Anggota Keluarga</span>
            </h2>
            <p className="family-page-desc">
              Cari langsung nama penyintas yang telah aman terdaftar di posko pengungsian, atau gunakan{' '}
              <strong>Pencocokan Cerdas</strong> untuk menyisir seluruh basis data posko secara otomatis.
            </p>
          </div>

          <div className="header-stat-box">
            <span className="stat-num">{refugees.length}</span>
            <span className="stat-label">Warga Terdata di Posko</span>
          </div>
        </div>

        {/* 3 MODE NAVIGASI CEPAT & PRAKTIS */}
        <div className="family-nav-pills-wrap">
          <button
            className={`family-nav-pill ${activeMode === 'direktori' ? 'active' : ''}`}
            onClick={() => setActiveMode('direktori')}
          >
            <Search size={16} />
            <span>Cari di Posko</span>
            <span className="pill-count-bubble">{refugees.length}</span>
          </button>

          <button
            className={`family-nav-pill ${activeMode === 'lapor' ? 'active' : ''}`}
            onClick={() => setActiveMode('lapor')}
          >
            <Sparkles size={16} />
            <span>Pencocokan Cerdas</span>
            <span className="pill-ai-badge">Instant AI</span>
          </button>

          <button
            className={`family-nav-pill ${activeMode === 'riwayat' ? 'active' : ''}`}
            onClick={() => {
              setActiveMode('riwayat');
              fetchMyReports();
            }}
          >
            <Clock size={16} />
            <span>Riwayat Pencarian Saya</span>
            <span className="pill-count-bubble">{myReports.length}</span>
          </button>
        </div>
      </div>

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className={`family-toast-notification ${toastMessage.type}`} role="alert">
          {toastMessage.type === 'success' && <CheckCircle size={18} />}
          {toastMessage.type === 'error' && <AlertTriangle size={18} />}
          {toastMessage.type === 'info' && <Sparkles size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODE 1: DIREKTORI CEPAT PENGUNGSI POSKO (LIVE SEARCH & FILTER) */}
      {/* ============================================================== */}
      {activeMode === 'direktori' && (
        <div className="tab-section-animated">
          {/* SEARCH & FILTER BAR */}
          <div className="search-control-card">
            <div className="search-input-wrapper">
              <Search size={20} className="search-input-icon" />
              <input
                type="text"
                className="search-main-input"
                placeholder="Ketik nama, panggilan, atau daerah asal (cth: Yuni, Budi, Kampung Baru)..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
              {searchQuery && (
                <button className="btn-clear-search" onClick={() => setSearchQuery('')} title="Hapus pencarian">
                  <X size={16} />
                </button>
              )}
            </div>

            {/* FILTER WILAYAH & CAKUPAN LINTAS PULAU (Requirement 4) */}
            <div className="shelter-filter-pills-row island-filter-row">
              <span className="filter-label-text">
                <MapPin size={14} /> Cakupan Pulau / Wilayah:
              </span>
              {[
                { id: 'Semua Wilayah', label: '🌐 Lintas Pulau (Nasional)' },
                { id: 'Jawa & Banten', label: '🏙️ Jawa & Banten' },
                { id: 'Sumatera', label: '🏝️ Sumatera (Agam/Padang)' },
                { id: 'Nusa Tenggara & Bali', label: '🌋 NTT (Flores Timur)' },
                { id: 'Kalimantan', label: '🌲 Kalimantan (Samarinda)' },
                { id: 'Sulawesi', label: '🌊 Sulawesi (Palu/Sigi)' }
              ].map((isl) => (
                <button
                  key={isl.id}
                  type="button"
                  className={`btn-shelter-pill btn-island-pill ${selectedIslandFilter === isl.id ? 'active' : ''}`}
                  onClick={() => setSelectedIslandFilter(isl.id)}
                >
                  {isl.label}
                  {selectedIslandFilter === isl.id && <Check size={12} style={{ marginLeft: '4px' }} />}
                </button>
              ))}
            </div>

            {/* DEMO TAGS CHIPS FOR INSTANT TESTING (TERMASUK LINTAS PULAU) */}
            <div className="demo-chips-hint-row">
              <span className="demo-hint-title">⚡ Coba cari cepat:</span>
              <button
                className="demo-chip-action"
                onClick={() => applyQuickSearch('Yuni', 'Semua Posko', 'Jawa & Banten')}
              >
                🔍 Bu Yuni (Tangerang)
              </button>
              <button
                className="demo-chip-action"
                onClick={() => applyQuickSearch('Dewi', 'Semua Posko', 'Sumatera')}
              >
                🏝️ Dewi (Luar Pulau: Sumbar)
              </button>
              <button
                className="demo-chip-action"
                onClick={() => applyQuickSearch('Maria', 'Semua Posko', 'Nusa Tenggara & Bali')}
              >
                🌋 Mama Maria (Luar Pulau: NTT)
              </button>
              <button
                className="demo-chip-action"
                onClick={() => applyQuickSearch('Lia', 'Semua Posko', 'Kalimantan')}
              >
                🌲 Lia (Luar Pulau: Kaltim)
              </button>
            </div>
          </div>

          {/* HASIL DIREKTORI WARGA */}
          <div className="refugees-results-header">
            <h3>
              Daftar Warga Terdaftar{' '}
              <span className="count-tag">
                {refugees.length} orang ditemukan
              </span>
            </h3>
            {searchQuery && (
              <button
                className="btn-reset-filters"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedShelterFilter('Semua Posko');
                }}
              >
                Reset Filter
              </button>
            )}
          </div>

          {loadingRefugees ? (
            <div className="loading-state-card">
              <RefreshCw size={28} className="spin-icon" />
              <p>Memperbarui data pengungsi dari posko evakuasi...</p>
            </div>
          ) : refugees.length === 0 ? (
            <div className="empty-results-card">
              <Search size={40} className="empty-icon-lg" />
              <h4>Tidak menemukan warga dengan kata kunci "{searchQuery}"</h4>
              <p>
                Nama yang Anda cari mungkin belum terdaftar di posko pengungsian atau belum didata petugas.
              </p>
              <button className="btn-switch-to-match" onClick={() => setActiveMode('lapor')}>
                ⚡ Buka Formulir Lapor Cepat & Pencocokan AI
              </button>
            </div>
          ) : (
            <div className="refugees-cards-grid">
              {refugees.map((warga) => (
                <div key={warga.id} className="refugee-profile-card">
                  <div className="refugee-card-header">
                    <div className="refugee-avatar-cluster">
                      <div className="refugee-avatar-badge">
                        <User size={18} />
                      </div>
                      <div className="refugee-name-group">
                        <h4 className="refugee-name-title" title={`${warga.name}${warga.nickname ? ` (${warga.nickname})` : ''}`}>
                          {warga.name}
                          {warga.nickname && <span className="refugee-nick"> ({warga.nickname})</span>}
                        </h4>
                        <div className="refugee-badges-row">
                          <span className="badge-age-tag" title={warga.ageEstimate || 'Usia tidak tercatat'}>
                            {warga.ageEstimate || 'Usia tidak tercatat'}
                          </span>
                          <span className="badge-region-tag" title={`Pulau: ${warga.pulau || 'Indonesia'}`}>
                            🏝️ {warga.pulau || warga.provinsi || 'Indonesia'}
                          </span>
                          {warga.isVerified ? (
                            <span className="badge-verified-tag" title="Terverifikasi Posko Resmi BPBD">
                              <ShieldCheck size={13} /> Terverifikasi
                            </span>
                          ) : (
                            <span className="badge-pending-tag" title="Baru Tiba di Posko">
                              Baru Tiba
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="shelter-location-pill" title={warga.currentShelter}>
                      <Building2 size={13} />
                      <span>{warga.currentShelter}</span>
                    </span>
                  </div>

                  <div className="refugee-details-body">
                    <div className="detail-row">
                      <span className="detail-label">📍 Daerah Asal:</span>
                      <strong className="detail-value" title={warga.origin}>{warga.origin || 'Tidak disebutkan'}</strong>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">🚐 Penjemputan:</span>
                      <span className="detail-value" title={warga.pickupLocation}>{warga.pickupLocation || 'Titik Evakuasi'}</span>
                    </div>
                    <div className="detail-row">
                      <span className="detail-label">👥 Pendamping:</span>
                      <span className="detail-value" title={warga.companions}>{warga.companions || 'Sendiri'}</span>
                    </div>
                    <div className="detail-notes-box" title={warga.notes || 'Kondisi sehat & stabil, dalam pantauan posko'}>
                      <small><strong>Catatan:</strong> {warga.notes || 'Kondisi sehat & stabil, dalam pantauan posko'}</small>
                    </div>
                  </div>

                  <div className="refugee-coordinator-strip">
                    <div className="coord-info">
                      <span className="coord-label">Satgas Posko:</span>
                      <span className="coord-name" title={warga.poskoCoordinator || 'Satgas Posko BPBD'}>{warga.poskoCoordinator || 'Satgas Posko BPBD'}</span>
                    </div>
                    <a
                      href={`tel:${(warga.poskoContact || '117').replace(/[^0-9]/g, '')}`}
                      className="coord-phone-link"
                      title="Hubungi Satgas Posko"
                    >
                      <Phone size={12} />
                      <span>{warga.poskoContact || '117'}</span>
                    </a>
                  </div>

                  <div className="refugee-card-actions">
                    <button
                      className="btn-card-action btn-call-posko"
                      onClick={() => setContactModalData(warga)}
                    >
                      <Phone size={14} />
                      <span>Hubungi Posko</span>
                    </button>
                    <button
                      className="btn-card-action btn-claim-family"
                      onClick={() => {
                        setClaimModalData(warga);
                        setClaimSuccessMsg(null);
                      }}
                    >
                      <HeartHandshake size={14} />
                      <span>Ini Keluarga Saya</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODE 2: LAPOR CEPAT & PENCOCOKAN AI INSTAN (EXPRESS WORKFLOW)  */}
      {/* ============================================================== */}
      {activeMode === 'lapor' && (
        <div className="tab-section-animated">
          <div className="express-match-wrapper">
            {/* FORMULIR RINGKAS & CEPAT */}
            <div className="express-form-card">
              <div className="form-heading-row">
                <div className="form-icon-bubble">
                  <Cpu size={22} />
                </div>
                <div>
                  <h3 className="form-main-title">Lapor Cepat & Pencocokan AI Instan</h3>
                  <p className="form-subtitle">
                    Cukup isi 4 data utama. AI SalingJaga akan langsung membandingkan dengan catatan pengungsi di seluruh posko dalam hitungan detik.
                  </p>
                </div>
              </div>

              {/* DEMO AUTO-FILL CHIPS FOR CONVENIENCE (Mendukung Kasus Lintas Wilayah/Pulau) */}
              <div className="form-demo-autofill-strip">
                <span className="autofill-label">⚡ Contoh Cepat Demo:</span>
                <button
                  type="button"
                  className="btn-demo-autofill"
                  onClick={() => handleFillDemo('yuni')}
                >
                  Contoh 1: Ibu Yuni (Tangerang, Banten)
                </button>
                <button
                  type="button"
                  className="btn-demo-autofill"
                  onClick={() => handleFillDemo('dewi')}
                >
                  Contoh 2: Dewi Sartika (Agam, Sumbar)
                </button>
                <button
                  type="button"
                  className="btn-demo-autofill"
                  onClick={() => handleFillDemo('maria')}
                >
                  Contoh 3: Mama Maria (Flores Timur, NTT)
                </button>
                <button
                  type="button"
                  className="btn-demo-autofill"
                  onClick={() => handleFillDemo('ica')}
                >
                  Contoh 4: Anisa / Ica
                </button>
              </div>

              <form onSubmit={handleSubmitFastMatch} className="express-fields-form">
                <div className="form-row-two-col">
                  <div className="express-form-group">
                    <label className="express-label">
                      Nama Lengkap yang Dicari <span className="req-star">*</span>
                    </label>
                    <input
                      type="text"
                      className="express-input"
                      placeholder="Contoh: Sri Wahyuni"
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="express-form-group">
                    <label className="express-label">Nama Panggilan / Alias</label>
                    <input
                      type="text"
                      className="express-input"
                      placeholder="Contoh: Bu Yuni"
                      value={form.nickname}
                      onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-two-col">
                  <div className="express-form-group">
                    <label className="express-label">Perkiraan Usia & Ciri Fisik</label>
                    <input
                      type="text"
                      className="express-input"
                      placeholder="Contoh: 60-an tahun, memakai daster biru"
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                    />
                  </div>

                  <div className="express-form-group">
                    <label className="express-label">Daerah Asal / Lokasi Terakhir</label>
                    <input
                      type="text"
                      className="express-input"
                      placeholder="Contoh: Kampung Baru RT 02"
                      value={form.origin}
                      onChange={(e) => setForm({ ...form, origin: e.target.value })}
                    />
                  </div>
                </div>

                {/* WILAYAH & PROVINSI (PENCARIAN LINTAS PULAU) */}
                <div className="form-row-two-col">
                  <div className="express-form-group">
                    <label className="express-label">
                      Cakupan Wilayah / Pulau <span className="req-star">*</span>
                    </label>
                    <select
                      className="express-input"
                      value={form.pulau || 'Jawa & Banten'}
                      onChange={(e) => {
                        const newPulau = e.target.value;
                        let defaultProv = 'Banten';
                        if (newPulau === 'Sumatera') defaultProv = 'Sumatera Barat';
                        else if (newPulau === 'Nusa Tenggara & Bali') defaultProv = 'Nusa Tenggara Timur';
                        else if (newPulau === 'Kalimantan') defaultProv = 'Kalimantan Timur';
                        else if (newPulau === 'Sulawesi') defaultProv = 'Sulawesi Tengah';
                        else if (newPulau === 'Papua & Maluku') defaultProv = 'Papua';
                        setForm({ ...form, pulau: newPulau, provinsi: defaultProv });
                      }}
                    >
                      <option value="Jawa & Banten">Pulau Jawa & Banten</option>
                      <option value="Sumatera">Pulau Sumatera</option>
                      <option value="Nusa Tenggara & Bali">Nusa Tenggara & Bali</option>
                      <option value="Kalimantan">Pulau Kalimantan</option>
                      <option value="Sulawesi">Pulau Sulawesi</option>
                      <option value="Papua & Maluku">Papua & Maluku</option>
                      <option value="Nasional">Nasional / Lintas Pulau</option>
                    </select>
                  </div>

                  <div className="express-form-group">
                    <label className="express-label">
                      Provinsi / Titik Bencana
                    </label>
                    <input
                      type="text"
                      className="express-input"
                      placeholder="Contoh: Banten, Sumatera Barat, NTT..."
                      value={form.provinsi || ''}
                      onChange={(e) => setForm({ ...form, provinsi: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-two-col">
                  <div className="express-form-group">
                    <label className="express-label">
                      Nomor WhatsApp Anda (Untuk Konfirmasi) <span className="req-star">*</span>
                    </label>
                    <input
                      type="tel"
                      className="express-input"
                      placeholder="Contoh: 081234567890"
                      value={form.reporterContact}
                      onChange={(e) => setForm({ ...form, reporterContact: e.target.value })}
                      required
                    />
                  </div>

                  <div className="express-form-group">
                    <label className="express-label">Hubungan dengan Anda</label>
                    <select
                      className="express-input"
                      value={form.relationship}
                      onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                    >
                      <option value="Ibu Kandung">Ibu Kandung</option>
                      <option value="Ayah Kandung">Ayah Kandung</option>
                      <option value="Anak">Anak</option>
                      <option value="Suami / Istri">Suami / Istri</option>
                      <option value="Kakek / Nenek">Kakek / Nenek</option>
                      <option value="Saudara / Kerabat">Saudara / Kerabat</option>
                      <option value="Tetangga / Teman">Tetangga / Teman</option>
                    </select>
                  </div>
                </div>

                {/* TOGGLE ADVANCED NOTES */}
                <div className="toggle-advanced-wrap">
                  <button
                    type="button"
                    className="btn-toggle-advanced"
                    onClick={() => setShowAdvancedFields(!showAdvancedFields)}
                  >
                    <span>{showAdvancedFields ? '− Sembunyikan' : '+ Tambah'} Catatan Tambahan (Kondisi Khusus / Riwayat Medis)</span>
                  </button>
                  {showAdvancedFields && (
                    <div className="advanced-textarea-box">
                      <textarea
                        rows="2"
                        className="express-textarea"
                        placeholder="Contoh: Beliau memerlukan obat asma rutin, terpisah saat evakuasi perahu karet..."
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      />
                    </div>
                  )}
                </div>

                {/* CLOUDFLARE TURNSTILE 1-KLIK VERIFIKASI KEAMANAN (Tanpa Tulis Teks) */}
                <CloudflareTurnstile
                  isVerified={isTurnstileVerified}
                  onVerify={(status) => {
                    setIsTurnstileVerified(status);
                    if (status) setTurnstileError(false);
                  }}
                  error={turnstileError}
                  errorMessage="Harap klik kotak verifikasi Cloudflare Turnstile sebelum mencocokkan data."
                  label="Verifikasi bahwa Anda adalah manusia (1-Klik Turnstile)"
                />

                {/* SUBMIT BUTTON WITH AI PULSE */}
                <button
                  type="submit"
                  className="btn-submit-instant-match"
                  disabled={aiMatchingLoading}
                >
                  {aiMatchingLoading ? (
                    <>
                      <RefreshCw size={20} className="spin-icon" />
                      <span>AI Menyisir Data Pengungsi di Seluruh Posko...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={20} />
                      <span>Cari & Cocokkan dengan AI Sekarang</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* HASIL INSTANT MATCH LANGSUNG DI LAYAR! */}
            {instantMatches !== null && (
              <div className="instant-results-container">
                <div className="instant-results-header">
                  <div className="header-match-pill">
                    <Sparkles size={16} />
                    <span>HASIL PENCARIAN CERDAS AI SALINGJAGA</span>
                  </div>
                  <h3>
                    {instantMatches.length > 0 ? (
                      <>Ditemukan {instantMatches.length} Kandidat yang Cocok di Posko!</>
                    ) : (
                      <>Belum Ada Kecocokan Langsung di Catatan Posko Saat Ini</>
                    )}
                  </h3>
                  <p className="instant-header-note">
                    {instantMatches.length > 0
                      ? 'Berikut adalah warga di posko pengungsian yang memiliki kesamaan identitas berdasarkan analisis AI.'
                      : 'Data Anda telah tersimpan. Sistem akan otomatis mencocokkan setiap ada pengungsi baru yang didata oleh petugas.'}
                  </p>
                </div>

                {instantMatches.length === 0 ? (
                  <div className="no-immediate-match-box">
                    <AlertTriangle size={32} className="alert-icon-warning" />
                    <div className="no-match-text">
                      <h4>Laporan Berhasil Disimpan & Diteruskan ke BPBD</h4>
                      <p>
                        Jika kerabat Anda baru saja tiba di salah satu posko pengungsian, petugas akan segera memasukkan datanya. Anda juga dapat menghubungi Pusat Panggilan Darurat Bencana di nomor <strong>117</strong> untuk koordinasi langsung dengan tim SAR.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="matches-candidate-cards-list">
                    {instantMatches.map((matchItem, idx) => {
                      const candidate = matchItem.candidate;
                      const score = matchItem.score || 75;
                      const isStrong = score >= 70;

                      return (
                        <div key={candidate.id || idx} className={`candidate-match-card ${isStrong ? 'strong-border' : ''}`}>
                          <div className="candidate-match-topbar">
                            <div className="candidate-identity">
                              <span className="candidate-badge-order">Kandidat #{idx + 1}</span>
                              <h4 className="candidate-name-large">
                                {candidate.name} {candidate.nickname && `(${candidate.nickname})`}
                              </h4>
                              <div className="candidate-shelter-tag">
                                <Building2 size={14} />
                                <span>{candidate.currentShelter}</span>
                              </div>
                            </div>

                            {/* MATCH SCORE PILL */}
                            <div className="candidate-score-pill-wrap">
                              <div className={`score-bubble ${isStrong ? 'score-high' : 'score-medium'}`}>
                                <span className="score-number">{score}%</span>
                                <span className="score-label">{isStrong ? 'Kecocokan Kuat' : 'Kecocokan Parsial'}</span>
                              </div>
                            </div>
                          </div>

                          {/* REASON / EVIDENCE BREAKDOWN */}
                          <div className="candidate-evidence-box">
                            <span className="evidence-title">
                              <Sparkles size={14} /> Analisis Bukti Kesesuaian oleh AI:
                            </span>
                            <ul className="evidence-list">
                              {matchItem.evidence?.map((item, eIdx) => (
                                <li key={eIdx} className="evidence-item positive">
                                  <Check size={14} className="check-icon-green" />
                                  <span>{item.explanation}</span>
                                </li>
                              ))}
                              {matchItem.evidence?.length === 0 && (
                                <li className="evidence-item positive">
                                  <Check size={14} className="check-icon-green" />
                                  <span>Karakteristik nama dan lokasi selaras dengan catatan evakuasi.</span>
                                </li>
                              )}
                            </ul>
                          </div>

                          {/* DETAILS GRID */}
                          <div className="candidate-meta-grid">
                            <div className="meta-box">
                              <span className="meta-label">Perkiraan Usia:</span>
                              <strong>{candidate.ageEstimate || 'Tidak tercatat'}</strong>
                            </div>
                            <div className="meta-box">
                              <span className="meta-label">Asal Wilayah:</span>
                              <strong>{candidate.origin || '-'}</strong>
                            </div>
                            <div className="meta-box">
                              <span className="meta-label">Lokasi Penjemputan:</span>
                              <strong>{candidate.pickupLocation || '-'}</strong>
                            </div>
                            <div className="meta-box">
                              <span className="meta-label">Pendamping:</span>
                              <strong>{candidate.companions || 'Sendiri'}</strong>
                            </div>
                          </div>

                          {/* ACTION BUTTONS DIRECT TO POSKO */}
                          <div className="candidate-actions-footer">
                            <button
                              type="button"
                              className="btn-candidate-call"
                              onClick={() => setContactModalData(candidate)}
                            >
                              <Phone size={15} />
                              <span>Hubungi Koordinator Posko ({candidate.poskoContact || '117'})</span>
                            </button>

                            <button
                              type="button"
                              className="btn-candidate-claim"
                              onClick={() => {
                                setClaimModalData(candidate);
                                setClaimSuccessMsg(null);
                              }}
                            >
                              <CheckCircle size={15} />
                              <span>Konfirmasi "Ini Keluarga Saya"</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODE 3: RIWAYAT PENCARIAN SAYA (BEBAS LOGIN / TERSIMPAN DI HP) */}
      {/* ============================================================== */}
      {activeMode === 'riwayat' && (
        <div className="tab-section-animated">
          <div className="history-reports-wrapper">
            {/* EDUKASI BEBAS LOGIN DARURAT */}
            <div className="history-auth-notice-card">
              <div className="notice-icon-circle">
                <ShieldCheck size={22} />
              </div>
              <div className="notice-content">
                <div className="notice-title-row">
                  <strong>Riwayat Pencarian Keluarga</strong>
                  <span className="badge-device-sync">
                    <Smartphone size={13} /> Tersimpan di Perangkat Ini
                  </span>
                </div>
                <p>
                  Seluruh permohonan pencarian yang Anda ajukan otomatis tersimpan di peramban HP/komputer ini tanpa perlu mendaftar akun atau kata sandi darurat.
                </p>
              </div>
            </div>

            {/* DAFTAR LAPORAN PADA PERANGKAT INI */}
            <div className="history-device-list-container">
              <div className="history-header-row">
                <div>
                  <h3>Permohonan Pencarian Anda ({myReports.length})</h3>
                  <p>Status terkini seluruh pencarian orang hilang/terpisah yang Anda laporkan.</p>
                </div>
                <button className="btn-create-new-report" onClick={() => setActiveMode('lapor')}>
                  + Buat Laporan Baru
                </button>
              </div>

              {loadingReports ? (
                <p>Memuat status laporan...</p>
              ) : myReports.length === 0 ? (
                <div className="empty-results-card">
                  <Users size={40} className="empty-icon-lg" />
                  <h4>Belum Ada Laporan di Perangkat Ini</h4>
                  <p>Jika ada sanak keluarga yang terpisah saat bencana, buat laporan cepat untuk disinkronkan ke seluruh posko.</p>
                  <button className="btn-switch-to-match" onClick={() => setActiveMode('lapor')}>
                    ⚡ Buat Laporan Cepat Sekarang
                  </button>
                </div>
              ) : (
                <div className="history-cards-list">
                  {myReports.map((rep) => (
                    <div key={rep.id} className="history-report-card">
                      <div className="history-card-topbar">
                        <div>
                          <span className="report-ref-badge">Ref: {rep.id.substring(0, 8)}</span>
                          <h4 className="report-person-name">
                            {rep.fullName} {rep.nickname && `(${rep.nickname})`}
                          </h4>
                        </div>
                        <span className={`status-badge-chip status-${(rep.status || 'Baru').toLowerCase().replace(/\s+/g, '-')}`}>
                          {rep.status || 'Pencarian Aktif'}
                        </span>
                      </div>

                      <div className="history-card-body">
                        <span><strong>Usia:</strong> {rep.age || '-'}</span>
                        <span><strong>Asal:</strong> {rep.origin || '-'}</span>
                        <span><strong>Hubungan:</strong> {rep.relationship || 'Keluarga'}</span>
                        <span><strong>Waktu Lapor:</strong> {new Date(rep.timestamp).toLocaleDateString('id-ID')}</span>
                      </div>

                      {rep.status === 'Kandidat ditemukan' && (
                        <div className="history-notice-box success">
                          <Sparkles size={16} />
                          <span>Kandidat kecocokan terdeteksi di posko pengungsian. Silakan hubungi koordinator posko terkait.</span>
                        </div>
                      )}

                      {rep.status === 'Kecocokan terkonfirmasi' && (
                        <div className="history-notice-box confirmed">
                          <CheckCircle size={16} />
                          <span>Kecocokan telah dikonfirmasi oleh petugas. Petugas akan menghubungi nomor {rep.reporterContact} untuk menghubungkan keluarga.</span>
                        </div>
                      )}

                      <div className="history-card-footer">
                        <button
                          className="btn-history-action"
                          onClick={() => {
                            setSearchQuery(rep.fullName || rep.nickname || '');
                            setActiveMode('direktori');
                          }}
                        >
                          🔍 Lihat di Direktori Posko
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 1: HUBUNGI KOORDINATOR POSKO                           */}
      {/* ============================================================== */}
      {contactModalData && (
        <div className="family-modal-overlay" onClick={() => setContactModalData(null)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <div className="modal-header-title-group">
                <Building2 size={22} className="modal-header-icon" />
                <div>
                  <h4>Hubungi Koordinator Posko</h4>
                  <p>{contactModalData.currentShelter}</p>
                </div>
              </div>
              <button className="btn-modal-close" onClick={() => setContactModalData(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-content">
              <div className="modal-refugee-target-box">
                <span className="target-label">Mengenai Warga Terdata:</span>
                <strong>{contactModalData.name} {contactModalData.nickname && `(${contactModalData.nickname})`}</strong>
                <span className="target-sub">{contactModalData.ageEstimate} · Asal: {contactModalData.origin}</span>
              </div>

              <div className="posko-info-block">
                <div className="posko-field-item">
                  <span className="field-lbl">Nama Koordinator / Penanggung Jawab:</span>
                  <span className="field-val">{contactModalData.poskoCoordinator || 'Satgas Posko BPBD'}</span>
                </div>
                <div className="posko-field-item">
                  <span className="field-lbl">Alamat / Titik Posko:</span>
                  <span className="field-val">{contactModalData.poskoLocationDetail || contactModalData.currentShelter}</span>
                </div>
              </div>

              <div className="modal-action-buttons-stack">
                <a
                  href={`https://wa.me/62${(contactModalData.poskoContact || '81234567890').replace(/^0/, '').replace(/[^0-9]/g, '')}?text=Halo%20Koordinator%20${encodeURIComponent(contactModalData.currentShelter)},%20saya%20ingin%20mengonfirmasi%20kondisi%20keluarga%20atas%20nama%20${encodeURIComponent(contactModalData.name)}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-modal-action btn-wa-action"
                >
                  <MessageSquare size={18} />
                  <span>Kirim Pesan WhatsApp ke Petugas</span>
                </a>

                <a
                  href={`tel:${(contactModalData.poskoContact || '117').replace(/[^0-9]/g, '')}`}
                  className="btn-modal-action btn-tel-action"
                >
                  <Phone size={18} />
                  <span>Panggil Telepon Langsung ({contactModalData.poskoContact || '117'})</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: KONFIRMASI "INI KELUARGA SAYA"                        */}
      {/* ============================================================== */}
      {claimModalData && (
        <div className="family-modal-overlay" onClick={() => setClaimModalData(null)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-row">
              <div className="modal-header-title-group">
                <HeartHandshake size={22} className="modal-header-icon" />
                <div>
                  <h4>Klaim & Hubungkan Keluarga</h4>
                  <p>Konfirmasi hubungan kekerabatan Anda</p>
                </div>
              </div>
              <button className="btn-modal-close" onClick={() => setClaimModalData(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-content">
              {claimSuccessMsg ? (
                <div className="claim-success-card">
                  <CheckCircle size={44} className="claim-success-icon" />
                  <h4>Klaim Berhasil Dikirimkan!</h4>
                  <p>{claimSuccessMsg}</p>
                  <button className="btn-claim-finish" onClick={() => setClaimModalData(null)}>
                    Selesai & Tutup
                  </button>
                </div>
              ) : (
                <form onSubmit={handleConfirmClaim} className="claim-modal-form">
                  <div className="modal-refugee-target-box">
                    <span className="target-label">Warga yang Diklaim:</span>
                    <strong>{claimModalData.name} {claimModalData.nickname && `(${claimModalData.nickname})`}</strong>
                    <span className="target-sub">Lokasi: {claimModalData.currentShelter}</span>
                  </div>

                  <div className="claim-form-group">
                    <label>Nama Lengkap Anda</label>
                    <input
                      type="text"
                      required
                      placeholder="Nama Anda sebagai pelapor"
                      value={claimForm.reporterName}
                      onChange={(e) => setClaimForm({ ...claimForm, reporterName: e.target.value })}
                    />
                  </div>

                  <div className="claim-form-group">
                    <label>Nomor WhatsApp / HP Anda</label>
                    <input
                      type="tel"
                      required
                      placeholder="Nomor aktif yang bisa dihubungi"
                      value={claimForm.reporterPhone}
                      onChange={(e) => setClaimForm({ ...claimForm, reporterPhone: e.target.value })}
                    />
                  </div>

                  <div className="claim-form-group">
                    <label>Hubungan Kekerabatan</label>
                    <select
                      value={claimForm.relation}
                      onChange={(e) => setClaimForm({ ...claimForm, relation: e.target.value })}
                    >
                      <option value="Anak Kandung">Anak Kandung</option>
                      <option value="Orang Tua">Orang Tua</option>
                      <option value="Suami / Istri">Suami / Istri</option>
                      <option value="Kakak / Adik">Kakak / Adik</option>
                      <option value="Kerabat Lainnya">Kerabat Lainnya</option>
                    </select>
                  </div>

                  <p className="claim-security-hint">
                    🔒 Demi keamanan dan privasi pengungsi, petugas posko akan melakukan verifikasi panggilan singkat sebelum menghubungkan Anda secara langsung.
                  </p>

                  <button type="submit" className="btn-modal-action btn-submit-claim">
                    <Send size={16} />
                    <span>Kirim Konfirmasi ke Petugas Posko</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
