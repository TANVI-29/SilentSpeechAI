
// import { useEffect, useRef, useState } from "react";
// import { useParams, useNavigate } from 'react-router-dom'
// import Header from '../components/Header.jsx'
// import ParticipantCard from '../components/ParticipantCard.jsx'
// import RoomControls from '../components/RoomControls.jsx'

// export default function Room() {
//   const { roomId } = useParams()
//   const navigate = useNavigate()
//   const [micOn, setMicOn] = useState(true)
//   const [cameraOn, setCameraOn] = useState(true)
//   const localVideoRef = useRef(null);
//   const remoteVideoRef = useRef(null);
//   const canvasRef = useRef(null);

//   const [stream, setStream] = useState(null);  
//   const [remoteStream, setRemoteStream] = useState(null);
//   const socketRef = useRef(null);
//   const peerConnectionRef = useRef(null);
  
//   const [transcript, setTranscript] = useState("");
//   const [remoteTranscript, setRemoteTranscript] = useState("");
//   const [isListening, setIsListening] = useState(false);
//   const recognitionRef = useRef(null);

//   const [predictedSign, setPredictedSign] = useState("");
//   const [predictionConfidence, setPredictionConfidence] = useState(null);
  
// const [recognitionActive, setRecognitionActive] = useState(true);

// useEffect(() => {
//   if (!stream || !cameraOn || !recognitionActive) return;

//   let cancelled = false;
//   let busy = false;
//   let timerId;

//   const canvas = document.createElement("canvas");
//   const context = canvas.getContext("2d");

//   const sendFrame = async () => {
//     const video = localVideoRef.current;

//     if (
//       cancelled ||
//       busy ||
//       !video ||
//       video.readyState < 2 ||
//       !video.videoWidth
//     ) {
//       return;
//     }

//     busy = true;

//     try {
//       canvas.width = video.videoWidth;
//       canvas.height = video.videoHeight;
//       context.drawImage(video, 0, 0, canvas.width, canvas.height);

//       const blob = await new Promise((resolve) =>
//         canvas.toBlob(resolve, "image/jpeg", 0.8)
//       );

//       if (!blob || cancelled) return;

//       const formData = new FormData();
//       formData.append("file", blob, "frame.jpg");

//       const response = await fetch(
//         "http://127.0.0.1:8000/recognize/frame",
//         {
//           method: "POST",
//           body: formData,
//         }
//       );

//       if (!response.ok) {
//         throw new Error(await response.text());
//       }

//       const data = await response.json();


//       if (data.prediction) {
//         setPredictedSign(data.prediction.label);
//         setPredictionConfidence(data.prediction.confidence);
//       }
//     } catch (error) {
//       if (!cancelled) {
//         console.error("Sign recognition error:", error);
//       }
//     } finally {
//       busy = false;
//     }
//   };

//   timerId = setInterval(sendFrame, 100);

//   return () => {
//     cancelled = true;
//     clearInterval(timerId);
//   };
// }, [stream, cameraOn, recognitionActive]);
 


//   useEffect(() => {
//     let mediaStream;

//     const startCamera = async () => {
//         try {
//             mediaStream = await navigator.mediaDevices.getUserMedia({
//                 video: true,
//                 audio: true,
//             });

//             setStream(mediaStream);

//             if (localVideoRef.current) {
//                 localVideoRef.current.srcObject = mediaStream;
//             }

//         } catch (error) {
//             console.error("Camera/microphone error:", error);
//         }
//     };

//     startCamera();

//     return () => {
//         if (mediaStream) {
//             mediaStream.getTracks().forEach(track => track.stop());
//         }
//     };
//   }, []);



//   const createPeerConnection = () => {
//   const peerConnection = new RTCPeerConnection({
//     iceServers: [
//       {
//         urls: "stun:stun.l.google.com:19302",
//       },
//     ],
//   });

//   peerConnectionRef.current = peerConnection;

//   // Add your camera and microphone
//   if (stream) {
//     stream.getTracks().forEach((track) => {
//       peerConnection.addTrack(track, stream);
//     });
//   }

