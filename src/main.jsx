import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }
  componentDidCatch(error, errorInfo) {
    console.error('[GLOBAL ERROR BOUNDARY]', error, errorInfo)
    this.setState({ error, errorInfo })
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '30px', background: '#0a0f1d', color: '#f87171', minHeight: '100vh', fontFamily: 'monospace' }}>
          <h2 style={{ color: '#ef4444' }}>⚠️ Aplikasi Mengalami Masalah (Error Boundary):</h2>
          <pre style={{ background: '#1e293b', padding: '16px', borderRadius: '8px', overflowX: 'auto', color: '#f1f5f9' }}>
            {this.state.error?.stack || this.state.error?.message || String(this.state.error)}
          </pre>
          <pre style={{ background: '#1e293b', padding: '16px', borderRadius: '8px', overflowX: 'auto', color: '#94a3b8' }}>
            {this.state.errorInfo?.componentStack}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <GlobalErrorBoundary>
      <App />
    </GlobalErrorBoundary>
  </React.StrictMode>,
)

// Register Service Worker for Mission-Critical PWA Offline Support (Production only)
if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        console.log('[SalingJaga PWA] Service Worker aktif:', reg.scope)
      })
      .catch((err) => {
        console.info('[SalingJaga PWA] Service worker registration info:', err)
      })
  })
} else if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister()
    }
  })
  if (typeof caches !== 'undefined') {
    caches.keys().then((names) => {
      for (const name of names) caches.delete(name)
    })
  }
}

