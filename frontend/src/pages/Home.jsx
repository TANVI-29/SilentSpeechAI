const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import Button from '../components/Button.jsx'
import TrySigns from '../components/Trysigns.jsx'
import DemoVideo from '../components/demovideo.jsx'
import ConnectionIllustration from '../components/ConnectionIllustration.jsx'
import { generateRoomId } from '../utils/roomId.js'

export default function Home() {
  const navigate = useNavigate()
  const [roomInput, setRoomInput] = useState('')
  const [error, setError] = useState('')

  const handleCreateRoom = async () => {
    try {
        const response = await fetch(`${API_URL}/create-room`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Failed to create room");
        }

        console.log("Room created:", data.room_id);

        // Go to the room page
        navigate(`/room/${data.room_id}`);

    } catch (error) {
        console.error("Error creating room:", error);
    }
};

  const handleJoinRoom = async () => {
    if (!roomInput.trim()) {
        alert("Please enter a Room ID");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/join-room`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    room_id: roomInput,
                    participant_id: "user2",
                }),
            }
        );

        const data = await response.json();
        console.log(data.room_id)

        if (!response.ok) {
            alert(data.detail);
            return;
        }

        navigate(`/room/${data.room_id}`);

    } catch (error) {
        console.error("Error joining room:", error);
        alert("Could not connect to server");
    }
};

  return (
    <div className="page page-home">
      <Header />

      <main className="hero">
        <div className="hero-grid">
          <div className="hero-copy">
            <h1>Breaking communication barriers with technology.</h1>
            <p>
              SilentSpeech AI turns sign language and speech into one shared
              conversation, so two people who communicate differently can talk
              directly, without either one having to translate for the other.
            </p>
          </div>
          <ConnectionIllustration />
        </div>

        <TrySigns />
        <DemoVideo />

        <div className="action-row">
          <div className="action-panel">
            <h2>Start a conversation</h2>
            <p>Create a room and share the ID with the person you want to reach.</p>
            <Button variant="primary" onClick={handleCreateRoom}>
              Create Room
            </Button>
          </div>

          <div className="action-divider" aria-hidden="true">
            <span>or</span>
          </div>

          <form className="action-panel" onSubmit={handleJoinRoom} noValidate>
            <h2>Join a conversation</h2>
            <label htmlFor="room-id-input">Enter Room ID</label>
            <input
              id="room-id-input"
              type="text"
              placeholder="e.g. ABX729"
              value={roomInput}
              onChange={(e) => {
                setRoomInput(e.target.value)
                if (error) setError('')
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'room-id-error' : undefined}
            />
            {error && (
              <p className="field-error" id="room-id-error" role="alert">
                {error}
              </p>
            )}
            <Button onClick={handleJoinRoom}>
              Join Room
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
