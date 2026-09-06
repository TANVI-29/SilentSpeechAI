export default function RoomControls({
  micOn,
  cameraOn,
  onToggleMic,
  onToggleCamera,
  onLeave,
}) {
  return (
    <div className="room-controls" role="toolbar" aria-label="Call controls">
      <button
        type="button"
        className={`control-btn ${micOn ? 'is-on' : 'is-off'}`}
        onClick={onToggleMic}
        aria-pressed={micOn}
        aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
          <path
            d="M5 11a7 7 0 0 0 14 0M12 18v3"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          {!micOn && (
            <line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" strokeWidth="2" />
          )}
        </svg>
      </button>

      <button
        type="button"
        className={`control-btn ${cameraOn ? 'is-on' : 'is-off'}`}
        onClick={onToggleCamera}
        aria-pressed={cameraOn}
        aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <rect x="2" y="6" width="14" height="12" rx="2.5" fill="currentColor" />
          <path d="M16.5 10.2 22 7.5v9l-5.5-2.7z" fill="currentColor" />
          {!cameraOn && (
            <line x1="2" y1="20" x2="22" y2="4" stroke="currentColor" strokeWidth="2" />
          )}
        </svg>
      </button>

      <button
        type="button"
        className="control-btn control-leave"
        onClick={onLeave}
        aria-label="Leave room"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M4 15c1.8-3.5 5-5.3 8-5.3s6.2 1.8 8 5.3l-3 2.4c-.5.4-1.2.4-1.6-.1l-1.4-1.6a1 1 0 0 0-1.2-.2 6 6 0 0 1-5.6 0 1 1 0 0 0-1.2.2l-1.4 1.6c-.4.5-1.1.5-1.6.1z"
            fill="currentColor"
          />
        </svg>
        <span>Leave</span>
      </button>
    </div>
  )
}
