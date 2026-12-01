import { Camera, Siren } from 'lucide-react'

export default function SOSFloatingTrigger({ onClick }) {
  return (
    <div className="global-sos-fab-container">
      <button
        type="button"
        className="global-sos-fab-btn"
        onClick={onClick}
        aria-label="Buka Kamera Darurat"
        title="Buka Kamera Darurat Taktis Seketika (Panic-Proof)"
      >
        {/* Continuous Pulsing Radar Ring Behind */}
        <span className="fab-beacon-ring" aria-hidden="true" />

        {/* Icon & Label */}
        <div className="fab-icon-bubble">
          <Camera size={22} />
        </div>
        <span>LAPOR DARURAT</span>
      </button>
    </div>
  )
}
