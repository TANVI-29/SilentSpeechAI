
import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from 'react-router-dom'
import Header from '../components/Header.jsx'
import ParticipantCard from '../components/ParticipantCard.jsx'
import RoomControls from '../components/RoomControls.jsx'

export default function Room() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const [micOn, setMicOn] = useState(true)
  const [cameraOn, setCameraOn] = useState(true)
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const [stream, setStream] = useState(null);  
  const [remoteStream, setRemoteStream] = useState(null);
  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);
  
  const [transcript, setTranscript] = useState("");
  const [remoteTranscript, setRemoteTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);


  useEffect(() => {
    let mediaStream;

    const startCamera = async () => {
        try {
            mediaStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            });

            setStream(mediaStream);

            if (localVideoRef.current) {
                localVideoRef.current.srcObject = mediaStream;
            }

        } catch (error) {
            console.error("Camera/microphone error:", error);
        }
    };

    startCamera();

    return () => {
        if (mediaStream) {
            mediaStream.getTracks().forEach(track => track.stop());
        }
    };
  }, []);



  const createPeerConnection = () => {
  const peerConnection = new RTCPeerConnection({
    iceServers: [
      {
        urls: "stun:stun.l.google.com:19302",
      },
    ],
  });

  peerConnectionRef.current = peerConnection;

  // Add your camera and microphone
  if (stream) {
    stream.getTracks().forEach((track) => {
      peerConnection.addTrack(track, stream);
    });
  }

  // Receive other participant's video/audio
  peerConnection.ontrack = (event) => {
    console.log("Remote track received");

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = event.streams[0];
    }

    setRemoteStream(event.streams[0]);
  };

  // Send ICE candidates through WebSocket
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socketRef.current?.send(
        JSON.stringify({
          type: "ice-candidate",
          candidate: event.candidate,
        })
      );
    }
  };

  return peerConnection;
};
  




useEffect(() => {
  if (!stream) return;

  const socket = new WebSocket(
    `ws://127.0.0.1:8000/ws/${roomId}`
  );

  socketRef.current = socket;

  socket.onopen = () => {
    console.log("WebSocket connected");
  };

  socket.onmessage = async (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "speech-text") {
      setRemoteTranscript(message.text);
}

    console.log("WebSocket message:", message);

    // Backend tells us whether we are the first participant
    if (message.type === "room-ready") {
      console.log(
        "Room ready. Initiator:",
        message.initiator
      );
    }

    // Second participant has joined
    if (message.type === "participant-joined") {
      console.log("Second participant joined");

      const peerConnection = createPeerConnection();

      const offer = await peerConnection.createOffer();

      await peerConnection.setLocalDescription(offer);

      socket.send(
        JSON.stringify({
          type: "offer",
          offer: offer,
        })
      );

      console.log("Offer sent");
    }

    // Receive offer from first participant
    if (message.type === "offer") {
      console.log("Offer received");

      const peerConnection = createPeerConnection();

      await peerConnection.setRemoteDescription(
        new RTCSessionDescription(message.offer)
      );

      const answer = await peerConnection.createAnswer();

      await peerConnection.setLocalDescription(answer);

      socket.send(
        JSON.stringify({
          type: "answer",
          answer: answer,
        })
      );

      console.log("Answer sent");
    }

    // Receive answer from second participant
    if (message.type === "answer") {
      console.log("Answer received");

      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(message.answer)
        );
      }
    }

    // Receive ICE candidate
    if (message.type === "ice-candidate") {
      console.log("ICE candidate received");

      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.addIceCandidate(
            new RTCIceCandidate(message.candidate)
          );
        } catch (error) {
          console.error(
            "Error adding ICE candidate:",
            error
          );
        }
      }
    }
  };

  socket.onclose = () => {
    console.log("WebSocket disconnected");
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  return () => {
    socket.close();

    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
  };
}, [roomId, stream]);


//   useEffect(() => {
//   const socket = new WebSocket(
//     `ws://127.0.0.1:8000/ws/${roomId}`
//   );

//   socketRef.current = socket;

//   socket.onopen = () => {
//     console.log("WebSocket connected");
//   };

//   socket.onmessage = async (event) => {
//     const message = JSON.parse(event.data);

//     console.log("Message received:", message);

//     // We will handle WebRTC messages here
//   };

//   socket.onclose = () => {
//     console.log("WebSocket disconnected");
//   };

//   socket.onerror = (error) => {
//     console.error("WebSocket error:", error);
//   };

//   return () => {
//     socket.close();

//     if (peerConnectionRef.current) {
//       peerConnectionRef.current.close();
//     }
//   };
// }, [roomId]);


useEffect(() => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.error("Speech Recognition is not supported.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = "en-IN";

  recognition.onstart = () => {
    console.log("Speech recognition started");
    setIsListening(true);
  };

  recognition.onresult = (event) => {
  let text = "";

  for (let i = 0; i < event.results.length; i++) {
    text += event.results[i][0].transcript;
  }

  setTranscript(text);

  // Send transcript to the other participant
  if (socketRef.current?.readyState === WebSocket.OPEN) {
    socketRef.current.send(
      JSON.stringify({
        type: "speech-text",
        text: text,
      })
    );
  }
};

  recognition.onerror = (event) => {
    console.error("Speech recognition error:", event.error);
  };

  recognition.onend = () => {
    console.log("Speech recognition ended");
    setIsListening(false);
  };

  recognitionRef.current = recognition;

  // Start only when microphone is ON
  if (micOn) {
    try {
      recognition.start();
    } catch (error) {
      console.log("Recognition already started.");
    }
  }

  return () => {
    recognition.onend = null;

    try {
      recognition.stop();
    } catch (error) {
      console.log("Recognition already stopped.");
    }

    recognitionRef.current = null;
  };

}, [micOn]);



  function handleLeave() {
    navigate('/')
  }



  return (
  <div className="page page-room">

    <Header roomId={roomId} />

    <main className="room-main">

      {/* Participant videos */}
      <div className="participants-grid">

        {/* Your video */}
        <ParticipantCard
          name="You"
          accent="primary"
        >
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </ParticipantCard>


        {/* Other participant */}
        {remoteStream ? (
          <ParticipantCard
            name="Other Participant"
            accent="accent"
          >
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </ParticipantCard>
        ) : (
          <ParticipantCard
            name="Other Participant"
            accent="accent"
            waiting
          />
        )}

      </div>


      {/* Speech-to-text box */}
      <div className="speech-section">

        <p>
          <strong>You:</strong>{" "}
          {transcript || "Listening..."}
        </p>

        <p>
          <strong>Other Participant:</strong>{" "}
          {remoteTranscript || "Waiting for speech..."}
        </p>

      </div>


      {/* Room controls */}
      <RoomControls
        micOn={micOn}
        cameraOn={cameraOn}

        onToggleMic={() => {
          if (stream) {
            stream.getAudioTracks().forEach((track) => {
              track.enabled = !track.enabled;
            });

            setMicOn((v) => !v);
          }
        }}

        onToggleCamera={() => {
          if (stream) {
            stream.getVideoTracks().forEach((track) => {
              track.enabled = !track.enabled;
            });

            setCameraOn((v) => !v);
          }
        }}

        onLeave={handleLeave}
      />

    </main>

  </div>
)
}