//   // Receive other participant's video/audio
//   peerConnection.ontrack = (event) => {
//     console.log("Remote track received");

//     if (remoteVideoRef.current) {
//       remoteVideoRef.current.srcObject = event.streams[0];
//     }

//     setRemoteStream(event.streams[0]);
//   };

//   // Send ICE candidates through WebSocket
//   peerConnection.onicecandidate = (event) => {
//     if (event.candidate) {
//       socketRef.current?.send(
//         JSON.stringify({
//           type: "ice-candidate",
//           candidate: event.candidate,
//         })
//       );
//     }
//   };

//   return peerConnection;
// };
  




// useEffect(() => {
//   if (!stream) return;

//   const socket = new WebSocket(
//     `ws://127.0.0.1:8000/ws/${roomId}`
//   );

//   socketRef.current = socket;

//   socket.onopen = () => {
//     console.log("WebSocket connected");
//   };

//   socket.onmessage = async (event) => {
//     const message = JSON.parse(event.data);
//     if (message.type === "speech-text") {
//       setRemoteTranscript(message.text);
// }

//     console.log("WebSocket message:", message);

//     // Backend tells us whether we are the first participant
//     if (message.type === "room-ready") {
//       console.log(
//         "Room ready. Initiator:",
//         message.initiator
//       );
//     }

//     // Second participant has joined
//     if (message.type === "participant-joined") {
//       console.log("Second participant joined");

//       const peerConnection = createPeerConnection();

//       const offer = await peerConnection.createOffer();

//       await peerConnection.setLocalDescription(offer);

//       socket.send(
//         JSON.stringify({
//           type: "offer",
//           offer: offer,
//         })
//       );

//       console.log("Offer sent");
//     }

//     // Receive offer from first participant
//     if (message.type === "offer") {
//       console.log("Offer received");

//       const peerConnection = createPeerConnection();

//       await peerConnection.setRemoteDescription(
//         new RTCSessionDescription(message.offer)
//       );

//       const answer = await peerConnection.createAnswer();

//       await peerConnection.setLocalDescription(answer);

//       socket.send(
//         JSON.stringify({
//           type: "answer",
//           answer: answer,
//         })
//       );

//       console.log("Answer sent");
//     }

//     // Receive answer from second participant
//     if (message.type === "answer") {
//       console.log("Answer received");

//       if (peerConnectionRef.current) {
//         await peerConnectionRef.current.setRemoteDescription(
//           new RTCSessionDescription(message.answer)
//         );
//       }
//     }

//     // Receive ICE candidate
//     if (message.type === "ice-candidate") {
//       console.log("ICE candidate received");

//       if (peerConnectionRef.current) {
//         try {
//           await peerConnectionRef.current.addIceCandidate(
//             new RTCIceCandidate(message.candidate)
//           );
//         } catch (error) {
//           console.error(
//             "Error adding ICE candidate:",
//             error
//           );
//         }
//       }
//     }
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
//       peerConnectionRef.current = null;
//     }
//   };
// }, [roomId, stream]);


// //   useEffect(() => {
// //   const socket = new WebSocket(
// //     `ws://127.0.0.1:8000/ws/${roomId}`
// //   );

// //   socketRef.current = socket;

// //   socket.onopen = () => {
// //     console.log("WebSocket connected");
// //   };

// //   socket.onmessage = async (event) => {
// //     const message = JSON.parse(event.data);

// //     console.log("Message received:", message);

// //     // We will handle WebRTC messages here
// //   };

// //   socket.onclose = () => {
// //     console.log("WebSocket disconnected");
// //   };

// //   socket.onerror = (error) => {
// //     console.error("WebSocket error:", error);
// //   };

// //   return () => {
// //     socket.close();

// //     if (peerConnectionRef.current) {
// //       peerConnectionRef.current.close();
// //     }
// //   };
// // }, [roomId]);


// useEffect(() => {
//   const SpeechRecognition =
//     window.SpeechRecognition ||
//     window.webkitSpeechRecognition;

//   if (!SpeechRecognition) {
//     console.error("Speech Recognition is not supported.");
//     return;
//   }

