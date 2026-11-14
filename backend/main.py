from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
import string
# from predictor import predict_sign
from rooms import rooms, create_room, room_exists, join_room, get_room



app = FastAPI()


# Allow React frontend to communicate with FastAPI


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class JoinRoomRequest(BaseModel):
    room_id: str
    participant_id: str


def generate_room_id():
    characters = string.ascii_uppercase + string.digits
    return "".join(random.choices(characters, k=6))


class ConnectionManager:

    def __init__(self):
        self.active_connections = {}

    async def connect(self, room_id, websocket):
        await websocket.accept()

        if room_id not in self.active_connections:
            self.active_connections[room_id] = []

        self.active_connections[room_id].append(websocket)

    def disconnect(self, room_id, websocket):
        if room_id in self.active_connections:
            if websocket in self.active_connections[room_id]:
                self.active_connections[room_id].remove(websocket)

            if not self.active_connections[room_id]:
                del self.active_connections[room_id]

    async def broadcast(self, room_id, message, sender):
        if room_id not in self.active_connections:
            return

        for connection in self.active_connections[room_id]:
            if connection != sender:
                await connection.send_json(message)


manager = ConnectionManager()


@app.get("/")
def home():
    return {
        "message": "SilentSpeech AI backend is running"
    }


@app.post("/create-room")
def create_new_room():

    room_id = generate_room_id()

    while room_exists(room_id):
        room_id = generate_room_id()

    create_room(room_id)
    print("ROOM CREATED:", room_id)

    return {
        "success": True,
        "room_id": room_id
    }


@app.post("/join-room")
def join_existing_room(request: JoinRoomRequest):

    room_id = request.room_id.upper()
    print("JOIN REQUESTED:", room_id)
    print("ROOMS CURRENTLY STORED:", list(rooms.keys()))

    if not room_exists(room_id):
        raise HTTPException(
            status_code=404,
            detail="Room does not exist"
        )

    success = join_room(
        room_id,
        request.participant_id
    )

    if not success:
        raise HTTPException(
            status_code=400,
            detail="Room is full"
        )

    room = get_room(room_id)

    return {
        "success": True,
        "room_id": room_id,
        "participants": room["participants"]
    }


# @app.websocket("/ws/{room_id}")
# async def websocket_endpoint(websocket: WebSocket, room_id: str):

#     if not room_exists(room_id):
#         await websocket.close(code=4004)
#         return

#     await manager.connect(room_id, websocket)

#     try:
#         while True:

#             message = await websocket.receive_json()

#             await manager.broadcast(
#                 room_id,
#                 message,
#                 websocket
#             )

#     except WebSocketDisconnect:

#         manager.disconnect(room_id, websocket)


@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):

    print("WebSocket requested for room:", room_id)
    print("Room exists:", room_exists(room_id))

    if not room_exists(room_id):
        await websocket.close(code=4004)
        return

    await manager.connect(room_id, websocket)

    # Check whether this is the first participant
    is_first_participant = (
        len(manager.active_connections[room_id]) == 1
    )

    # Tell this participant their role
    await websocket.send_json({
        "type": "room-ready",
        "initiator": is_first_participant
    })

    # If this is the second participant,
    # notify the first participant
    if not is_first_participant:
        await manager.broadcast(
            room_id,
            {
                "type": "participant-joined"
            },
            websocket
        )

    try:
        while True:

            message = await websocket.receive_json()

            await manager.broadcast(
                room_id,
                message,
                websocket
            )

    except WebSocketDisconnect:

        manager.disconnect(room_id, websocket)


# from fastapi import HTTPException
# from pydantic import BaseModel
# from typing import List


# class PredictionRequest(BaseModel):
#     sequence: List[List[float]]


# @app.post("/predict")
# def predict(request: PredictionRequest):
#     try:
#         result = predict_sign(request.sequence)
#         return result
#     except ValueError as e:
#         raise HTTPException(status_code=400, detail=str(e))
#     except Exception as e:
#         raise HTTPException(status_code=500, detail=str(e))





# import cv2
# import numpy as np
# from fastapi import UploadFile, File

# from sign_recognition import SignRecognitionPipeline

# recognition_pipeline = SignRecognitionPipeline()


# @app.post("/recognize/frame")
# async def recognize_frame(file: UploadFile = File(...)):
#     try:
#         image_bytes = await file.read()
#         image_array = np.frombuffer(image_bytes, dtype=np.uint8)
#         frame = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

#         if frame is None:
#             raise HTTPException(
#                 status_code=400,
#                 detail="Invalid image frame"
#             )

#         result = recognition_pipeline.add_frame(frame)
        

#         return {
#             "prediction": result
#         }

#     except ValueError as exc:
#         raise HTTPException(status_code=400, detail=str(exc))
#     except Exception as exc:
#         raise HTTPException(status_code=500, detail=str(exc))



from sign_recognition import router

app.include_router(router)






# from fastapi import HTTPException
# from pydantic import BaseModel
# from typing import List

# from sign_recognition import SignRecognitionPipeline

# recognition_pipeline = SignRecognitionPipeline()


# class LandmarkFrameRequest(BaseModel):
#     features: List[float]


# @app.post("/recognize/frame")
# def recognize_frame(request: LandmarkFrameRequest):
#     try:
#         result = recognition_pipeline.add_frame(request.features)
#         return result

#     except ValueError as exc:
#         raise HTTPException(status_code=400, detail=str(exc))