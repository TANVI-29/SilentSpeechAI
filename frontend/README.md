# SilentSpeech AI — Frontend (UI only)

A React + Vite frontend shell for SilentSpeech AI, an accessible communication
platform that will eventually bridge Indian Sign Language and speech. This
version contains **no WebRTC, backend, or AI logic** — only the UI, routing,
and mock room-ID flow.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually `http://localhost:5173`).

## What's here

- **Home (`/`)** — app intro, Create Room, and Join Room (with empty-ID
  validation).
- **Communication Room (`/room/:roomId`)** — two participant placeholders,
  the room ID, and mic / camera / leave controls. All controls are UI-only.

## Project structure

```
src/
├── components/
│   ├── Header.jsx
│   ├── Button.jsx
│   ├── ParticipantCard.jsx
│   ├── RoomControls.jsx
│   └── ConnectionIllustration.jsx
├── pages/
│   ├── Home.jsx
│   └── Room.jsx
├── utils/
│   └── roomId.js
├── App.jsx
├── main.jsx
└── index.css
```

## Next steps (not in this build)

- WebRTC peer connection for real audio/video
- Signaling server for room creation/joining
- ISL recognition and speech-to-text/text-to-speech
