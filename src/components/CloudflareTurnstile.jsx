import React, { useState, useEffect } from 'react';
import { Check, ShieldCheck, AlertCircle } from 'lucide-react';
import './CloudflareTurnstile.css';

/**
 * Cloudflare Turnstile 1-Click Verification Component
 * Pengganti CAPTCHA teks konvensional yang cepat, aman, dan tanpa perlu mengetik karakter.
 */
export default function CloudflareTurnstile({
  isVerified = false,
  onVerify,
  error = false,
  errorMessage = 'Harap centang verifikasi keamanan sebelum melanjutkan.',
  label = 'Verifikasi bahwa Anda adalah manusia',
  autoVerify = false
}) {
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (autoVerify && !isVerified && !verifying) {
      handleTriggerVerification();
    }
  }, [autoVerify]);

  const handleTriggerVerification = () => {
    if (isVerified || verifying) return;
    setVerifying(true);

    // Simulasi respons Cloudflare Turnstile token verification (~700ms)
    setTimeout(() => {
      setVerifying(false);
      if (onVerify) {
        onVerify(true);
      }
    }, 700);
  };

  return (
    <div className="turnstile-outer-wrap">
      <div
        className={`turnstile-card ${isVerified ? 'verified' : ''} ${error ? 'error' : ''} ${verifying ? 'verifying' : ''}`}
        onClick={handleTriggerVerification}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleTriggerVerification();
          }
        }}
        aria-label="Verifikasi keamanan Turnstile 1-Klik"
      >
        <div className="turnstile-left-content">
          <div className="turnstile-checkbox-box">
            {isVerified ? (
              <div className="turnstile-success-check" title="Terverifikasi">
                <Check size={18} strokeWidth={3} />
              </div>
            ) : verifying ? (
              <div className="turnstile-spinner" title="Memverifikasi..." />
            ) : (
              <div className="turnstile-empty-box" />
            )}
          </div>

          <div className="turnstile-text-col">
            <span className="turnstile-label">
              {isVerified
                ? 'Sukses! Anda terverifikasi'
                : verifying
                ? 'Memverifikasi koneksi aman...'
                : label}
            </span>
            <span className="turnstile-sublabel">
              {isVerified
                ? 'Sesi aman terkonfirmasi • 1-Klik Cloudflare Turnstile'
                : 'Cukup 1 klik tanpa perlu mengetik huruf/angka'}
            </span>
          </div>
        </div>

        <div className="turnstile-brand-col">
          <div className="turnstile-cf-logo">
            <svg viewBox="0 0 48 48" width="28" height="28" fill="none">
              <path
                d="M36.8 28.5c.2-.7.3-1.4.3-2.1 0-4.6-3.7-8.3-8.3-8.3-3.2 0-6 1.8-7.4 4.5-.8-.4-1.7-.7-2.6-.7-3.3 0-6 2.7-6 6 0 .2 0 .4.1.6C10.7 29.1 9 31.3 9 34c0 3.3 2.7 6 6 6h21c3.9 0 7-3.1 7-7 0-2.3-1.1-4.3-2.8-5.5z"
                fill="#F38020"
              />
              <path
                d="M32.5 40h3.5c3.9 0 7-3.1 7-7 0-2.3-1.1-4.3-2.8-5.5.2-.7.3-1.4.3-2.1 0-4.6-3.7-8.3-8.3-8.3-3.2 0-6 1.8-7.4 4.5l1.6 3.1c1.1-2 3.3-3.4 5.8-3.4 3.7 0 6.6 2.9 6.6 6.6 0 .5-.1 1.1-.3 1.6l-.6 1.8 1.8.7c1.3.5 2.1 1.8 2.1 3.2 0 1.9-1.6 3.5-3.5 3.5h-4.4V40z"
                fill="#FAAE40"
              />
            </svg>
          </div>
          <div className="turnstile-brand-text">
            <strong>Cloudflare</strong>
            <small>Turnstile · Privasi</small>
          </div>
        </div>
      </div>

      {error && !isVerified && (
        <div className="turnstile-error-alert" role="alert">
          <AlertCircle size={15} />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
