// export default function ParticipantCard({
//   name,
//   waiting = false,
//   accent = 'primary',
//   children
// }) {
//   return (
//     <div className={`participant-card participant-${accent}`}>
//       <div className="participant-video">
//         <svg
//           className="participant-camera-icon"
//           viewBox="0 0 24 24"
//           width="40"
//           height="40"
//           aria-hidden="true"
//         >
//           <rect x="2" y="6" width="14" height="12" rx="2.5" fill="currentColor" opacity="0.9" />
//           <path d="M16.5 10.2 22 7.5v9l-5.5-2.7z" fill="currentColor" opacity="0.9" />
//         </svg>
//         {waiting && (
//           <p className="participant-waiting">
//             <span className="pulse-dot" aria-hidden="true" />
//             Waiting for participant&hellip;
//           </p>
//         )}
//       </div>
//       <div className="participant-label">
//         <span className="participant-dot" aria-hidden="true" />
//         {name}
//       </div>
//     </div>
//   )
// }



export default function ParticipantCard({
  name,
  waiting = false,
  accent = 'primary',
  children
}) {
  return (
    <div className={`participant-card participant-${accent}`}>

      <div className="participant-video">

        {children ? (
          children
        ) : (
          <svg
            className="participant-camera-icon"
            viewBox="0 0 24 24"
            width="40"
            height="40"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="6"
              width="14"
              height="12"
              rx="2.5"
              fill="currentColor"
              opacity="0.9"
            />
            <path
              d="M16.5 10.2 22 7.5v9l-5.5-2.7z"
              fill="currentColor"
              opacity="0.9"
            />
          </svg>
        )}

        {waiting && (
          <p className="participant-waiting">
            <span className="pulse-dot" aria-hidden="true" />
            Waiting for participant&hellip;
          </p>
        )}

      </div>

      <div className="participant-label">
        <span className="participant-dot" aria-hidden="true" />
        {name}
      </div>

    </div>
  )
}