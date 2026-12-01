import React, { useState, useEffect, useCallback } from 'react';
import {
  Brain, CheckCircle, AlertTriangle, HelpCircle, Shield, Building2, MapPin,
  Users, UserCheck, UploadCloud, Camera, Trash2, HeartHandshake, Phone,
  MessageSquare, Check, X, Clock, ExternalLink, Search, Sparkles, RefreshCw,
  FileText, CheckCircle2, Eye, ArrowRight, ChevronRight, Filter, User, Globe
} from 'lucide-react';
import axios from 'axios';
import { API_BASE } from '../config/api';
import { useApp } from '../context/AppContext';
import './FamilySearchAdmin.css';

export default function FamilySearchAdmin() {
  const { adminLevel, bpbdWilayah = 'Tangerang', poskoList = [] } = useApp();
  const isRegional = adminLevel === 'regional';

  // Defensive clean wilayah to avoid "Kota Kota Tangerang"
  const cleanWilayahName = (bpbdWilayah || 'Tangerang')
    .trim()
    .replace(/^(bpbd\s+)?(kota|kabupaten)\s+/i, '') || 'Tangerang';
  const displayWilayahText = `Kota ${cleanWilayahName}`;
  const displayWilayahUpper = `KOTA ${cleanWilayahName.toUpperCase()}`;

  const [activeSubTab, setActiveSubTab] = useState('reports'); // reports, registrations, claims, matches
  const [familyClaims, setFamilyClaims] = useState([]);
  const [claimScopeFilter, setClaimScopeFilter] = useState('all'); // 'all', 'local', 'external'
  const [claimStatusTab, setClaimStatusTab] = useState('pending'); // 'pending', 'verified', 'all'
  const [reports, setReports] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  
  const [selectedReportId, setSelectedReportId] = useState(null);

  // Search & Filter States
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('all'); // all, pending_match, has_candidate, confirmed
  const [reportScopeFilter, setReportScopeFilter] = useState('local'); // local, all
  const [refugeeSearchQuery, setRefugeeSearchQuery] = useState('');
  const [refugeeShelterFilter, setRefugeeShelterFilter] = useState('all');

  // New Registration State
  const [showRegForm, setShowRegForm] = useState(false);
  const [regData, setRegData] = useState({
    name: '',
    nickname: '',
    ageEstimate: '',
    origin: '',
    currentShelter: '',
    arrivalTime: '',
    pickupLocation: '',
    companions: '',
    notes: '',
    photo: '',
    isVerified: true
  });

  const FALLBACK_REPORTS = [
    {
      id: 'mp-001',
      fullName: 'Sri Wahyuni',
      nickname: 'Bu Yuni',
      age: 'Sekitar 60 tahun',
      origin: 'Ciledug Indah, Tangerang',
      lastKnownLocation: 'Komplek Ciledug Indah RW 06',
      lastKnownTime: 'Kemarin sore saat tanggul jebol',
      lastClothing: 'Daster batik ungu bunga-bunga',
      notes: 'Terpisah saat perahu evakuasi pertama merapat.',
      relationship: 'Anak (Rian)',
      reporterContact: '0812-3456-7890',
      status: 'Menunggu verifikasi petugas',
      wilayah: 'Tangerang',
      timestamp: new Date().toISOString()
    },
    {
      id: 'mp-002',
      fullName: 'Budi Santoso',
      nickname: 'Budi',
      age: '32 tahun',
      origin: 'Periuk Damai, Tangerang',
      lastKnownLocation: 'Pintu Air Ledug Periuk',
      lastKnownTime: 'Pagi ini',
      lastClothing: 'Kaos hitam celana jeans',
      notes: 'Sempat membantu evakuasi warga lanjut usia.',
      relationship: 'Istri',
      reporterContact: '0898-7654-3210',
      status: 'Kecocokan terkonfirmasi',
      wilayah: 'Tangerang',
      timestamp: new Date().toISOString()
    },
    {
      id: 'mp-003',
      fullName: 'Anisa',
      nickname: 'Ica',
      age: '8 tahun',
      origin: 'Pasar Lama, Sukasari, Tangerang',
      lastKnownLocation: 'Area ruko Pasar Lama',
      lastKnownTime: 'Kemarin malam saat kebakaran',
      lastClothing: 'Baju merah celana pendek',
      notes: 'Terpisah dari ibu saat kobaran api merambat.',
      relationship: 'Ayah',
      reporterContact: '0811-2233-4455',
      status: 'Pencarian dibuat',
      wilayah: 'Tangerang',
      timestamp: new Date().toISOString()
    },
    {
      id: 'mp-004',
      fullName: 'Dewi Sartika',
      nickname: 'Dewi',
      age: '28 tahun',
      origin: 'Padang Barat, Sumatera Barat',
      lastKnownLocation: 'Pantai Muaro Padang',
      lastKnownTime: 'Kemarin siang',
      lastClothing: 'Jilbab cokelat, jaket denim',
      notes: 'Gempa pesisir pantai meruntuhkan deretan toko.',
      relationship: 'Suami',
      reporterContact: '0813-4455-6677',
      status: 'Pencarian dibuat',
      wilayah: 'Padang',
      timestamp: new Date().toISOString()
    }
  ];

  const FALLBACK_REGISTRATIONS = [
    {
      id: 'reg-001',
      name: 'Yuni',
      nickname: 'Bu Yuni',
      ageEstimate: 'Sekitar 65 tahun',
      origin: 'Ciledug Indah, Tangerang',
      currentShelter: 'Posko Pengungsian GOR Dimyati',
      wilayah: 'Tangerang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Evakuasi Ciledug Indah RW 06',
      companions: 'Sendiri',
      notes: 'Agak linglung, lansia hipertensi',
      isVerified: false
    },
    {
      id: 'reg-002',
      name: 'Budi Santoso',
      nickname: 'Budi',
      ageEstimate: '32 tahun',
      origin: 'Periuk Jaya, Tangerang',
      currentShelter: 'Posko Siaga Banjir Periuk',
      wilayah: 'Tangerang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Tanggul Kali Ledug Periuk',
      companions: 'Istri dan 1 anak balita',
      notes: 'Rumah terendam 1.8m, surat berharga selamat',
      isVerified: true
    },
    {
      id: 'reg-003',
      name: 'Anisa',
      nickname: 'Ica',
      ageEstimate: '8 tahun',
      origin: 'Sukasari, Tangerang',
      currentShelter: 'Posko Evakuasi Balai Warga Ciledug',
      wilayah: 'Tangerang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Atap ruko Pasar Lama',
      companions: 'Terpisah dari orang tua',
      notes: 'Menangis mencari ibunya (Sri Wahyuni)',
      isVerified: false
    },
    {
      id: 'reg-004',
      name: 'Suparman',
      nickname: 'Parman',
      ageEstimate: '70 tahun',
      origin: 'Ciledug Indah, Tangerang',
      currentShelter: 'Posko Pengungsian GOR Dimyati',
      wilayah: 'Tangerang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Evakuasi Ciledug Indah',
      companions: 'Istri (Yuni)',
      notes: 'Sakit asma, butuh inhaler berkala',
      isVerified: false
    },
    {
      id: 'reg-005',
      name: 'Rina Kartika',
      nickname: 'Rina',
      ageEstimate: '22 tahun',
      origin: 'Karawaci, Tangerang',
      currentShelter: 'Posko Pengungsian GOR Dimyati',
      wilayah: 'Tangerang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Bantaran Cisadane Karawaci',
      companions: 'Adik kandung',
      notes: 'Butuh pakaian ganti dan selimut hangat',
      isVerified: false
    },
    // DATA DARI WILAYAH LAIN (Hanya terlihat di dashboard supervisi BNPB Pusat)
    {
      id: 'reg-006',
      name: 'Dewi Sartika',
      nickname: 'Dewi',
      ageEstimate: '28 tahun',
      origin: 'Padang Barat, Sumbar',
      currentShelter: 'Posko Komando BNPB Padang Barat',
      wilayah: 'Padang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Pantai Muaro Padang',
      companions: 'Anak (1 tahun)',
      notes: 'Penyintas gempa Padang',
      isVerified: true
    },
    {
      id: 'reg-007',
      name: 'Bambang Irawan',
      nickname: 'Bambang',
      ageEstimate: '60 tahun',
      origin: 'Khatib Sulaiman, Padang',
      currentShelter: 'Posko Komando BNPB Padang Barat',
      wilayah: 'Padang',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Pusat gempa Padang Barat',
      companions: 'Sendiri',
      notes: 'Luka jahitan di lengan kiri',
      isVerified: false
    },
    {
      id: 'reg-008',
      name: 'Lia Lestari',
      nickname: 'Lia',
      ageEstimate: '31 tahun',
      origin: 'Sungai Kunjang, Samarinda',
      currentShelter: 'Posko Darurat GOR Segiri Samarinda',
      wilayah: 'Samarinda',
      arrivalTime: new Date().toISOString(),
      pickupLocation: 'Kawasan Karhutla Palaran',
      companions: 'Sendiri',
      notes: 'Sesak napas akibat kabut asap',
      isVerified: false
    }
  ];

  const isTangerangShelter = useCallback((text = '') => {
    return /dimyati|ciledug|periuk|tangerang|balai warga|karawaci|sukasari|cisadane/i.test(text);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const regUrl = isRegional
        ? `${API_BASE}/admin/shelter-registrations?wilayah=${encodeURIComponent(bpbdWilayah || 'Tangerang')}`
        : `${API_BASE}/admin/shelter-registrations`;

      // Selalu ambil seluruh klaim masuk dari backend agar BPBD bisa memantau klaim lokal maupun lintas posko
      const claimsUrl = `${API_BASE}/admin/family-claims?scope=all`;

      const [resReports, resRegs, resClaims] = await Promise.all([
        axios.get(`${API_BASE}/admin/missing-persons`, { timeout: 3500 }).catch(() => ({ data: [] })),
        axios.get(regUrl, { timeout: 3500 }).catch(() => ({ data: [] })),
        axios.get(claimsUrl, { timeout: 3500 }).catch(() => ({ data: [] }))
      ]);

      // Merge backend reports with local missing persons reports
      let allReports = resReports.data && resReports.data.length > 0 ? resReports.data : FALLBACK_REPORTS;
      try {
        const localSaved = JSON.parse(localStorage.getItem('salingjaga_my_missing_persons') || '[]');
        if (localSaved.length > 0) {
          const repMap = new Map();
          allReports.forEach(r => repMap.set(r.id, r));
          localSaved.forEach(r => {
            if (!repMap.has(r.id)) repMap.set(r.id, r);
          });
          allReports = Array.from(repMap.values());
        }
      } catch (_) {}
      setReports(allReports);
      
      const serverRegs = resRegs.data && resRegs.data.length > 0 ? resRegs.data : FALLBACK_REGISTRATIONS;
      setRegistrations(serverRegs);

      // Merge backend claims and local browser claims
      let backendClaims = resClaims.data || [];
      let localClaims = [];
      try {
        const saved = localStorage.getItem('salingjaga_family_claims');
        if (saved) localClaims = JSON.parse(saved);
      } catch (_) {}

      const claimsMap = new Map();
      backendClaims.forEach(c => claimsMap.set(c.candidateId || c.id, c));
      localClaims.forEach(c => {
        const key = c.candidateId || c.id;
        if (!claimsMap.has(key)) claimsMap.set(key, c);
      });

      // Also attach claimNotice from serverRegs if present
      serverRegs.forEach(reg => {
        if (reg.claimNotice) {
          const key = reg.id;
          let notice = reg.claimNotice;
          if (typeof notice === 'string') {
            try { notice = JSON.parse(notice); } catch (_) {}
          }
          if (notice && typeof notice === 'object' && !claimsMap.has(key)) {
            claimsMap.set(key, { ...notice, candidateId: reg.id, candidateName: reg.name, currentShelter: reg.currentShelter, candidate: reg });
          }
        }
      });

      setFamilyClaims(Array.from(claimsMap.values()));
    } catch (err) {
      console.warn('Backend admin offline, menggunakan data demo:', err.message);
      setReports(FALLBACK_REPORTS);
      setRegistrations(FALLBACK_REGISTRATIONS);
    } finally {
      setLoading(false);
    }
  }, [isRegional, bpbdWilayah]);

  const fetchSuggestions = async (reportId) => {
    try {
      const res = await axios.get(`${API_BASE}/admin/match/suggestions/${reportId}`, { timeout: 3500 });
      const result = res.data || [];
      if (result.length > 0) {
        setSuggestions(result);
        return result;
      }
    } catch (err) {
      console.warn('fetchSuggestions backend err:', err.message);
    }

    // Client-side fallback if backend suggestions not yet cached
    const targetReport = reports.find(r => r.id === reportId);
    if (targetReport) {
      const fallbackList = [];
      registrations.forEach(candidate => {
        const matchName = candidate.name && targetReport.name && (
          candidate.name.toLowerCase().includes(targetReport.name.toLowerCase()) ||
          targetReport.name.toLowerCase().includes(candidate.name.toLowerCase())
        );
        const matchNick = candidate.nickname && targetReport.nickname && candidate.nickname.toLowerCase() === targetReport.nickname.toLowerCase();
        if (matchName || matchNick) {
          fallbackList.push({
            id: 'sugg-' + candidate.id,
            reportId: targetReport.id,
            registrationId: candidate.id,
            evidenceLevel: matchName ? 'tinggi' : 'sedang',
            supportingEvidence: [{ explanation: `Kecocokan identitas pengungsi di ${candidate.currentShelter}` }],
            conflictingEvidence: [],
            verificationQuestions: ['Konfirmasi tanda fisik khusus atau pakaian terakhir'],
            timestamp: new Date().toISOString(),
            status: 'Menunggu verifikasi petugas'
          });
        }
      });
      setSuggestions(fallbackList);
      return fallbackList;
    }
    setSuggestions([]);
    return [];
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Sync saat ada laporan orang hilang atau klaim baru dari role Warga
  useEffect(() => {
    const onSync = () => {
      fetchData();
    };
    window.addEventListener('storage', onSync);
    window.addEventListener('salingjaga_family_updated', onSync);
    window.addEventListener('salingjaga_data_updated', onSync);
    return () => {
      window.removeEventListener('storage', onSync);
      window.removeEventListener('salingjaga_family_updated', onSync);
      window.removeEventListener('salingjaga_data_updated', onSync);
    };
  }, [fetchData]);

  const handleVerifyClaim = async (candidateId, action, reporterName, refugeeName) => {
    try {
      await axios.post(`${API_BASE}/admin/family-claims/verify`, {
        candidateId,
        action,
        adminId: isRegional ? `satgas-${(bpbdWilayah || 'tangerang').toLowerCase()}` : 'superadmin-bnpb'
      }, { timeout: 3000 });

      // Update localStorage
      try {
        let localClaims = JSON.parse(localStorage.getItem('salingjaga_family_claims') || '[]');
        if (action === 'verify') {
          localClaims = localClaims.map(c => (c.candidateId === candidateId || c.candidateName === refugeeName) ? { ...c, status: 'verified' } : c);
        } else {
          localClaims = localClaims.filter(c => c.candidateId !== candidateId && c.candidateName !== refugeeName);
        }
        localStorage.setItem('salingjaga_family_claims', JSON.stringify(localClaims));
      } catch (_) {}

      setFeedback({
        type: 'success',
        message: action === 'verify'
          ? `Klaim terverifikasi! Hubungan keluarga ${reporterName} dan ${refugeeName} resmi disahkan BPBD.`
          : `Klaim keluarga untuk ${refugeeName} telah ditolak.`
      });
      await fetchData();
    } catch (err) {
      // Local fallback
      try {
        let localClaims = JSON.parse(localStorage.getItem('salingjaga_family_claims') || '[]');
        if (action === 'verify') {
          localClaims = localClaims.map(c => (c.candidateId === candidateId || c.candidateName === refugeeName) ? { ...c, status: 'verified' } : c);
        } else {
          localClaims = localClaims.filter(c => c.candidateId !== candidateId && c.candidateName !== refugeeName);
        }
        localStorage.setItem('salingjaga_family_claims', JSON.stringify(localClaims));
      } catch (_) {}

      setRegistrations(prev => prev.map(r => {
        if (r.id === candidateId || r.name === refugeeName) {
          return action === 'verify' ? { ...r, isVerified: true, claimNotice: null } : { ...r, claimNotice: null };
        }
        return r;
      }));

      setFamilyClaims(prev => prev.filter(c => c.candidateId !== candidateId && c.candidateName !== refugeeName));

      setFeedback({
        type: 'success',
        message: action === 'verify'
          ? `Klaim terverifikasi lokal! Hubungan keluarga ${reporterName} dan ${refugeeName} disahkan.`
          : `Klaim keluarga ditolak.`
      });
    }
  };

  // Helper to determine if a claim belongs to local jurisdiction (Kota Tangerang)
  const isClaimLocal = useCallback((c) => {
    if (!c) return false;
    const cWil = (c.wilayah || '').toLowerCase();
    const cShelter = (c.currentShelter || '').toLowerCase();
    const cleanW = cleanWilayahName.toLowerCase();
    return cWil === cleanW || cWil.includes(cleanW) || cleanW.includes(cWil) ||
      cShelter.includes(cleanW) ||
      (cleanW.includes('tangerang') && isTangerangShelter(cShelter));
  }, [cleanWilayahName, isTangerangShelter]);

  const allPendingClaims = familyClaims.filter(c => c.status !== 'rejected' && c.status !== 'verified');
  const localPendingClaims = allPendingClaims.filter(isClaimLocal);
  const crossPendingClaims = allPendingClaims.filter(c => !isClaimLocal(c));
  const verifiedClaims = familyClaims.filter(c => c.status === 'verified');

  const displayedClaims = familyClaims.filter(c => {
    // 1. Status Filter
    if (claimStatusTab === 'pending' && (c.status === 'rejected' || c.status === 'verified')) return false;
    if (claimStatusTab === 'verified' && c.status !== 'verified') return false;

    // 2. Scope Filter
    if (claimScopeFilter === 'local' && !isClaimLocal(c)) return false;
    if (claimScopeFilter === 'external' && isClaimLocal(c)) return false;

    return true;
  });

  const pendingClaims = allPendingClaims;

  // Scoping data pengungsi: BPBD HANYA MENGELOLA PENGUNGSI DARI POSKO WILAYAHNYA
  const displayedRegistrations = registrations.filter(r => {
    if (!isRegional) return true; // BNPB melihat gabungan lintas daerah
    if (r.wilayah && r.wilayah.toLowerCase() === (bpbdWilayah || 'tangerang').toLowerCase()) return true;
    return isTangerangShelter(r.currentShelter || '') || isTangerangShelter(r.origin || '');
  });

  // Laporan yang ditampilkan: Untuk BPBD mencakup laporan wilayah lokal Tangerang & Banten, atau seluruh Indonesia
  const displayedReports = (isRegional && reportScopeFilter === 'local')
    ? reports.filter(r => {
        const w = (r.wilayah || '').toLowerCase();
        const p = (r.provinsi || '').toLowerCase();
        const targetW = (bpbdWilayah || 'tangerang').toLowerCase();
        
        // 1. Wilayah cocok dengan BPBD setempat
        if (w.includes(targetW)) return true;
        // 2. Laporan warga langsung tanpa tag wilayah khusus (masuk ke posko lokal terdekat)
        if (!r.wilayah || r.wilayah === 'Nasional' || r.wilayah === 'Lokal') return true;
        // 3. Provinsi mencakup Banten (wilayah Tangerang)
        if (p.includes('banten')) return true;
        // 4. Asal atau lokasi terakhir mencakup area Tangerang
        if (isTangerangShelter(r.origin || '') || isTangerangShelter(r.lastKnownLocation || '')) return true;
        return false;
      })
    : reports;

  const handleRegInputChange = (e) => {
    setRegData({ ...regData, [e.target.name]: e.target.value });
  };

  const submitRegistration = async (e) => {
    e.preventDefault();
    const targetWilayah = isRegional ? cleanWilayahName : 'Nasional';
    const newReg = {
      id: 'reg-' + Date.now(),
      ...regData,
      wilayah: targetWilayah,
      isVerified: Boolean(regData.isVerified),
      timestamp: new Date().toISOString()
    };

    try {
      await axios.post(`${API_BASE}/admin/shelter-registrations`, newReg, { timeout: 3500 });
      setShowRegForm(false);
      setRegData({ name: '', nickname: '', ageEstimate: '', origin: '', currentShelter: '', arrivalTime: '', pickupLocation: '', companions: '', notes: '', photo: '', isVerified: true });
      setFeedback({
        type: 'success',
        message: `Pengungsi berhasil dicatat di ${newReg.currentShelter} (Wilayah ${displayWilayahText})!`
      });
      fetchData();
    } catch (err) {
      setRegistrations(prev => [newReg, ...prev]);
      setShowRegForm(false);
      setRegData({ name: '', nickname: '', ageEstimate: '', origin: '', currentShelter: '', arrivalTime: '', pickupLocation: '', companions: '', notes: '', photo: '', isVerified: true });
      setFeedback({
        type: 'success',
        message: `Pengungsi baru tercatat lokal di posko ${newReg.currentShelter}!`
      });
    }
  };

  const handleToggleRefugeeVerification = async (id, shouldVerify, name) => {
    try {
      await axios.post(`${API_BASE}/admin/shelter-registrations/verify`, {
        id,
        isVerified: shouldVerify,
        adminId: isRegional ? `satgas-${cleanWilayahName.toLowerCase()}` : 'satgas-posko'
      }, { timeout: 3500 });

      setRegistrations(prev => prev.map(r => r.id === id ? { ...r, isVerified: shouldVerify } : r));
      setFeedback({
        type: 'success',
        message: shouldVerify
          ? `Warga ${name || 'Pengungsi'} resmi diverifikasi kehadirannya di posko!`
          : `Status verifikasi posko untuk ${name || 'Pengungsi'} telah dibatalkan.`
      });
    } catch (err) {
      console.warn('Backend verify error, falling back locally:', err.message);
      setRegistrations(prev => prev.map(r => r.id === id ? { ...r, isVerified: shouldVerify } : r));
      setFeedback({
        type: 'success',
        message: shouldVerify
          ? `Warga ${name || 'Pengungsi'} resmi diverifikasi kehadirannya di posko!`
          : `Status verifikasi posko untuk ${name || 'Pengungsi'} telah dibatalkan.`
      });
    }
  };

  const analyzeMatch = async (reportId) => {
    try {
      setAnalyzingId(reportId);
      const response = await axios.post(`${API_BASE}/admin/match/analyze`, {
        reportId,
        wilayah: isRegional ? cleanWilayahName : undefined
      }, { timeout: 5000 });

      setSelectedReportId(reportId);
      setActiveSubTab('matches');
      setSuggestions(response.data.suggestions || []);
      setFeedback({
        type: response.data.suggestions?.length ? 'success' : 'info',
        message: response.data.suggestions?.length
          ? `${response.data.suggestions.length} kandidat ditemukan ${isRegional ? `pada posko ${displayWilayahText}` : 'secara nasional'}.`
          : `Belum ada kandidat kuat pada posko ${isRegional ? displayWilayahText : 'nasional'}.`
      });
      await fetchData();
    } catch (err) {
      console.warn('Backend match analysis failed, using client fallback:', err.message);
      const targetReport = reports.find(r => r.id === reportId);
      let localSuggestions = [];
      if (targetReport) {
        const relevantRegs = registrations.filter(candidate => {
          if (!isRegional) return true;
          return (candidate.wilayah && candidate.wilayah.toLowerCase() === (bpbdWilayah || 'tangerang').toLowerCase()) ||
            isTangerangShelter(candidate.currentShelter || '') ||
            isTangerangShelter(candidate.origin || '');
        });

        relevantRegs.forEach(candidate => {
          const nameScore = (candidate.name && targetReport.name && (
            candidate.name.toLowerCase().includes(targetReport.name.toLowerCase()) ||
            targetReport.name.toLowerCase().includes(candidate.name.toLowerCase())
          )) ? 40 : 0;
          const nickScore = (candidate.nickname && targetReport.nickname && candidate.nickname.toLowerCase() === targetReport.nickname.toLowerCase()) ? 30 : 0;
          const originScore = (candidate.origin && targetReport.origin && (
            candidate.origin.toLowerCase().includes(targetReport.origin.toLowerCase()) ||
            targetReport.origin.toLowerCase().includes(candidate.origin.toLowerCase())
          )) ? 20 : 0;

          if (nameScore + nickScore + originScore > 0 || (candidate.currentShelter && candidate.currentShelter.toLowerCase().includes('dimyati'))) {
            localSuggestions.push({
              id: 'sugg-' + Date.now() + '-' + candidate.id,
              reportId: targetReport.id,
              registrationId: candidate.id,
              evidenceLevel: (nameScore + nickScore >= 40) ? 'tinggi' : 'sedang',
              supportingEvidence: [
                { explanation: `Nama/panggilan memiliki kemiripan (${candidate.name} / ${targetReport.name})` },
                { explanation: `Ditemukan di posko pengungsian ${candidate.currentShelter}` }
              ],
              conflictingEvidence: [],
              verificationQuestions: [
                'Apakah ciri fisik pakaian terakhir sesuai?',
                'Konfirmasi anggota keluarga atau kerabat yang mendampingi.'
              ],
              timestamp: new Date().toISOString(),
              status: 'Menunggu verifikasi petugas'
            });
          }
        });

        setSelectedReportId(reportId);
        setActiveSubTab('matches');
        setSuggestions(localSuggestions);
        setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: localSuggestions.length > 0 ? 'Kandidat ditemukan' : 'Tidak ada kandidat' } : r));
        setFeedback({
          type: localSuggestions.length > 0 ? 'success' : 'info',
          message: localSuggestions.length > 0
            ? `${localSuggestions.length} kandidat ditemukan pada posko ${displayWilayahText}.`
            : `Belum ada kandidat kuat pada posko ${displayWilayahText}.`
        });
      } else {
        setFeedback({ type: 'error', message: 'Laporan tidak ditemukan. Silakan muat ulang halaman.' });
      }
    } finally {
      setAnalyzingId(null);
    }
  };

  const openCandidates = async (reportId) => {
    setSelectedReportId(reportId);
    setActiveSubTab('matches');
    setVerificationNotes('');
    await fetchSuggestions(reportId);
  };

  const handleVerification = async (suggestionId, action) => {
    try {
      const response = await axios.post(`${API_BASE}/admin/match/verify`, {
        suggestionId,
        action,
        notes: verificationNotes.trim(),
        adminId: isRegional ? `satgas-${cleanWilayahName.toLowerCase()}` : 'superadmin-bnpb'
      });
      setSuggestions(prev => prev.map(suggestion => suggestion.id === suggestionId ? { ...suggestion, status: action } : suggestion));
      setReports(prev => prev.map(report => report.id === selectedReportId ? { ...report, status: response.data.reportStatus } : report));
      setVerificationNotes('');
      setFeedback({
        type: 'success',
        message: action === 'Keluarga berhasil dihubungkan'
          ? 'Keluarga telah ditandai berhasil dihubungkan.'
          : 'Hasil verifikasi berhasil disimpan oleh petugas posko.'
      });
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', message: 'Verifikasi belum tersimpan. Coba lagi.' });
    }
  };

  // Posko options for dropdown
  const localPoskoList = poskoList.length > 0
    ? poskoList
    : [
        { id: 'PSK-TGR-01', nama: 'Posko Pengungsian GOR Dimyati', kapasitas: 600, terisi: 580 },
        { id: 'PSK-TGR-02', nama: 'Posko Evakuasi Balai Warga Ciledug', kapasitas: 350, terisi: 310 },
        { id: 'PSK-TGR-03', nama: 'Posko Siaga Banjir Periuk', kapasitas: 400, terisi: 180 }
      ];

  // Helper avatar
  const getInitials = (name = '') => {
    const parts = name.trim().split(/\s+/);
    if (!parts[0]) return 'W';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const getAvatarBg = (name = '') => {
    const colors = [
      'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
      'linear-gradient(135deg, #ec4899 0%, #be185d 100%)',
      'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  // Filtered reports
  const filteredReports = displayedReports.filter(r => {
    if (reportStatusFilter === 'pending_match') {
      if (r.status !== 'Pencarian dibuat' && r.status !== 'Tidak ada kandidat') return false;
    } else if (reportStatusFilter === 'has_candidate') {
      if (r.status !== 'Kandidat ditemukan' && r.status !== 'Menunggu verifikasi petugas') return false;
    } else if (reportStatusFilter === 'confirmed') {
      if (r.status !== 'Kecocokan terkonfirmasi' && r.status !== 'Keluarga berhasil dihubungkan') return false;
    }

    if (!reportSearchQuery.trim()) return true;
    const q = reportSearchQuery.toLowerCase();
    return (
      (r.fullName || '').toLowerCase().includes(q) ||
      (r.nickname || '').toLowerCase().includes(q) ||
      (r.origin || '').toLowerCase().includes(q) ||
      (r.lastKnownLocation || '').toLowerCase().includes(q) ||
      (r.relationship || '').toLowerCase().includes(q) ||
      (r.reporterContact || '').toLowerCase().includes(q) ||
      (r.id || '').toLowerCase().includes(q)
    );
  });

  const unmatchedCount = displayedReports.filter(r => r.status === 'Pencarian dibuat' || r.status === 'Tidak ada kandidat').length;
  const candidateCount = displayedReports.filter(r => r.status === 'Kandidat ditemukan' || r.status === 'Menunggu verifikasi petugas').length;
  const confirmedCount = displayedReports.filter(r => r.status === 'Kecocokan terkonfirmasi' || r.status === 'Keluarga berhasil dihubungkan').length;

  // Filtered registrations
  const filteredRegistrations = displayedRegistrations.filter(r => {
    if (refugeeShelterFilter !== 'all') {
      if ((r.currentShelter || '').toLowerCase() !== refugeeShelterFilter.toLowerCase()) return false;
    }

    if (!refugeeSearchQuery.trim()) return true;
    const q = refugeeSearchQuery.toLowerCase();
    return (
      (r.name || '').toLowerCase().includes(q) ||
      (r.nickname || '').toLowerCase().includes(q) ||
      (r.currentShelter || '').toLowerCase().includes(q) ||
      (r.origin || '').toLowerCase().includes(q) ||
      (r.notes || '').toLowerCase().includes(q)
    );
  });

  const uniqueShelters = Array.from(new Set(displayedRegistrations.map(r => r.currentShelter).filter(Boolean)));

  return (
    <div className="family-search-admin-container">
      {/* JURISDICTION / AUTHORITY HEADER BANNER */}
      <div className={`family-jurisdiction-banner ${isRegional ? 'regional-banner' : 'national-banner'}`}>
        <div className="banner-glow-effect" />
        <div className="banner-left-content">
          <div className="banner-badge-group">
            <span className={`badge-authority ${isRegional ? 'regional' : 'national'}`}>
              <span className="live-pulse-dot" />
              <Shield size={13} style={{ marginRight: '5px', verticalAlign: 'middle' }} />
              {isRegional ? `BPBD ${displayWilayahUpper} • PUSDALOPS SATGAS` : 'BNPB PUSAT (SUPERVISI NASIONAL)'}
            </span>
            <span className="badge-scope-pill">
              <MapPin size={11} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              {isRegional ? 'Yurisdiksi Posko Lapangan Terbatas' : 'Konsolidasi Agregat Multi-Daerah'}
            </span>
            <span className="badge-live-tag">
              ⚡ Siaga 24 Jam
            </span>
          </div>

          <h3 className="banner-title">
            Pengelolaan Penyintas & Temukan Keluarga
            <span className="banner-title-scope"> – Posko {displayWilayahText}</span>
          </h3>

          <p className="banner-description">
            {isRegional ? (
              <>
                SOP Otoritas Daerah: Satgas BPBD mengelola registrasi pengungsi pada posko setempat (
                <span className="highlight-posko-chip">GOR Dimyati</span>
                <span className="highlight-posko-chip">Balai Warga Ciledug</span>
                <span className="highlight-posko-chip">Siaga Periuk</span>). Laporan pencarian warga dicocokkan secara akurat dengan data pengungsi lokal.
              </>
            ) : (
              <>
                Akses supervisi terpusat: Menyatukan data pengungsi dari seluruh posko kabupaten/kota dan provinsi di
                Indonesia secara realtime untuk mempermudah reuni keluarga lintas wilayah bencana.
              </>
            )}
          </p>
        </div>

        <div className="banner-right-metrics">
          <div className="metric-box metric-refugees" onClick={() => setActiveSubTab('registrations')} role="button" tabIndex={0} title="Buka data pengungsi">
            <div className="metric-icon-wrap emerald">
              <Users size={19} />
            </div>
            <div className="metric-data">
              <span className="metric-value">{displayedRegistrations.length}</span>
              <span className="metric-label">{isRegional ? `Pengungsi Posko` : 'Total Pengungsi'}</span>
              <span className="metric-sublabel">{cleanWilayahName}</span>
            </div>
          </div>

          <div className="metric-box metric-posko">
            <div className="metric-icon-wrap blue">
              <Building2 size={19} />
            </div>
            <div className="metric-data">
              <span className="metric-value">{isRegional ? localPoskoList.length : `${poskoList.length + 2}+`}</span>
              <span className="metric-label">Posko Lapangan</span>
              <span className="metric-sublabel">Siaga Bencana</span>
            </div>
          </div>

          <div className="metric-box metric-reports" onClick={() => setActiveSubTab('reports')} role="button" tabIndex={0} title="Buka laporan pencarian">
            <div className="metric-icon-wrap purple">
              <FileText size={19} />
            </div>
            <div className="metric-data">
              <span className="metric-value">{displayedReports.length}</span>
              <span className="metric-label">Laporan Dicari</span>
              <span className="metric-sublabel">Warga Melapor</span>
            </div>
          </div>

          <div
            className={`metric-box metric-claims ${pendingClaims.length > 0 ? 'has-pending-pulse' : ''}`}
            onClick={() => setActiveSubTab('claims')}
            role="button"
            tabIndex={0}
            title="Klik untuk meninjau permohonan klaim keluarga dari warga"
          >
            <div className={`metric-icon-wrap ${pendingClaims.length > 0 ? 'rose-pulse' : 'amber'}`}>
              <HeartHandshake size={19} />
            </div>
            <div className="metric-data">
              <span className="metric-value">{pendingClaims.length}</span>
              <span className="metric-label">Klaim Masuk</span>
              <span className="metric-sublabel">{pendingClaims.length > 0 ? 'Perlu Ditelepon →' : 'Tertangani Lengkap'}</span>
            </div>
            {pendingClaims.length > 0 && (
              <span className="metric-action-tag">Tinjau</span>
            )}
          </div>
        </div>
      </div>

      {/* SUBNAV TAB BUTTONS */}
      <div className="admin-subnav-buttons">
        <button
          className={`subnav-tab-pill ${activeSubTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('reports')}
        >
          <FileText size={16} />
          <span>Laporan Pencarian</span>
          <span className="tab-counter-badge">{displayedReports.length}</span>
          {isRegional && <span className="subtab-micro-badge">{cleanWilayahName}</span>}
        </button>

        <button
          className={`subnav-tab-pill ${activeSubTab === 'registrations' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('registrations')}
        >
          <Users size={16} />
          <span>Data Pengungsi di Posko</span>
          <span className="tab-counter-badge">{displayedRegistrations.length}</span>
          <span className="subtab-micro-badge">{isRegional ? 'Posko Lokal' : 'Gabungan Nasional'}</span>
        </button>

        <button
          className={`subnav-tab-pill tab-claims-btn ${activeSubTab === 'claims' ? 'active' : ''} ${pendingClaims.length > 0 ? 'has-claims' : ''}`}
          onClick={() => setActiveSubTab('claims')}
          title="Permohonan konfirmasi keluarga dari warga lewat fitur 'Ini Keluarga Saya'"
        >
          <HeartHandshake size={16} />
          <span>Klaim Masuk Warga</span>
          {pendingClaims.length > 0 ? (
            <span className="claim-counter-pill alert-pulse">{pendingClaims.length} Menunggu</span>
          ) : (
            <span className="tab-counter-badge count-zero">0</span>
          )}
        </button>

        <button
          className={`subnav-tab-pill ${activeSubTab === 'matches' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('matches')}
        >
          <Brain size={16} />
          <span>Kandidat Kecocokan AI</span>
          {selectedReportId && <span className="subtab-micro-badge active-tag">Aktif</span>}
        </button>
      </div>

      {feedback && <div className={`family-feedback ${feedback.type}`} role="status">{feedback.message}</div>}

      {loading && <p className="loading-indicator">Memuat data pengungsi dan laporan...</p>}

      {/* TAB 1: LAPORAN PENCARIAN (WARGA) */}
      {!loading && activeSubTab === 'reports' && (
        <div className="family-full-panel">
          <div className="clean-white-card">
            <div className="card-header-flex">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={20} color="#0284c7" />
                  <h3 style={{ margin: 0 }}>Daftar Laporan Orang Hilang (Dari Warga)</h3>
                </div>
                <p className="card-subtitle-text">
                  {isRegional
                    ? `Menampilkan laporan pencarian keluarga di area ${displayWilayahText} yang perlu dicocokkan dengan pengungsi posko lokal.`
                    : 'Menampilkan seluruh laporan pencarian keluarga dari berbagai daerah bencana di Indonesia.'}
                </p>
              </div>
              <div className="scope-tag-indicator">
                <MapPin size={14} />
                <span>Cakupan: {isRegional ? displayWilayahText : 'Seluruh Indonesia (BNPB)'}</span>
              </div>
            </div>

            {/* TOOLBAR FILTER & SEARCH */}
            <div className="table-filter-toolbar">
              <div className="search-input-wrapper">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Cari nama korban, panggilan, asal, lokasi terakhir, atau nomor pelapor..."
                  value={reportSearchQuery}
                  onChange={(e) => setReportSearchQuery(e.target.value)}
                  className="search-control-input"
                />
                {reportSearchQuery && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => setReportSearchQuery('')}
                    title="Hapus pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="filter-chips-row">
                <button
                  type="button"
                  className={`filter-chip ${reportStatusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setReportStatusFilter('all')}
                >
                  Semua ({displayedReports.length})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${reportStatusFilter === 'pending_match' ? 'active' : ''}`}
                  onClick={() => setReportStatusFilter('pending_match')}
                >
                  ⏳ Belum Dicocokkan ({unmatchedCount})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${reportStatusFilter === 'has_candidate' ? 'active' : ''}`}
                  onClick={() => setReportStatusFilter('has_candidate')}
                >
                  ✨ Ada Kandidat AI ({candidateCount})
                </button>
                <button
                  type="button"
                  className={`filter-chip ${reportStatusFilter === 'confirmed' ? 'active' : ''}`}
                  onClick={() => setReportStatusFilter('confirmed')}
                >
                  ✅ Terkonfirmasi ({confirmedCount})
                </button>
              </div>

              {isRegional && (
                <div className="filter-chips-row" style={{ marginTop: '8px', borderTop: '1px dashed #e2e8f0', paddingTop: '8px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={13} /> Cakupan:
                  </span>
                  <button
                    type="button"
                    className={`filter-chip ${reportScopeFilter === 'local' ? 'active' : ''}`}
                    onClick={() => setReportScopeFilter('local')}
                  >
                    📍 Wilayah BPBD {displayWilayahText} ({reports.filter(r => (!r.wilayah || r.wilayah.toLowerCase().includes((bpbdWilayah || 'tangerang').toLowerCase()) || (r.provinsi && /banten/i.test(r.provinsi)) || isTangerangShelter(r.origin || ''))).length})
                  </button>
                  <button
                    type="button"
                    className={`filter-chip ${reportScopeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setReportScopeFilter('all')}
                  >
                    🌐 Seluruh Indonesia ({reports.length})
                  </button>
                  <button
                    type="button"
                    className="filter-chip"
                    onClick={fetchData}
                    style={{ marginLeft: 'auto' }}
                    title="Segarkan data laporan dari server"
                  >
                    <RefreshCw size={13} className={loading ? 'spin-icon' : ''} />
                    <span>Segarkan Data</span>
                  </button>
                </div>
              )}
            </div>

            {/* HASIL FILTER STATS */}
            <div className="filter-results-counter">
              <span>Menampilkan <strong>{filteredReports.length}</strong> dari <strong>{displayedReports.length}</strong> laporan di {displayWilayahText}</span>
              {(reportSearchQuery || reportStatusFilter !== 'all') && (
                <button
                  type="button"
                  className="btn-reset-filters"
                  onClick={() => {
                    setReportSearchQuery('');
                    setReportStatusFilter('all');
                  }}
                >
                  Reset Filter
                </button>
              )}
            </div>

            {filteredReports.length === 0 ? (
              <div className="table-empty-state">
                <Search size={40} className="empty-icon" />
                <h4>Tidak ada laporan yang cocok</h4>
                <p>Coba gunakan kata kunci pencarian lain atau pilih filter status yang berbeda.</p>
                <button
                  type="button"
                  className="btn-action-small btn-blue"
                  onClick={() => {
                    setReportSearchQuery('');
                    setReportStatusFilter('all');
                  }}
                >
                  Tampilkan Semua Laporan
                </button>
              </div>
            ) : (
              <div className="table-responsive tactical-table-wrap">
                <table className="admin-table modern-table">
                  <thead>
                    <tr>
                      <th style={{ width: '90px' }}>ID</th>
                      <th>Orang yang Dicari</th>
                      <th>Asal & Terakhir Terlihat</th>
                      <th>Wilayah Satgas</th>
                      <th>Status Pencarian</th>
                      <th style={{ textAlign: 'right' }}>Aksi Pencocokan AI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map(r => {
                      const initials = getInitials(r.fullName);
                      const avatarBg = getAvatarBg(r.fullName);
                      const hasCandidates = r.status === 'Menunggu verifikasi petugas' || r.status === 'Kecocokan terkonfirmasi' || r.status === 'Keluarga berhasil dihubungkan' || r.status === 'Kandidat ditemukan';

                      return (
                        <tr key={r.id} className="tactical-row">
                          <td className="cell-id">
                            <span className="id-code-chip" title={r.id}>
                              #{r.id.substring(0, 8)}
                            </span>
                          </td>
                          <td>
                            <div className="person-identity-cluster">
                              <div className="person-avatar" style={{ background: avatarBg }}>
                                {initials}
                              </div>
                              <div className="person-text-info">
                                <strong className="person-fullname">{r.fullName}</strong>
                                <div className="person-sub-meta">
                                  <span className="meta-age-badge">{r.age}</span>
                                  {r.nickname && r.nickname !== '-' && (
                                    <span className="meta-alias-badge">Panggilan: {r.nickname}</span>
                                  )}
                                  {r.relationship && (
                                    <span className="meta-reporter-badge">Pelapor: {r.relationship}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="location-info-cluster">
                              <div className="location-origin-line">
                                <MapPin size={13} className="loc-pin-icon" />
                                <strong>{r.origin}</strong>
                              </div>
                              <div className="location-detail-line">
                                <Clock size={11} className="loc-clock-icon" />
                                <span>{r.lastKnownLocation} {r.lastKnownTime ? `(${r.lastKnownTime})` : ''}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`badge-posko-jurisdiction ${r.wilayah === 'Tangerang' || isTangerangShelter(r.origin) ? 'badge-local' : 'badge-national'}`}>
                              <Shield size={11} style={{ marginRight: '4px' }} />
                              {r.wilayah === 'Tangerang' || isTangerangShelter(r.origin) ? displayWilayahText : (r.wilayah || 'Nasional')}
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill status-${(r.status || 'Aktif').toLowerCase().replace(/\s+/g, '-')}`}>
                              {r.status === 'Kecocokan terkonfirmasi' || r.status === 'Keluarga berhasil dihubungkan' ? (
                                <CheckCircle size={12} style={{ marginRight: '4px' }} />
                              ) : r.status === 'Kandidat ditemukan' ? (
                                <Sparkles size={12} style={{ marginRight: '4px' }} />
                              ) : (
                                <Clock size={12} style={{ marginRight: '4px' }} />
                              )}
                              {r.status || 'Aktif'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {hasCandidates ? (
                              <button className="btn-action-small btn-view-ai" onClick={() => openCandidates(r.id)}>
                                <Eye size={13} />
                                <span>Lihat Hasil AI</span>
                                <ArrowRight size={12} />
                              </button>
                            ) : (
                              <button
                                className="btn-action-small btn-ai-match"
                                onClick={() => analyzeMatch(r.id)}
                                disabled={analyzingId === r.id}
                              >
                                {analyzingId === r.id ? (
                                  <>
                                    <RefreshCw size={13} className="spin-icon" />
                                    <span>Mencocokkan...</span>
                                  </>
                                ) : (
                                  <>
                                    <Brain size={13} />
                                    <span>{r.status === 'Tidak ada kandidat' ? 'Analisis Ulang AI' : 'Cari Kandidat AI'}</span>
                                  </>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DATA PENGUNGSI DI POSKO (BPBD HANYA MENGELOLA POSKO WILAYAHNYA) */}
      {!loading && activeSubTab === 'registrations' && (
        <div className="family-full-panel">
          <div className="clean-white-card">
            <div className="card-header-flex">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={20} color="#10b981" />
                  <h3 style={{ margin: 0 }}>
                    Data Pengungsi di Posko
                    {isRegional && <span className="local-title-tag"> (Wilayah {displayWilayahText})</span>}
                  </h3>
                </div>
                <p className="card-subtitle-text">
                  {isRegional
                    ? `BPBD ${displayWilayahText} hanya berwenang mendata & mengelola pengungsi pada posko wilayah yurisdiksinya.`
                    : 'Supervisi BNPB Pusat: Menampilkan seluruh data pengungsi dari posko se-Indonesia.'}
                </p>
              </div>
              <button
                className="btn-hero-sos-vibrant-sm btn-blue-theme"
                onClick={() => setShowRegForm(!showRegForm)}
              >
                {showRegForm ? 'Batal' : '+ Catat Pengungsi Baru'}
              </button>
            </div>

            {/* FORM REGISTRASI PENGUNGSI BARU */}
            {showRegForm && (
              <form onSubmit={submitRegistration} className="reg-form clean-reg-box">
                <div className="reg-form-title">
                  <UserCheck size={18} />
                  <span>Formulir Pendataan Pengungsi Posko {isRegional ? `BPBD ${displayWilayahText}` : 'BNPB'}</span>
                </div>

                <div className="form-grid">
                  <div>
                    <label className="form-label-small">Nama Lengkap *</label>
                    <input
                      type="text"
                      name="name"
                      placeholder="Contoh: Siti Rahma"
                      value={regData.name}
                      onChange={handleRegInputChange}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label-small">Nama Panggilan</label>
                    <input
                      type="text"
                      name="nickname"
                      placeholder="Contoh: Bu Siti"
                      value={regData.nickname}
                      onChange={handleRegInputChange}
                    />
                  </div>
                  <div>
                    <label className="form-label-small">Perkiraan Usia *</label>
                    <input
                      type="text"
                      name="ageEstimate"
                      placeholder="Contoh: Sekitar 50 tahun / 8 tahun"
                      value={regData.ageEstimate}
                      onChange={handleRegInputChange}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label-small">Daerah Asal / Alamat Rumah *</label>
                    <input
                      type="text"
                      name="origin"
                      placeholder="Contoh: Ciledug Indah RW 06"
                      value={regData.origin}
                      onChange={handleRegInputChange}
                      required
                    />
                  </div>

                  {/* POSKO PENAMPUNGAN: DROPDOWN SESUAI YURISDIKSI WILAYAH */}
                  <div className="form-group-full">
                    <label className="form-label-small">
                      Posko Penampungan {isRegional ? `(Khusus Wilayah ${displayWilayahText})` : ''} *
                    </label>
                    <select
                      name="currentShelter"
                      value={regData.currentShelter}
                      onChange={handleRegInputChange}
                      required
                      className="form-select-posko"
                    >
                      <option value="">-- Pilih Posko Penampungan --</option>
                      {localPoskoList.map(p => (
                        <option key={p.id || p.nama} value={p.nama}>
                          {p.nama} {p.kapasitas ? `(Kapasitas ${p.terisi || 0}/${p.kapasitas} jiwa)` : ''}
                        </option>
                      ))}
                      <option value="Posko Darurat Mandiri Warga Tangerang">Posko Darurat Mandiri Warga (Tangerang)</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label-small">Lokasi Penjemputan / Evakuasi</label>
                    <input
                      type="text"
                      name="pickupLocation"
                      placeholder="Contoh: Tanggul Ciledug Indah"
                      value={regData.pickupLocation}
                      onChange={handleRegInputChange}
                    />
                  </div>
                  <div>
                    <label className="form-label-small">Rombongan / Pendamping</label>
                    <input
                      type="text"
                      name="companions"
                      placeholder="Contoh: Sendiri / Bersama 2 anak"
                      value={regData.companions}
                      onChange={handleRegInputChange}
                    />
                  </div>
                  <div className="form-group-full">
                    <label className="form-label-small">Catatan Khusus / Ciri Fisik / Kebutuhan Medis</label>
                    <input
                      type="text"
                      name="notes"
                      placeholder="Contoh: Hipertensi, butuh obat rutin, daster batik bunga-bunga"
                      value={regData.notes}
                      onChange={handleRegInputChange}
                    />
                  </div>

                  <div className="form-group-full">
                    <label className="form-label-small">
                      <Camera size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                      Foto Pengungsi / Ciri Fisik (Opsional - Pendukung Verifikasi AI)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                      <input
                        type="file"
                        id="refugeePhotoInput"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files && e.target.files[0]
                          if (file) {
                            const reader = new FileReader()
                            reader.onload = (ev) => {
                              setRegData(prev => ({ ...prev, photo: ev.target.result }))
                            }
                            reader.readAsDataURL(file)
                          }
                        }}
                      />
                      <label
                        htmlFor="refugeePhotoInput"
                        title="Pilih file foto dari komputer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: 'rgba(56, 189, 248, 0.12)',
                          border: '1px solid rgba(56, 189, 248, 0.35)',
                          color: '#0284c7',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <UploadCloud size={14} />
                        <span>Upload Foto Pengungsi dari Komputer (Desktop)</span>
                      </label>

                      {regData.photo && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img
                            src={regData.photo}
                            alt="Preview Pengungsi"
                            style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover', border: '1px solid #10b981' }}
                          />
                          <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 700 }}>Foto Terlampir</span>
                          <button
                            type="button"
                            onClick={() => setRegData(prev => ({ ...prev, photo: '' }))}
                            style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.72rem', cursor: 'pointer', textDecoration: 'underline' }}
                          >
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-group-full">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'rgba(16, 185, 129, 0.08)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(regData.isVerified)}
                        onChange={(e) => setRegData(prev => ({ ...prev, isVerified: e.target.checked }))}
                        style={{ width: '16px', height: '16px', accentColor: '#10b981', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '0.84rem', color: '#0f172a', fontWeight: 650 }}>
                        ✓ Langsung Verifikasi Kehadiran Fisik Pengungsi di Posko (Disahkan oleh petugas)
                      </span>
                    </label>
                  </div>
                </div>

                <div className="form-action-footer">
                  <button type="submit" className="btn-action-small btn-green">
                    Simpan Data ke Posko {isRegional ? displayWilayahText : 'Pusat'}
                  </button>
                  <button type="button" className="btn-action-small btn-outline-cancel" onClick={() => setShowRegForm(false)}>
                    Batal
                  </button>
                </div>
              </form>
            )}

            {/* TOOLBAR FILTER & SEARCH PENGUNGSI */}
            <div className="table-filter-toolbar">
              <div className="search-input-wrapper">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Cari nama pengungsi, usia, posko, atau daerah asal..."
                  value={refugeeSearchQuery}
                  onChange={(e) => setRefugeeSearchQuery(e.target.value)}
                  className="search-control-input"
                />
                {refugeeSearchQuery && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => setRefugeeSearchQuery('')}
                    title="Hapus pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="filter-chips-row">
                <button
                  type="button"
                  className={`filter-chip ${refugeeShelterFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setRefugeeShelterFilter('all')}
                >
                  Semua Posko ({displayedRegistrations.length})
                </button>
                {uniqueShelters.map((shelter) => {
                  const count = displayedRegistrations.filter(r => r.currentShelter === shelter).length;
                  return (
                    <button
                      key={shelter}
                      type="button"
                      className={`filter-chip ${refugeeShelterFilter === shelter ? 'active' : ''}`}
                      onClick={() => setRefugeeShelterFilter(shelter)}
                    >
                      {shelter.replace(/Posko (Pengungsian |Evakuasi |Siaga Banjir )?/i, '')} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* HASIL FILTER STATS PENGUNGSI */}
            <div className="filter-results-counter">
              <span>Menampilkan <strong>{filteredRegistrations.length}</strong> dari <strong>{displayedRegistrations.length}</strong> pengungsi terdata di {displayWilayahText}</span>
              {(refugeeSearchQuery || refugeeShelterFilter !== 'all') && (
                <button
                  type="button"
                  className="btn-reset-filters"
                  onClick={() => {
                    setRefugeeSearchQuery('');
                    setRefugeeShelterFilter('all');
                  }}
                >
                  Reset Filter
                </button>
              )}
            </div>

            {filteredRegistrations.length === 0 ? (
              <div className="table-empty-state">
                <Users size={40} className="empty-icon" />
                <h4>Tidak ada data pengungsi yang cocok</h4>
                <p>Coba gunakan kata kunci pencarian lain atau pilih filter posko yang berbeda.</p>
                <button
                  type="button"
                  className="btn-action-small btn-blue"
                  onClick={() => {
                    setRefugeeSearchQuery('');
                    setRefugeeShelterFilter('all');
                  }}
                >
                  Tampilkan Semua Pengungsi
                </button>
              </div>
            ) : (
              <div className="table-responsive tactical-table-wrap">
                <table className="admin-table modern-table">
                  <thead>
                    <tr>
                      <th style={{ width: '80px' }}>ID</th>
                      <th>Nama & Usia Pengungsi</th>
                      <th>Posko Penampungan</th>
                      <th>Yurisdiksi Satgas</th>
                      <th>Asal & Penjemputan</th>
                      <th>Pendamping</th>
                      <th style={{ textAlign: 'right' }}>Status Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegistrations.map(r => {
                      const initials = getInitials(r.name);
                      const avatarBg = getAvatarBg(r.name);

                      return (
                        <tr key={r.id} className="tactical-row">
                          <td className="cell-id">
                            <span className="id-code-chip" title={r.id}>
                              #{r.id.substring(0, 7)}
                            </span>
                          </td>
                          <td>
                            <div className="person-identity-cluster">
                              <div className="person-avatar" style={{ background: avatarBg }}>
                                {initials}
                              </div>
                              <div className="person-text-info">
                                <strong className="person-fullname">{r.name}</strong>
                                <div className="person-sub-meta">
                                  {r.nickname && <span className="meta-alias-badge">({r.nickname})</span>}
                                  <span className="meta-age-badge">{r.ageEstimate}</span>
                                </div>
                                {r.claimNotice && r.claimNotice.status !== 'rejected' && (
                                  <div className="refugee-claim-alert-tag">
                                    <AlertTriangle size={12} color="#ea580c" />
                                    <span>
                                      Klaim Warga: <strong>{r.claimNotice.reporterName}</strong> ({r.claimNotice.relation})
                                    </span>
                                    <button
                                      type="button"
                                      className="btn-inline-view-claim"
                                      onClick={() => setActiveSubTab('claims')}
                                      title="Buka detail verifikasi klaim"
                                    >
                                      Tinjau →
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="shelter-info-cluster">
                              <div className="shelter-name-row">
                                <Building2 size={13} className="shelter-icon" />
                                <strong className="text-shelter">{r.currentShelter}</strong>
                              </div>
                              {r.notes && <div className="notes-preview">Catatan: {r.notes}</div>}
                            </div>
                          </td>
                          <td>
                            <span className={`badge-posko-jurisdiction ${r.wilayah === 'Tangerang' || isTangerangShelter(r.currentShelter) ? 'badge-local' : 'badge-national'}`}>
                              <Shield size={11} style={{ marginRight: '4px' }} />
                              {r.wilayah === 'Tangerang' || isTangerangShelter(r.currentShelter)
                                ? `BPBD ${displayWilayahText}`
                                : `BNPB (${r.wilayah || 'Luar Daerah'})`}
                            </span>
                          </td>
                          <td>
                            <div className="location-info-cluster">
                              <div className="location-origin-line">
                                <MapPin size={12} className="loc-pin-icon" />
                                <span>{r.origin}</span>
                              </div>
                              <div className="location-detail-line">
                                <small className="text-secondary">Jemput: {r.pickupLocation || '-'}</small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="companions-chip">{r.companions || 'Sendiri'}</span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {r.isVerified ? (
                              <div className="verified-status-cluster">
                                <span className="badge-verification verified">
                                  ✓ Terverifikasi Posko
                                </span>
                                <button
                                  type="button"
                                  className="btn-undo-verification"
                                  onClick={() => handleToggleRefugeeVerification(r.id, false, r.name)}
                                  title="Batalkan status verifikasi"
                                >
                                  Batalkan
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="btn-verify-posko-action unverified-btn"
                                onClick={() => handleToggleRefugeeVerification(r.id, true, r.name)}
                                title="Klik untuk memverifikasi kehadiran fisik warga ini di posko"
                              >
                                <CheckCircle2 size={13} />
                                <span>Verifikasi Posko</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: KLAIM MASUK DARI WARGA ("INI KELUARGA SAYA") */}
      {!loading && activeSubTab === 'claims' && (
        <div className="family-full-panel">
          <div className="clean-white-card">
            <div className="card-header-flex">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="live-ping-dot alert-ping" />
                  <h3 style={{ margin: 0 }}>Permintaan Klaim & Verifikasi Keluarga (Dari Warga)</h3>
                </div>
                <p className="card-subtitle-text">
                  Daftar warga yang mengonfirmasi hubungan kekerabatan dengan pengungsi di posko melalui portal warga. Petugas posko wajib memverifikasi via panggilan sebelum mempertemukan pengungsi secara resmi.
                </p>
              </div>
              <div className="scope-tag-indicator">
                <HeartHandshake size={14} color="#0284c7" />
                <span>{allPendingClaims.length} Permintaan Menunggu</span>
              </div>
            </div>

            {/* Filter & Scope Toolbar */}
            <div className="claims-filter-toolbar">
              <div className="filter-group">
                <button
                  type="button"
                  className={`claims-filter-btn ${claimScopeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setClaimScopeFilter('all')}
                >
                  Semua Klaim ({allPendingClaims.length})
                </button>
                <button
                  type="button"
                  className={`claims-filter-btn ${claimScopeFilter === 'local' ? 'active' : ''}`}
                  onClick={() => setClaimScopeFilter('local')}
                >
                  Posko {displayWilayahText} ({localPendingClaims.length})
                </button>
                <button
                  type="button"
                  className={`claims-filter-btn ${claimScopeFilter === 'external' ? 'active' : ''}`}
                  onClick={() => setClaimScopeFilter('external')}
                >
                  Lintas Posko / Luar Wilayah ({crossPendingClaims.length})
                </button>
              </div>

              <div className="status-toggle-group">
                <button
                  type="button"
                  className={`status-toggle-btn ${claimStatusTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setClaimStatusTab('pending')}
                >
                  ⏳ Menunggu ({allPendingClaims.length})
                </button>
                <button
                  type="button"
                  className={`status-toggle-btn ${claimStatusTab === 'verified' ? 'active' : ''}`}
                  onClick={() => setClaimStatusTab('verified')}
                >
                  ✅ Riwayat Terverifikasi ({verifiedClaims.length})
                </button>
              </div>
            </div>

            {displayedClaims.length === 0 ? (
              <div className="empty-claims-state">
                <CheckCircle size={44} className="empty-claims-icon" color="#10b981" />
                <h4>
                  {claimStatusTab === 'verified'
                    ? 'Belum Ada Riwayat Klaim Terverifikasi'
                    : 'Tidak Ada Permintaan Klaim Menunggu'}
                </h4>
                <p>
                  {claimStatusTab === 'verified'
                    ? 'Daftar klaim yang telah diverifikasi oleh petugas posko akan tersimpan di sini.'
                    : 'Belum ada permohonan klaim baru dari warga pada kategori filter ini.'}
                </p>
              </div>
            ) : (
              <div className="claims-cards-grid">
                {displayedClaims.map((claim) => {
                  const isLocal = isClaimLocal(claim);
                  const isVerified = claim.status === 'verified';

                  return (
                    <div key={claim.id || claim.candidateId} className={`family-claim-card ${isVerified ? 'verified-card' : ''}`}>
                      {/* Header */}
                      <div className="claim-card-header">
                        <div className="claim-header-left">
                          <span className={`claim-badge-status ${isVerified ? 'success' : 'warning'}`}>
                            {isVerified ? '✅ Sah Terverifikasi BPBD' : '⚠️ Menunggu Verifikasi Panggilan'}
                          </span>
                          <span className={`badge-jurisdiction ${isLocal ? 'badge-local' : 'badge-national'}`}>
                            {isLocal ? `🏢 Posko BPBD ${cleanWilayahName}` : `🌐 Posko Lintas Wilayah (${claim.wilayah || 'Luar Daerah'})`}
                          </span>
                          <span className="claim-time-meta">
                            <Clock size={12} /> {claim.claimedAt ? new Date(claim.claimedAt).toLocaleString('id-ID') : 'Baru saja'}
                          </span>
                        </div>
                        <span className="claim-shelter-tag">
                          🏢 {claim.currentShelter}
                        </span>
                      </div>

                      {/* Body Comparison */}
                      <div className="claim-card-body">
                        {/* Column 1: Refugee in Shelter */}
                        <div className="claim-party-col refugee-col">
                          <span className="party-role-tag refugee-tag">WARGA DI POSKO PENGUNGSIAN</span>
                          <h4 className="party-name">
                            {claim.candidateName || claim.candidate?.name} {claim.candidateNickname && <span className="nickname">({claim.candidateNickname})</span>}
                          </h4>
                          <ul className="party-details-list">
                            <li><strong>Posko Penampungan:</strong> <strong className="text-shelter">{claim.currentShelter}</strong></li>
                            {claim.candidate?.ageEstimate && <li><strong>Perkiraan Usia:</strong> {claim.candidate.ageEstimate}</li>}
                            {claim.candidate?.origin && <li><strong>Asal Daerah:</strong> {claim.candidate.origin}</li>}
                            {claim.candidate?.notes && <li><strong>Catatan / Ciri:</strong> {claim.candidate.notes}</li>}
                          </ul>
                        </div>

                        {/* Column 2: Claimant */}
                        <div className="claim-party-col reporter-col">
                          <span className="party-role-tag reporter-tag">WARGA PELAPOR YANG MENGAJUKAN KLAIM</span>
                          <h4 className="party-name text-blue">{claim.reporterName}</h4>
                          <ul className="party-details-list">
                            <li>
                              <strong>Hubungan Kekerabatan:</strong> <span className="relation-pill">{claim.relation}</span>
                            </li>
                            <li>
                              <strong>No. WhatsApp / HP:</strong> <strong className="phone-mono">{claim.reporterPhone}</strong>
                            </li>
                            <li>
                              <strong>SOP Verifikasi Petugas:</strong> Lakukan panggilan konfirmasi identitas sebelum menghubungkan langsung
                            </li>
                          </ul>
                        </div>
                      </div>

                      {/* Actions Footer */}
                      <div className={`claim-card-footer ${isVerified ? 'verified-footer' : ''}`}>
                        {isVerified ? (
                          <div className="verified-status-info">
                            <CheckCircle2 size={16} color="#10b981" />
                            <span>
                              Klaim telah disahkan resmi oleh BPBD {claim.verifiedAt ? `pada ${new Date(claim.verifiedAt).toLocaleString('id-ID')}` : ''}
                              {claim.notes ? ` (${claim.notes})` : ''}
                            </span>
                          </div>
                        ) : (
                          <>
                            <div className="claim-contact-buttons">
                              {claim.reporterPhone && claim.reporterPhone !== '-' && (
                                <>
                                  <a
                                    href={`https://wa.me/${claim.reporterPhone.replace(/[^0-9]/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(`Halo Bapak/Ibu ${claim.reporterName}, kami dari Satgas Posko ${claim.currentShelter} (BPBD) mengonfirmasi permohonan klaim keluarga atas nama ${claim.candidateName}. Mohon konfirmasi beberapa hal untuk verifikasi data.`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn-claim-action btn-wa"
                                    title="Buka obrolan WhatsApp dengan pelapor"
                                  >
                                    <MessageSquare size={14} /> Hubungi WhatsApp ({claim.reporterPhone})
                                  </a>
                                  <a
                                    href={`tel:${claim.reporterPhone.replace(/[^0-9]/g, '')}`}
                                    className="btn-claim-action btn-tel"
                                    title="Panggil nomor telepon pelapor"
                                  >
                                    <Phone size={14} /> Panggil Telepon
                                  </a>
                                </>
                              )}
                            </div>

                            <div className="claim-decision-buttons">
                              <button
                                type="button"
                                className="btn-claim-action btn-reject"
                                onClick={() => handleVerifyClaim(claim.candidateId, 'reject', claim.reporterName, claim.candidateName)}
                                title="Tolak klaim jika bukan keluarga atau data tidak sesuai"
                              >
                                <X size={14} /> Tolak Klaim
                              </button>
                              <button
                                type="button"
                                className="btn-claim-action btn-approve"
                                onClick={() => handleVerifyClaim(claim.candidateId, 'verify', claim.reporterName, claim.candidateName)}
                                title="Sahkan hubungan keluarga dan ubah status pengungsi menjadi terverifikasi resmi"
                              >
                                <Check size={14} /> Sahkan & Hubungkan Keluarga
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: KANDIDAT KECOCOKAN AI */}
      {!loading && activeSubTab === 'matches' && (
        <div className="matches-view">
          {!selectedReportId ? (
            <div className="clean-white-card empty-state">
              <h3>Pilih Laporan untuk Dilihat</h3>
              <p>Jalankan analisis AI pada tab "Laporan Pencarian" terlebih dahulu untuk mencocokkan dengan data pengungsi posko.</p>
            </div>
          ) : (
            <>
              {(() => {
                const report = reports.find(r => r.id === selectedReportId);
                if (!report) return null;

                return (
                  <div className="match-comparison-container">
                    {/* SISI KIRI: DATA LAPORAN */}
                    <div className="clean-white-card report-side">
                      <span className="badge-side">Laporan Orang Hilang (Warga)</span>
                      <h3>{report.fullName}</h3>
                      <ul className="report-detail-list">
                        <li><strong>Nama Panggilan:</strong> {report.nickname || '-'}</li>
                        <li><strong>Usia:</strong> {report.age}</li>
                        <li><strong>Asal Wilayah:</strong> {report.origin}</li>
                        <li><strong>Terakhir Terlihat:</strong> {report.lastKnownLocation} ({report.lastKnownTime})</li>
                        <li><strong>Pakaian Terakhir:</strong> {report.lastClothing || '-'}</li>
                        <li><strong>Catatan Pelapor:</strong> {report.notes || '-'}</li>
                        <li><strong>Kontak Pelapor:</strong> {report.reporterContact} ({report.relationship})</li>
                      </ul>
                    </div>

                    {/* SISI KANAN: KANDIDAT PENGUNGSI DI POSKO */}
                    <div className="suggestions-list-side">
                      {suggestions.length === 0 ? (
                        <div className="clean-white-card">
                          <h3>Belum ada kandidat kuat di posko</h3>
                          <p>
                            {isRegional
                              ? `AI belum menemukan kesamaan kuat pada posko wilayah ${displayWilayahText}. Lengkapi data pengungsi posko baru lalu jalankan analisis ulang.`
                              : 'Belum ada kandidat kuat pada posko nasional. Lengkapi data pengungsi lalu jalankan analisis ulang.'}
                          </p>
                        </div>
                      ) : (
                        suggestions.map(sugg => {
                          const candidate = registrations.find(r => r.id === sugg.registrationId);
                          const isCandidateLocal = candidate && (candidate.wilayah === 'Tangerang' || isTangerangShelter(candidate.currentShelter));

                          return (
                            <div key={sugg.id} className="clean-white-card match-candidate-card">
                              <div className="match-card-header">
                                <div className="candidate-badge-cluster">
                                  <span className="badge-side candidate">Kandidat Pengungsi Posko</span>
                                  <span className={`badge-posko-jurisdiction ${isCandidateLocal ? 'badge-local' : 'badge-national'}`}>
                                    {isCandidateLocal ? 'Posko BPBD Tangerang' : 'Posko Luar Daerah'}
                                  </span>
                                </div>
                                <span className={`evidence-badge level-${sugg.evidenceLevel}`}>
                                  Tingkat Bukti: {sugg.evidenceLevel.toUpperCase()}
                                </span>
                              </div>

                              <h3>{candidate?.name || 'Data Pengungsi'}</h3>
                              <ul className="candidate-detail-list">
                                <li><strong>Panggilan di Posko:</strong> {candidate?.nickname || '-'}</li>
                                <li><strong>Perkiraan Usia:</strong> {candidate?.ageEstimate}</li>
                                <li><strong>Posko Saat Ini:</strong> <strong className="text-shelter">{candidate?.currentShelter}</strong></li>
                                <li><strong>Lokasi Penjemputan:</strong> {candidate?.pickupLocation || '-'}</li>
                                <li><strong>Pendamping:</strong> {candidate?.companions || '-'}</li>
                              </ul>

                              <div className="ai-analysis-box">
                                <h4>
                                  <Brain size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                                  Analisis Kecocokan AI SalingJaga
                                </h4>

                                {sugg.supportingEvidence?.length > 0 && (
                                  <div className="evidence-section positive">
                                    <h5>
                                      <CheckCircle size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                      Persamaan yang Ditemukan
                                    </h5>
                                    <ul>{sugg.supportingEvidence.map((e, i) => <li key={i}>{e.explanation}</li>)}</ul>
                                  </div>
                                )}

                                {sugg.conflictingEvidence?.length > 0 && (
                                  <div className="evidence-section negative">
                                    <h5>
                                      <AlertTriangle size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                      Perbedaan / Perlu Verifikasi
                                    </h5>
                                    <ul>{sugg.conflictingEvidence.map((e, i) => <li key={i}>{e.explanation}</li>)}</ul>
                                  </div>
                                )}

                                {sugg.verificationQuestions?.length > 0 && (
                                  <div className="evidence-section questions">
                                    <h5>
                                      <HelpCircle size={16} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                                      Panduan Pertanyaan Verifikasi Petugas Posko
                                    </h5>
                                    <ul>{sugg.verificationQuestions.map((q, i) => <li key={i}>{q}</li>)}</ul>
                                  </div>
                                )}
                              </div>

                              <div className="verification-notes">
                                <label htmlFor={`verification-${sugg.id}`}>
                                  Catatan Verifikasi Petugas Posko ({isRegional ? `BPBD ${displayWilayahText}` : 'BNPB'})
                                </label>
                                <textarea
                                  id={`verification-${sugg.id}`}
                                  rows="2"
                                  value={verificationNotes}
                                  onChange={(event) => setVerificationNotes(event.target.value)}
                                  placeholder="Contoh: Sudah dikonfirmasi langsung dengan petugas posko GOR Dimyati, ciri fisik dan pakaian sesuai."
                                />
                              </div>

                              <div className="match-actions">
                                {sugg.status === 'Menunggu verifikasi petugas' && (
                                  <>
                                    <button
                                      className="btn-action-small btn-green"
                                      onClick={() => handleVerification(sugg.id, 'Kecocokan terkonfirmasi')}
                                    >
                                      Konfirmasi Kecocokan (Posko)
                                    </button>
                                    <button
                                      className="btn-action-small btn-red"
                                      onClick={() => handleVerification(sugg.id, 'Ditolak')}
                                    >
                                      Bukan Orang yang Sama
                                    </button>
                                  </>
                                )}
                                {sugg.status === 'Kecocokan terkonfirmasi' && (
                                  <button
                                    className="btn-action-small btn-blue"
                                    onClick={() => handleVerification(sugg.id, 'Keluarga berhasil dihubungkan')}
                                  >
                                    Tandai Keluarga Berhasil Dihubungkan
                                  </button>
                                )}
                                {['Ditolak', 'Keluarga berhasil dihubungkan'].includes(sugg.status) && (
                                  <span className="status-pill status-resolved">{sugg.status}</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}
    </div>
  );
}
