import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  MapPinned,
  Radio,
  ShieldCheck,
  Users,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Globe
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import './LoginBPBD.css'

const DEMO_ACCOUNTS = {
  regional: { id: '12345678', password: 'bpbd', title: 'BPBD Kota Tangerang', detail: 'Akun Standar BPBD Daerah (Tangerang)' },
  nasional: { id: '99999999', password: 'bnpb', title: 'Pusdalops BNPB Pusat', detail: 'Pemantauan komando krisis 38 provinsi' },
}

export default function LoginBPBD({ initialRole }) {
  const location = useLocation()
  const navigate = useNavigate()
  const targetRole = initialRole || (location.pathname.startsWith('/bnpb') ? 'nasional' : 'regional')
  const defaultAccount = DEMO_ACCOUNTS[targetRole] || DEMO_ACCOUNTS.regional

  const [nip, setNip] = useState(defaultAccount.id)
  const [password, setPassword] = useState(defaultAccount.password)
  const [selectedDemo, setSelectedDemo] = useState(targetRole)
  const [selectedBpbdId, setSelectedBpbdId] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const {
    setIsAuthenticated,
    setAdminLevel,
    setUserRole,
    setActiveTab,
    akunBpbdList = [],
    setBpbdWilayah,
    setCurrentUserAccount,
    showNotif,
  } = useApp()

  useEffect(() => {
    const acc = DEMO_ACCOUNTS[targetRole] || DEMO_ACCOUNTS.regional
    setNip(acc.id)
    setPassword(acc.password)
    setSelectedDemo(targetRole)
    setSelectedBpbdId(null)
    setError('')
  }, [targetRole])

  const selectDemo = (level) => {
    const account = DEMO_ACCOUNTS[level]
    setNip(account.id)
    setPassword(account.password)
    setSelectedDemo(level)
    setSelectedBpbdId(null)
    setError('')
  }

  const selectBpbdAccount = (acc) => {
    const accountIdentifier = acc.penanggungJawab?.nip || acc.id
    setNip(accountIdentifier)
    setPassword('bpbd')
    setSelectedBpbdId(acc.id)
    setSelectedDemo(null)
    setError('')
  }

  const handleLogin = (event) => {
    event.preventDefault()
    const cleanNip = nip.trim()
    const cleanInput = cleanNip.toLowerCase().replace(/[\s-]/g, '')

    // 1. Cek Demo Akun Nasional (BNPB)
    if (
      (cleanInput === '99999999' || cleanInput === 'bnpb' || cleanInput === 'pusdalops@bnpb.go.id') &&
      (password === 'bnpb' || password === 'admin' || password === 'bpbd')
    ) {
      setAdminLevel('nasional')
      setUserRole('petugas')
      setActiveTab('peta')
      setIsAuthenticated(true)
      navigate('/bnpb')
      if (showNotif) {
        showNotif('Selamat datang di Pusat Komando Krisis BNPB Pusat.', 'info')
      }
      return
    }

    // 2. Cek Demo Akun Regional Default (Tangerang)
    if (cleanInput === '12345678' && (password === 'bpbd' || password === 'admin')) {
      setAdminLevel('regional')
      setUserRole('petugas')
      setBpbdWilayah('Tangerang')
      if (setCurrentUserAccount) {
        setCurrentUserAccount({
          id: 'ACC-BPBD-3671',
          instansi: 'BPBD Kota Tangerang',
          wilayah: 'Kota Tangerang',
          provinsi: 'Banten',
          penanggungJawab: { nama: 'Maryono Hasan, AP, M.Si', jabatan: 'Kalaksa BPBD Kota Tangerang' },
          hotline: '021-5582-144',
        })
      }
      setActiveTab('map')
      setIsAuthenticated(true)
      navigate('/bpbd')
      if (showNotif) {
        showNotif('Selamat bertugas, Operator Pusdalops BPBD Kota Tangerang.', 'info')
      }
      return
    }

    // 3. Cek Seluruh Akun BPBD yang Terdaftar di Direktori BNPB
    const matchedAccount = (akunBpbdList || []).find((acc) => {
      const idClean = (acc.id || '').toLowerCase().replace(/[\s-]/g, '')
      const nipClean = (acc.penanggungJawab?.nip || '').toLowerCase().replace(/[\s-]/g, '')
      const emailClean = (acc.emailResmi || '').toLowerCase().trim()
      const kodeClean = (acc.kodeWilayah || '').toLowerCase().replace(/[\s.-]/g, '')
      const instansiClean = (acc.instansi || '').toLowerCase().replace(/[\s-]/g, '')
      const wilayahClean = (acc.wilayah || '').toLowerCase().replace(/[\s-]/g, '')

      return (
        idClean === cleanInput ||
        nipClean === cleanInput ||
        emailClean === cleanNip.toLowerCase() ||
        kodeClean === cleanInput.replace(/\./g, '') ||
        (cleanInput.length >= 4 && (instansiClean.includes(cleanInput) || wilayahClean.includes(cleanInput)))
      )
    })

    if (matchedAccount) {
      // Validasi Status Akun
      if (matchedAccount.status === 'Ditangguhkan') {
        setError(
          `⚠️ Akses ditolak: Akun ${matchedAccount.instansi} sedang DITANGGUHKAN oleh BNPB Pusat. Alasan: ${
            matchedAccount.penangguhanInfo?.alasan || 'Pemeriksaan keamanan & klarifikasi SK kalaksa.'
          }`
        )
        return
      }

      if (matchedAccount.status === 'Diarsipkan') {
        setError(`⚠️ Akses ditolak: Akun ${matchedAccount.instansi} telah DIARSIPKAN oleh BNPB Pusat. Silakan hubungi admin BNPB.`)
        return
      }

      // Validasi Password (menerima password standar 'bpbd', 'admin', atau password akun)
      const validPasswords = ['bpbd', 'admin', 'bnpb', matchedAccount.password, matchedAccount.keamanan?.password].filter(Boolean)
      const isPasswordMatch = validPasswords.includes(password)

      if (!isPasswordMatch) {
        setError(`Kata sandi belum sesuai. Untuk demonstrasi, seluruh akun BPBD resmi menggunakan kata sandi: "bpbd"`)
        return
      }

      // Berhasil Login Akun BPBD Resmi
      setAdminLevel('regional')
      setUserRole('petugas')
      const rawW = matchedAccount.wilayah || matchedAccount.instansi || 'Tangerang'
      const cleanW = rawW.replace(/^(bpbd\s+)?(kota|kabupaten)\s+/i, '').trim() || 'Tangerang'
      setBpbdWilayah(cleanW)
      if (setCurrentUserAccount) {
        setCurrentUserAccount(matchedAccount)
      }
      setActiveTab('map')
      setIsAuthenticated(true)
      navigate('/bpbd')

      if (showNotif) {
        showNotif(
          `Selamat bertugas, ${matchedAccount.penanggungJawab?.nama || matchedAccount.instansi}. Yurisdiksi: ${matchedAccount.wilayah}`,
          'success'
        )
      }
      return
    }

    // Jika tidak ditemukan
    setError(
      'ID Petugas / NIP atau kata sandi tidak ditemukan di direktori BPBD. Silakan periksa kembali NIP atau ID akun BPBD Anda.'
    )
  }

  return (
    <main className="login-bpbd-container">
      <div className="login-layout">
        <aside className="login-story-panel" aria-label="Tentang portal petugas">
          <div className="login-story-brand">
            <span className="login-story-logo"><img src="/logo.png" alt="" /></span>
            <span>Saling<span>Jaga</span><small>PORTAL KOMANDO</small></span>
          </div>

          <div className="login-story-copy">
            <span className="login-story-eyebrow"><span /> RUANG KOORDINASI BENCANA</span>
            <h1>Satu ruang untuk <em>bergerak lebih cepat.</em></h1>
            <p>Pantau situasi, prioritaskan laporan warga, sinkronisasikan perbantuan BNPB pusat, dan arahkan penanganan darurat daerah dari satu dashboard komando.</p>
            <div className="login-story-points">
              <div><span><MapPinned size={20} /></span><div><strong>Peta situasi & GIS</strong><small>Kejadian, posko, dan zona bahaya dalam satu pandangan</small></div></div>
              <div><span><Users size={20} /></span><div><strong>Koordinasi multi-tim</strong><small>Relawan lapangan, TRC BPBD, dan logistik terpadu</small></div></div>
              <div><span><Radio size={20} /></span><div><strong>EWS & Deklarasi Bencana</strong><small>Input laporan bencana resmi berstatus prioritas komando</small></div></div>
            </div>
          </div>

          <div className="login-story-note"><ShieldCheck size={18} /> Lingkungan komando terintegrasi SalingJaga BPBD & BNPB</div>
        </aside>

        <section className="login-bpbd-card" aria-labelledby="login-heading">
          <div className="login-card-topline"><LockKeyhole size={18} /> AKSES DASHBOARD RESMI PETUGAS</div>
          <h2 id="login-heading">Masuk ke ruang komando</h2>
          <p className="login-subtitle">
            Gunakan ID Petugas, NIP Kalaksa, Kode Wilayah, atau ID Akun BPBD yang terdaftar di direktori BNPB (kata sandi demo: <code>bpbd</code>).
          </p>

          <form onSubmit={handleLogin} className="login-form">
            <div className="input-group">
              <label htmlFor="officer-id">ID Petugas / NIP / ID Akun BPBD</label>
              <input
                id="officer-id"
                type="text"
                autoComplete="username"
                placeholder="Contoh: ACC-BPBD-1306 atau 12345678 atau NIP Kalaksa"
                value={nip}
                onChange={(event) => {
                  setNip(event.target.value)
                  setSelectedDemo(null)
                  setSelectedBpbdId(null)
                  setError('')
                }}
                required
              />
            </div>
            <div className="input-group">
              <label htmlFor="officer-password">Kata Sandi</label>
              <div className="password-field">
                <input
                  id="officer-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi (standar: bpbd)"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setSelectedDemo(null)
                    setError('')
                  }}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {error && <div className="login-error" role="alert">{error}</div>}

            <button type="submit" className="btn-login">
              Masuk ke Dashboard Komando <ArrowRight size={18} />
            </button>
          </form>

          {/* PILIHAN DEMO ROLE UTAMA */}
          <div className="demo-section">
            <div className="demo-heading">
              <span>Peran Demonstrasi Utama</span>
              <small>Klik untuk mengisi kredensial</small>
            </div>
            <div className="demo-actions">
              {Object.entries(DEMO_ACCOUNTS).map(([level, account]) => (
                <button
                  key={level}
                  type="button"
                  className={`btn-demo ${level} ${selectedDemo === level ? 'selected' : ''}`}
                  onClick={() => selectDemo(level)}
                  aria-pressed={selectedDemo === level}
                >
                  <span className="demo-account-icon">
                    {level === 'regional' ? <MapPinned size={19} /> : <Globe size={19} />}
                  </span>
                  <span>
                    <strong>{account.title}</strong>
                    <small>{account.detail}</small>
                  </span>
                  <ArrowRight size={17} className="demo-account-arrow" />
                </button>
              ))}
            </div>
          </div>

          <Link to="/" className="btn-back-warga"><ArrowLeft size={17} /> Kembali ke portal warga</Link>
        </section>
      </div>
    </main>
  )
}

