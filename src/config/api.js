const browserHost = typeof window === 'undefined' ? 'localhost' : window.location.hostname
const isLocal = browserHost === 'localhost' || browserHost === '127.0.0.1'

// Basis URL server backend (pada localhost: port 3001, pada cPanel/hosting production: kosong/relatif domain saat ini)
export const BACKEND_URL = import.meta.env.VITE_API_URL || (isLocal ? 'http://localhost:3001' : '')
export const API_BASE = `${BACKEND_URL}/api`