//   const recognition = new SpeechRecognition();

//   recognition.continuous = true;
//   recognition.interimResults = true;
//   recognition.lang = "en-IN";

//   let shouldRun = true;
//   let restartTimer = null;

//   recognition.onstart = () => {
//     console.log("Speech recognition started");
//     setIsListening(true);
//   };

//   recognition.onresult = (event) => {

//     let finalText = "";
//     let interimText = "";

//     for (let i = 0; i < event.results.length; i++) {

//       const result = event.results[i];

//       if (result.isFinal) {
//         finalText += result[0].transcript + " ";
//       } else {
//         interimText += result[0].transcript;
//       }
//     }

//     const completeText = (finalText + interimText).trim();

//     console.log("Recognized speech:", completeText);

//     // Display your own speech
//     setTranscript(completeText);

//     // Send speech to the other participant
//     if (
//       socketRef.current &&
//       socketRef.current.readyState === WebSocket.OPEN
//     ) {
//       socketRef.current.send(
//         JSON.stringify({
//           type: "speech-text",
//           text: completeText
//         })
//       );
//     }
//   };

//   recognition.onerror = (event) => {

//     console.error(
//       "Speech recognition error:",
//       event.error
//     );

//     if (
//       event.error === "not-allowed" ||
//       event.error === "service-not-allowed" ||
//       event.error === "audio-capture"
//     ) {
//       shouldRun = false;
//       setIsListening(false);
//     }
//   };

//   recognition.onend = () => {

//     console.log("Speech recognition ended");

//     setIsListening(false);

//     // Restart recognition if microphone is still ON
//     if (shouldRun && micOn) {

//       restartTimer = setTimeout(() => {

//         try {
//           recognition.start();
//         } catch (error) {
//           console.log("Restart error:", error.message);
//         }

//       }, 500);
//     }
//   };

//   recognitionRef.current = recognition;

//   if (micOn) {

//     try {
//       recognition.start();
//     } catch (error) {
//       console.error("Recognition start error:", error);
//     }

//   }

//   return () => {

//     shouldRun = false;

//     if (restartTimer) {
//       clearTimeout(restartTimer);
//     }

//     recognition.onend = null;

//     try {
//       recognition.stop();
//     } catch (error) {
//       console.log("Recognition already stopped");
//     }

//     recognitionRef.current = null;
//     setIsListening(false);
//   };

// }, [micOn]);


//   function handleLeave() {
//     navigate('/')
//   }



//   return (
//   <div className="page page-room">

//     <Header roomId={roomId} />

//     <main className="room-main">

//       {/* Participant videos */}
//       <div className="participants-grid">

//         {/* Your video */}
//         <ParticipantCard
//           name="You"
//           accent="primary"
//         >
//           <video
//             ref={localVideoRef}
//             autoPlay
//             playsInline
//             muted
//             style={{
//               width: "100%",
//               height: "100%",
//               objectFit: "cover",
//             }}
//           />
//         </ParticipantCard>


//         {/* Other participant */}
//         {remoteStream ? (
//           <ParticipantCard
//             name="Other Participant"
//             accent="accent"
//           >
//             <video
//               ref={remoteVideoRef}
//               autoPlay
//               playsInline
//               style={{
//                 width: "100%",
//                 height: "100%",
//                 objectFit: "cover",
//               }}
//             />
//           </ParticipantCard>
//         ) : (
//           <ParticipantCard
//             name="Other Participant"
//             accent="accent"
//             waiting
//           />
//         )}

//       </div>


//       {/* Sign Language Prediction */}
// <div className="sign-prediction-section">
//   <h3>Sign Language Recognition</h3>

//   <div className="prediction-result">
//     <p>
//       <strong>Predicted Sign:</strong>
//     </p>

//     <h2>{predictedSign || "Waiting for sign..."}</h2>

//     {/* {predictionConfidence !== null && (
//       <p>
//         Confidence: {(predictionConfidence * 100).toFixed(2)}%
//       </p>
//     )} */}
//   </div>
// </div>

