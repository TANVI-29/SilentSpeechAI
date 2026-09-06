from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import random
import string

from rooms import create_room, room_exists, join_room, get_room


app = FastAPI()


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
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

    return {
        "success": True,
        "room_id": room_id
    }


@app.post("/join-room")
def join_existing_room(request: JoinRoomRequest):

    room_id = request.room_id.upper()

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