export default function Header({ roomId }) {
  return (
    <header className="site-header">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="28" height="28">
            <circle cx="8" cy="16" r="5.5" fill="var(--primary)" />
            <circle cx="24" cy="16" r="5.5" fill="var(--accent)" />
            <path
              d="M13 16 H19"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="brand-name">SilentSpeech AI</span>
      </div>
      {roomId && (
        <div className="room-badge">
          <span className="room-badge-label">Room</span>
          <span className="room-badge-id">{roomId}</span>
        </div>
      )}
    </header>
  )
}
