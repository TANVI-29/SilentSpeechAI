export default function ConnectionIllustration() {
  return (
    <svg
      className="connection-illustration"
      viewBox="0 0 360 260"
      role="img"
      aria-label="A hand shape representing sign language connected by a bridging line to a speech-bubble shape representing spoken language"
    >
      {/* connecting bridge */}
      <path
        className="bridge-path"
        d="M120 150 C 165 110, 195 110, 240 150"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
        strokeDasharray="6 8"
        strokeLinecap="round"
      />
      <circle className="bridge-node" r="4" fill="var(--accent2)">
        <animateMotion
          dur="3.2s"
          repeatCount="indefinite"
          path="M120 150 C 165 110, 195 110, 240 150"
        />
      </circle>

      {/* left: hand shape for Indian Sign Language */}
      <g transform="translate(28 40)">
        <circle cx="92" cy="110" r="88" fill="var(--primary)" opacity="0.08" />
        <path
          d="M70 150 V90 a8 8 0 0 1 16 0 v28 M86 118 V72 a8 8 0 0 1 16 0 v46 M102 118 V80 a8 8 0 0 1 16 0 v38 M118 118 V92 a7 7 0 0 1 14 0 v34 c0 22 -16 40 -38 40 h-6 c-16 0 -26 -8 -32 -20 l-14 -26 a7 7 0 0 1 12 -8 l10 14"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* right: speech + sound for spoken language */}
      <g transform="translate(210 34)">
        <circle cx="70" cy="96" r="88" fill="var(--accent)" opacity="0.1" />
        <rect x="20" y="46" width="100" height="70" rx="18" fill="var(--accent)" />
        <path d="M40 116 l-6 26 24 -18z" fill="var(--accent)" />
        <line x1="42" y1="72" x2="98" y2="72" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <line x1="42" y1="88" x2="82" y2="88" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