// {/* Speech-to-text box */}
// <div className="speech-section">
//   <p>
//     <strong>You:</strong>{" "}
//     {transcript || (isListening ? "Listening..." : "Microphone is off")}
//   </p>

//   <p>
//     <strong>Other Participant:</strong>{" "}
//     {remoteTranscript || "Waiting for speech..."}
//   </p>
// </div>


//       {/* Room controls */}
//       <RoomControls
//         micOn={micOn}
//         cameraOn={cameraOn}

//         onToggleMic={() => {
//           if (stream) {
//             stream.getAudioTracks().forEach((track) => {
//               track.enabled = !track.enabled;
//             });

//             setMicOn((v) => !v);
//           }
//         }}

//         onToggleCamera={() => {
//           if (stream) {
//             stream.getVideoTracks().forEach((track) => {
//               track.enabled = !track.enabled;
//             });

//             setCameraOn((v) => !v);
//           }
//         }}

//         onLeave={handleLeave}
//       />

//     </main>

//   </div>
// )
// }


const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import Header from "../components/Header.jsx";
import ParticipantCard from "../components/ParticipantCard.jsx";
import RoomControls from "../components/RoomControls.jsx";

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();

  // =====================================================
  // STATES
  // =====================================================

  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);

  const [stream, setStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);

  const [transcript, setTranscript] = useState("");
  const [remoteTranscript, setRemoteTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  const [predictedSign, setPredictedSign] = useState("");
  const [predictionConfidence, setPredictionConfidence] = useState(null);

  const [recognitionActive, setRecognitionActive] = useState(true);

  // =====================================================
  // REFS
  // =====================================================

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);

  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef("");

  // =====================================================
  // SIGN LANGUAGE RECOGNITION
  // =====================================================

  useEffect(() => {
    if (!stream || !cameraOn || !recognitionActive) return;

    let cancelled = false;
    let busy = false;
    let timerId;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    const sendFrame = async () => {
      const video = localVideoRef.current;

      if (
        cancelled ||
        busy ||
        !video ||
        video.readyState < 2 ||
        !video.videoWidth
      ) {
        return;
      }

      busy = true;

      try {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        context.drawImage(
          video,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.8)
        );

        if (!blob || cancelled) return;

        const formData = new FormData();
        formData.append("file", blob, "frame.jpg");

        const response = await fetch(
          `${API_URL}/recognize/frame`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!response.ok) {
          throw new Error(await response.text());
        }

        const data = await response.json();

        if (cancelled) return;

        if (data.prediction) {
          setPredictedSign(data.prediction.label);
          setPredictionConfidence(data.prediction.confidence);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Sign recognition error:", error);
        }
      } finally {
        busy = false;
      }
    };

    timerId = setInterval(sendFrame, 100);

    return () => {
      cancelled = true;
      clearInterval(timerId);
    };
  }, [stream, cameraOn, recognitionActive]);

  // =====================================================
  // CAMERA AND MICROPHONE
  // =====================================================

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
        mediaStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // =====================================================
  // WEBRTC PEER CONNECTION
  // =====================================================

  const createPeerConnection = () => {
    const peerConnection = new RTCPeerConnection({
      iceServers: [
        {
          urls: "stun:stun.l.google.com:19302",
        },
      ],
    });

    peerConnectionRef.current = peerConnection;

    // Add local camera and microphone tracks
    if (stream) {
      stream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, stream);
      });
    }

    // Receive remote participant's media
    peerConnection.ontrack = (event) => {
      console.log("Remote track received");

      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }

      setRemoteStream(event.streams[0]);
    };

    // Send ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (
        event.candidate &&
        socketRef.current &&
        socketRef.current.readyState === WebSocket.OPEN
      ) {
        socketRef.current.send(
          JSON.stringify({
            type: "ice-candidate",
            candidate: event.candidate,
          })
        );
      }
    };

    return peerConnection;
  };

  // =====================================================
  // WEBSOCKET CONNECTION
  // =====================================================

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

      console.log("WebSocket message:", message);

      // Receive speech from the other participant
      if (message.type === "speech-text") {
        setRemoteTranscript(message.text);
      }

      // Room ready
      if (message.type === "room-ready") {
        console.log("Room ready. Initiator:", message.initiator);
      }

      // Second participant joined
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

      // Receive offer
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

      // Receive answer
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
            console.error("Error adding ICE candidate:", error);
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

      socketRef.current = null;
    };
  }, [roomId, stream]);

  // =====================================================
  // SPEECH TO TEXT
  // =====================================================

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error(
        "Speech Recognition is not supported in this browser."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    let shouldRun = true;
    let restartTimer = null;

    finalTranscriptRef.current = "";

    // Recognition started
    recognition.onstart = () => {
      console.log("Speech recognition started");
      setIsListening(true);
    };

    // Speech detected
    recognition.onresult = (event) => {
      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];

        if (result.isFinal) {
          finalTranscriptRef.current +=
            result[0].transcript + " ";
        } else {
          interimText += result[0].transcript;
        }
      }

      const completeText = (
        finalTranscriptRef.current + interimText
      ).trim();

      console.log("Detected speech:", completeText);

      // Display your speech
      setTranscript(completeText);

      // Send speech to the other participant
      if (
        socketRef.current &&
        socketRef.current.readyState === WebSocket.OPEN
      ) {
        socketRef.current.send(
          JSON.stringify({
            type: "speech-text",
            text: completeText,
          })
        );
      }
    };

    // Recognition errors
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);

      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture"
      ) {
        shouldRun = false;
        setIsListening(false);
      }
    };

    // Automatically restart recognition
    recognition.onend = () => {
      console.log("Speech recognition ended");

      setIsListening(false);

      if (shouldRun && micOn) {
        restartTimer = setTimeout(() => {
          try {
            recognition.start();
          } catch (error) {
            console.error(
              "Recognition restart error:",
              error
            );
          }
        }, 500);
      }
    };

    recognitionRef.current = recognition;

    // Start only when microphone is ON
    if (micOn) {
      try {
        recognition.start();
      } catch (error) {
        console.error("Recognition start error:", error);
      }
    }

    return () => {
      shouldRun = false;

      if (restartTimer) {
        clearTimeout(restartTimer);
      }

      recognition.onend = null;

      try {
        recognition.stop();
      } catch (error) {
        console.log("Recognition already stopped");
      }

      recognitionRef.current = null;
    };
  }, [micOn]);

  // =====================================================
  // LEAVE MEETING
  // =====================================================

  function handleLeave() {
    navigate("/");
  }

  // =====================================================
  // UI
  // =====================================================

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

        {/* Sign Language Prediction */}
        <div className="sign-prediction-section">

          <h3>Sign Language Recognition</h3>

          <div className="prediction-result">

            <p>
              <strong>Predicted Sign:</strong>
            </p>

            <h2>
              {predictedSign || "Waiting for sign..."}
            </h2>

            {/* Confidence can be displayed when needed */}
            {/* {predictionConfidence !== null && (
              <p>
                Confidence: {(predictionConfidence * 100).toFixed(2)}%
              </p>
            )} */}

          </div>

        </div>

        {/* Speech to Text */}
        <div className="speech-section">

          <p>
            <strong>You:</strong>{" "}
            {transcript ||
              (micOn
                ? isListening
                  ? "Listening..."
                  : "Starting microphone..."
                : "Microphone is off")}
          </p>

          <p>
            <strong>Other Participant:</strong>{" "}
            {remoteTranscript || "Waiting for speech..."}
          </p>

        </div>

        {/* Room Controls */}
        <RoomControls
          micOn={micOn}
          cameraOn={cameraOn}

          onToggleMic={() => {
            if (stream) {
              stream.getAudioTracks().forEach((track) => {
                track.enabled = !track.enabled;
              });

              setMicOn((previous) => !previous);
            }
          }}

          onToggleCamera={() => {
            if (stream) {
              stream.getVideoTracks().forEach((track) => {
                track.enabled = !track.enabled;
              });

              setCameraOn((previous) => !previous);
            }
          }}

          onLeave={handleLeave}
        />

      </main>
    </div>
  );
}
